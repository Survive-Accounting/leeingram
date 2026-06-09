// AI-powered annual tuition estimation per campus.
// For each campus, asks OpenAI for the published undergraduate annual tuition
// (in-state and out-of-state if applicable). Stores in campuses table.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o";

const TOOL = {
  type: "function" as const,
  function: {
    name: "save_tuition_estimate",
    description:
      "Save the most recent published annual undergraduate tuition for a university. Tuition only (not room/board/fees). USD by default.",
    parameters: {
      type: "object",
      properties: {
        in_state_annual_usd: { type: "integer", description: "Annual in-state undergrad tuition in whole USD. Omit / 0 if unknown or not applicable." },
        out_state_annual_usd: { type: "integer", description: "Annual out-of-state undergrad tuition in whole USD. For private/international schools where there's only one rate, set this equal to in_state." },
        currency: { type: "string", description: "ISO currency, default USD." },
        source_url: { type: "string", description: "Optional URL of source page (e.g. tuition & fees page)." },
        notes: { type: "string", description: "One short sentence: academic year referenced, whether single rate vs in/out-of-state, any caveats." },
        confidence: { type: "string", enum: ["high", "medium", "low", "unknown"] },
      },
      required: ["currency", "confidence"],
    },
  },
};

async function callOpenAI(campus: any): Promise<any> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY not set");

  const ctx = [
    `University: ${campus.name}`,
    campus.short_name && `Short name: ${campus.short_name}`,
    campus.city && campus.state && `Location: ${campus.city}, ${campus.state}`,
    campus.country && `Country: ${campus.country}`,
    campus.school_type && `Type: ${campus.school_type}`,
    campus.website_url && `Website: ${campus.website_url}`,
  ].filter(Boolean).join("\n");

  const prompt = `You are looking up the most recent published annual undergraduate tuition at a university.

Campus:
${ctx}

Return ANNUAL undergraduate tuition only — exclude room/board, fees, books, health insurance.

Rules:
- US public universities: provide BOTH in_state_annual_usd and out_state_annual_usd.
- US private universities: tuition is the same for everyone — set in_state_annual_usd = out_state_annual_usd.
- International universities: convert to USD at a reasonable recent rate, set both to the same number, mention original currency in notes.
- Use the most recent academic year you know (2024-25 or 2025-26 preferred).
- If you don't know, set confidence='unknown' and omit the numbers — do NOT make up a number.
- For well-known major US universities you may be confident.
- Be conservative on small/obscure schools.

Return via the save_tuition_estimate tool.`;

  const r = await fetch(OPENAI_URL, {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      tools: [TOOL],
      tool_choice: { type: "function", function: { name: "save_tuition_estimate" } },
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!r.ok) {
    const t = await r.text();
    throw new Error(`OpenAI ${r.status}: ${t.slice(0, 300)}`);
  }
  const data = await r.json();
  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  if (!toolCall?.function?.arguments) throw new Error("No tool_call in OpenAI response");
  return JSON.parse(toolCall.function.arguments);
}

async function processOne(supabase: any, campusId: string, force: boolean) {
  const { data: campus, error: cErr } = await supabase
    .from("campuses")
    .select("id, name, short_name, city, state, country, school_type, website_url, annual_tuition_in_state_cents, tuition_estimated_at")
    .eq("id", campusId)
    .single();
  if (cErr || !campus) throw new Error(cErr?.message || "Campus not found");

  if (!force && campus.annual_tuition_in_state_cents != null) {
    return { campus_id: campusId, status: "skipped", reason: "tuition_exists" };
  }

  let result: any;
  try {
    result = await callOpenAI(campus);
  } catch (e) {
    return { campus_id: campusId, status: "failed", error: (e as Error).message };
  }

  const inState = Number.isFinite(result.in_state_annual_usd) ? Math.round(result.in_state_annual_usd) : null;
  const outState = Number.isFinite(result.out_state_annual_usd) ? Math.round(result.out_state_annual_usd) : null;

  const update: any = {
    annual_tuition_in_state_cents: inState != null ? inState * 100 : null,
    annual_tuition_out_state_cents: outState != null ? outState * 100 : null,
    tuition_currency: result.currency || "USD",
    tuition_source_url: result.source_url || null,
    tuition_notes: result.notes || null,
    tuition_estimated_at: new Date().toISOString(),
  };

  const { error: uErr } = await supabase.from("campuses").update(update).eq("id", campusId);
  if (uErr) throw new Error(uErr.message);

  return {
    campus_id: campusId,
    status: "estimated",
    in_state_usd: inState,
    out_state_usd: outState,
    confidence: result.confidence,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json().catch(() => ({}));
    const { campus_id, campus_ids, force } = body as {
      campus_id?: string;
      campus_ids?: string[];
      force?: boolean;
    };
    const ids = campus_ids?.length ? campus_ids : campus_id ? [campus_id] : [];
    if (!ids.length) {
      return new Response(JSON.stringify({ error: "campus_id or campus_ids required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results: any[] = [];
    for (const id of ids) {
      try {
        results.push(await processOne(supabase, id, !!force));
      } catch (e) {
        results.push({ campus_id: id, status: "failed", error: (e as Error).message });
      }
      await new Promise((r) => setTimeout(r, 200));
    }

    const summary = {
      processed: results.length,
      estimated: results.filter((r) => r.status === "estimated").length,
      skipped: results.filter((r) => r.status === "skipped").length,
      failed: results.filter((r) => r.status === "failed").length,
    };

    return new Response(JSON.stringify({ summary, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
