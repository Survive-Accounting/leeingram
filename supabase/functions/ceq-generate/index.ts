// CEQ Generation — uses OpenAI (ChatGPT) only. Do NOT call Anthropic.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface SingleBody {
  mode?: "single";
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

interface VariantsBody {
  mode: "variants";
  teachingAssetId: string;
  count: number;
  styles: string[];
  seedCeq: Record<string, unknown>;
  focusParts?: { index: number; label: string; text: string }[];
}

interface DictationBody {
  mode: "dictation";
  teachingAssetId: string;
  dictation: string;
  splitInto: number;
  focusParts?: { index: number; label: string; text: string }[];
  currentDraft?: Record<string, unknown>;
  includeBlocks?: SingleBody["includeBlocks"];
  chapterNotes?: string[];
  teachingBlocks?: { type: string; title?: string | null; body: string }[];
}


type Body = SingleBody | VariantsBody | DictationBody;

const SYSTEM_PROMPT = `You are Lee Ingram, accounting tutor at Survive Accounting. You craft "Common Exam Questions" (CEQs) — sharp, exam-style practice problems derived from textbook problems.

VOICE: Conversational, second-person "you", short punchy sentences, cause-and-effect. No textbook jargon. No AI hedging.
ENTITY NAMING: Always "Survive Company A [role]" (seller, buyer, manufacturer, borrower, lender, lessee, lessor).
EXPLANATIONS: Bold part headers like **(a)**. Blank lines between blocks. Math and journal entries in monospace blocks.
CURRENCY: Whole dollars unless precision matters.

Return ONLY valid JSON. No markdown fences, no commentary.`;

const STYLE_LABEL: Record<string, string> = {
  same_concept_diff_numbers: "Same concept, different numbers — keep the test identical, change the dollar amounts and entity specifics.",
  diff_ceq_type: "Same concept, different CEQ type — pick a different format (e.g. multiple choice if seed is short answer).",
  adjacent_concept: "Adjacent concept — use the seed's common_mistake and teaching notes to derive a closely related trap/concept.",
  harder: "Harder version — add a wrinkle (extra step, edge case, more accounts).",
  easier: "Easier version — strip a complication so a struggling student can build confidence.",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

    const body = (await req.json()) as Body;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: asset, error } = await supabase
      .from("teaching_assets")
      .select("asset_name, source_number, problem_type, survive_problem_text, survive_solution_text, journal_entry_block")
      .eq("id", body.teachingAssetId)
      .single();
    if (error || !asset) throw new Error("Source problem not found");

    const focusBlock = body.focusParts && body.focusParts.length > 0
      ? `\nFOCUSED INSTRUCTION PARTS (scope strictly to these — ignore other parts of the original problem):\n${body
          .focusParts!.map((p) => `${p.label} ${p.text}`).join("\n")}\n`
      : "";

    const sourceBlock = `SOURCE TEXTBOOK PROBLEM (${asset.source_number ?? asset.asset_name}):
---
${asset.survive_problem_text}
---

SOURCE SOLUTION:
---
${asset.survive_solution_text}
---
${asset.journal_entry_block ? `\nSOURCE JE BLOCK:\n${asset.journal_entry_block}\n` : ""}${focusBlock}`;

    let userPrompt: string;
    let isVariants = false;

    if (body.mode === "dictation") {
      const dict = body as DictationBody;
      const splitInto = Math.max(1, Math.min(10, dict.splitInto ?? 1));
      const cur = dict.currentDraft ?? {};
      const blocksList = Object.entries(dict.includeBlocks ?? {})
        .filter(([, v]) => v)
        .map(([k]) => k)
        .join(", ") || "(use your judgment based on the dictation)";

      const notesBlock = (dict.chapterNotes && dict.chapterNotes.length > 0)
        ? `\nTUTORING NOTES (Lee's prior session notes for this chapter — use as supporting reference; he may refer to examples or angles from these. Do NOT quote verbatim):\n"""\n${dict.chapterNotes.filter(Boolean).map((n, i) => `--- NOTE ${i + 1} ---\n${n.slice(0, 8000)}`).join("\n\n")}\n"""\n`
        : "";

      const tbList = (dict.teachingBlocks ?? []).filter((b) => b && b.body && b.body.trim());
      const BLOCK_LABEL: Record<string, string> = {
        formula: "Formulas to Memorize",
        concept: "Concepts to Discuss",
        real_world: "Real World Examples",
        common_mistake: "Common Mistakes",
        journal_entry: "Journal Entries",
        t_account: "T-Accounts",
      };
      const grouped: Record<string, string[]> = {};
      for (const b of tbList) {
        const key = BLOCK_LABEL[b.type] ?? b.type;
        if (!grouped[key]) grouped[key] = [];
        const header = b.title ? `• ${b.title}\n` : "• ";
        grouped[key].push(`${header}${b.body}`);
      }
      const teachingBlocksBlock = Object.keys(grouped).length > 0
        ? `\nCHAPTER TEACHING BLOCKS (Lee's accumulated notes for this chapter — use as grounding when crafting the CEQ and its teaching script / common mistake / student explanation):\n${Object.entries(grouped).map(([label, items]) => `\n## ${label}\n${items.join("\n\n")}`).join("\n")}\n`
        : "";


      if (splitInto === 1) {
        userPrompt = `${sourceBlock}${notesBlock}${teachingBlocksBlock}

LEE'S DICTATION (transcribed from voice — this is the primary source of intent. Listen for what he wants tested, what's tricky, common traps, and the teaching angle):
"""
${dict.dictation}
"""

CURRENT DRAFT (any non-empty fields are Lee's typed notes — incorporate them, do NOT contradict them):
- title: ${cur.title || "(blank)"}
- ceq_type: ${cur.ceq_type || "short_answer"}
- difficulty: ${cur.difficulty || "medium"}
- student_prompt: ${cur.student_prompt || "(blank)"}
- answer: ${cur.answer || "(blank)"}
- explanation: ${cur.explanation || "(blank)"}
- teaching_script: ${cur.teaching_script || "(blank)"}
- common_mistake: ${cur.common_mistake || "(blank)"}
- student_explanation: ${cur.student_explanation || "(blank)"}
- admin_notes: ${cur.admin_notes || "(blank)"}

Teaching blocks Lee wants filled (in addition to whatever the dictation implies): ${blocksList}

Build ONE polished CEQ that captures the test angle Lee described. Use his words and framing where they make the question sharper. Fill the teaching_script, common_mistake, and student_explanation when the dictation gave you material for them.

Return JSON with EXACTLY these keys (use "" for blanks, [] for mc_choices unless multiple_choice):
{
  "title": "...",
  "ceq_type": "multiple_choice|short_answer|matching|true_false|journal_entry|calculation|t_account|fill_in_blank",
  "difficulty": "easy|medium|hard",
  "student_prompt": "...",
  "answer": "...",
  "explanation": "...",
  "mc_choices": [{"id":"a","text":"...","correct":false}],
  "formula_block": "",
  "je_block": "",
  "t_account_block": "",
  "teaching_script": "",
  "common_mistake": "",
  "student_explanation": ""
}`;
      } else {
        isVariants = true;
        userPrompt = `${sourceBlock}${notesBlock}${teachingBlocksBlock}

LEE'S DICTATION (transcribed from voice — he rambled through several CEQ ideas in one take. Split into distinct CEQs):
"""
${dict.dictation}
"""

GENERATE EXACTLY ${splitInto} distinct CEQs from the dictation. Each one should capture a separate idea or angle Lee mentioned. Preserve his voice and teaching framing. Fill teaching_script and common_mistake when the dictation gave you material.

Return JSON with EXACTLY this shape:
{
  "ceqs": [
    {
      "title": "...",
      "ceq_type": "multiple_choice|short_answer|matching|true_false|journal_entry|calculation|t_account|fill_in_blank",
      "difficulty": "easy|medium|hard",
      "student_prompt": "...",
      "answer": "...",
      "explanation": "...",
      "mc_choices": [{"id":"a","text":"...","correct":false}],
      "formula_block": "",
      "je_block": "",
      "t_account_block": "",
      "teaching_script": "",
      "common_mistake": "",
      "student_explanation": ""
    }
  ]
}
Use "" for fields you don't fill and [] for mc_choices unless ceq_type is multiple_choice.`;
      }
    } else if (body.mode === "variants") {
      isVariants = true;
      const seed = body.seedCeq ?? {};
      const styles = (body.styles ?? []).map((s) => `- ${STYLE_LABEL[s] ?? s}`).join("\n");
      const count = Math.max(1, Math.min(10, body.count ?? 3));

      userPrompt = `${sourceBlock}

SEED CEQ (Lee's hand-crafted CEQ — use as the primary inspiration; preserve voice and teaching angle):
- title: ${seed.title || "(none)"}
- ceq_type: ${seed.ceq_type || "short_answer"}
- difficulty: ${seed.difficulty || "medium"}
- student_prompt: ${seed.student_prompt || ""}
- answer: ${seed.answer || ""}
- explanation: ${seed.explanation || ""}
- teaching_script: ${seed.teaching_script || ""}
- common_mistake: ${seed.common_mistake || ""}
- student_explanation (concept notes / reference lists): ${seed.student_explanation || ""}
- admin_notes (internal): ${seed.admin_notes || ""}

GENERATE ${count} NEW CEQ VARIANTS using these styles (mix across the set):
${styles}

Each variant must be a fresh CEQ that riffs on the seed — not a copy. Lean on the seed's teaching_script, common_mistake, and student_explanation to keep Lee's angle.

Return JSON with EXACTLY this shape:
{
  "ceqs": [
    {
      "title": "...",
      "ceq_type": "multiple_choice|short_answer|matching|true_false|journal_entry|calculation|t_account|fill_in_blank",
      "difficulty": "easy|medium|hard",
      "student_prompt": "...",
      "answer": "...",
      "explanation": "...",
      "mc_choices": [{"id":"a","text":"...","correct":false}],
      "formula_block": "",
      "je_block": "",
      "t_account_block": "",
      "teaching_script": "",
      "common_mistake": "",
      "student_explanation": ""
    }
  ]
}
Use "" for fields you don't fill and [] for mc_choices unless ceq_type is multiple_choice.`;
    } else {
      const single = body as SingleBody;
      const blocksList = Object.entries(single.includeBlocks ?? {})
        .filter(([, v]) => v)
        .map(([k]) => k)
        .join(", ") || "(none)";

      userPrompt = `${sourceBlock}
LEE'S DRAFT INSTRUCTION FOR THE NEW CEQ:
${single.draftInstruction || "(no draft provided — derive a focused exam-style question from the source)"}

REQUIREMENTS:
- CEQ type: ${single.ceqType}
- Difficulty: ${single.difficulty}
- Working title (optional, refine if blank): ${single.title || "(blank)"}
- Teaching blocks to fill: ${blocksList}

Produce a fresh CEQ inspired by — not copied from — the source. Numbers may shift; the concept being tested must stay.

Return JSON with EXACTLY these keys (use "" for fields you don't fill, [] for mc_choices):
{
  "title": "short descriptive title",
  "student_prompt": "the exam-style prompt the student sees",
  "answer": "the correct answer, concise",
  "explanation": "full walkthrough with **(a)** style headers and monospace math/JE blocks",
  "mc_choices": [{"id":"a","text":"...","correct":false}],
  "formula_block": ${single.includeBlocks?.formula ? '"the relevant formula with brief why"' : '""'},
  "je_block": ${single.includeBlocks?.je ? '"the journal entries in monospace"' : '""'},
  "t_account_block": ${single.includeBlocks?.t_accounts ? '"T-account walkthrough"' : '""'},
  "teaching_script": ${single.includeBlocks?.teaching_script ? '"how Lee would teach this in 30 seconds"' : '""'},
  "common_mistake": ${single.includeBlocks?.common_mistake ? '"the trap most students fall into"' : '""'},
  "student_explanation": ${single.includeBlocks?.student_explanation ? '"plain-English version a struggling student would get"' : '""'}
}`;
    }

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
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

    let resp = await callOpenAI("gpt-5.5");
    if (resp.status === 404 || resp.status === 400) {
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

    if (isVariants) {
      const ceqs = Array.isArray((parsed as any).ceqs) ? (parsed as any).ceqs : [];
      return new Response(JSON.stringify({ ceqs }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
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
