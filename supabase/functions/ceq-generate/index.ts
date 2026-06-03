// CEQ Generation — uses OpenAI (ChatGPT) only. Do NOT call Anthropic.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface Body {
  teachingAssetId: string;
  ceqType: string;
  difficulty: string;
  draftInstruction: string;
  title?: string;
  includeBlocks: {
    formula?: boolean;
    je?: boolean;
    t_accounts?: boolean;
    teaching_script?: boolean;
    common_mistake?: boolean;
    student_explanation?: boolean;
  };
  focusParts?: { index: number; label: string; text: string }[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

    const body = (await req.json()) as Body;
    const { teachingAssetId, ceqType, difficulty, draftInstruction, title, includeBlocks, focusParts } = body;
    const hasFocus = Array.isArray(focusParts) && focusParts.length > 0;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: asset, error } = await supabase
      .from("teaching_assets")
      .select("asset_name, source_number, problem_type, survive_problem_text, survive_solution_text, journal_entry_block")
      .eq("id", teachingAssetId)
      .single();
    if (error || !asset) throw new Error("Source problem not found");

    const blocksList = Object.entries(includeBlocks)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(", ") || "(none)";

    const systemPrompt = `You are Lee Ingram, accounting tutor at Survive Accounting. You craft "Common Exam Questions" (CEQs) — sharp, exam-style practice problems derived from textbook problems.

VOICE: Conversational, second-person "you", short punchy sentences, cause-and-effect. No textbook jargon. No AI hedging.
ENTITY NAMING: Always "Survive Company A [role]" (seller, buyer, manufacturer, borrower, lender, lessee, lessor).
EXPLANATIONS: Bold part headers like **(a)**. Blank lines between blocks. Math and journal entries in monospace blocks.
CURRENCY: Whole dollars unless precision matters.

Return ONLY valid JSON. No markdown fences, no commentary.`;

    const focusBlock = hasFocus
      ? `\nFOCUSED INSTRUCTION PARTS (generate CEQs that test ONLY these — ignore other parts of the original problem):\n${focusParts!
          .map((p) => `${p.label} ${p.text}`)
          .join("\n")}\n`
      : "";

    const userPrompt = `SOURCE TEXTBOOK PROBLEM (${asset.source_number ?? asset.asset_name}):
---
${asset.survive_problem_text}
---

SOURCE SOLUTION:
---
${asset.survive_solution_text}
---
${asset.journal_entry_block ? `\nSOURCE JE BLOCK:\n${asset.journal_entry_block}\n` : ""}
${focusBlock}
LEE'S DRAFT INSTRUCTION FOR THE NEW CEQ:
${draftInstruction || "(no draft provided — derive a focused exam-style question from the source)"}
${hasFocus ? "\nIMPORTANT: Scope every generated field strictly to the FOCUSED INSTRUCTION PARTS above. Do not pull in questions, calculations, or journal entries from other parts of the original problem.\n" : ""}

REQUIREMENTS:
- CEQ type: ${ceqType}
- Difficulty: ${difficulty}
- Working title (optional, refine if blank): ${title || "(blank)"}
- Teaching blocks to fill: ${blocksList}

Produce a fresh CEQ inspired by — not copied from — the source. Numbers may shift; the concept being tested must stay.

Return JSON with EXACTLY these keys (use "" for fields you don't fill, [] for mc_choices):
{
  "title": "short descriptive title",
  "student_prompt": "the exam-style prompt the student sees",
  "answer": "the correct answer, concise",
  "explanation": "full walkthrough with **(a)** style headers and monospace math/JE blocks",
  "mc_choices": [{"id":"a","text":"...","correct":false}, ...] (only if ceq_type is multiple_choice; else []),
  "formula_block": ${includeBlocks.formula ? '"the relevant formula with brief why"' : '""'},
  "je_block": ${includeBlocks.je ? '"the journal entries in monospace"' : '""'},
  "t_account_block": ${includeBlocks.t_accounts ? '"T-account walkthrough"' : '""'},
  "teaching_script": ${includeBlocks.teaching_script ? '"how Lee would teach this in 30 seconds"' : '""'},
  "common_mistake": ${includeBlocks.common_mistake ? '"the trap most students fall into"' : '""'},
  "student_explanation": ${includeBlocks.student_explanation ? '"plain-English version a struggling student would get"' : '""'}
}`;

    const callOpenAI = async (model: string) =>
      fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

    let resp = await callOpenAI("gpt-5.5");
    if (resp.status === 404 || resp.status === 400) {
      // Fallback if gpt-5.5 isn't available on this account yet
      resp = await callOpenAI("gpt-5");
    }

    if (!resp.ok) {
      const t = await resp.text();
      console.error("OpenAI error", resp.status, t);
      return new Response(JSON.stringify({ error: `OpenAI ${resp.status}: ${t}` }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await resp.json();
    const text: string = data.choices?.[0]?.message?.content ?? "";
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Parse failed", cleaned.slice(0, 500));
      throw new Error("AI returned non-JSON output");
    }

    return new Response(JSON.stringify({ ceq: parsed }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
