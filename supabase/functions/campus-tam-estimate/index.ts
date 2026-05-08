// AI-powered TAM (Total Addressable Market) estimation per campus.
// For each selected campus, estimates how many students take Intro 1, Intro 2,
// Intermediate 1, and Intermediate 2 accounting per year. Uses OpenAI gpt-5
// with tool calling for structured output.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o";

const TAM_TOOL = {
  type: "function" as const,
  function: {
    name: "save_tam_estimate",
    description:
      "Estimate the annual student volume for the four core Survive Accounting courses at a campus. Use ranges (low/base/high) — do NOT pretend to be exact.",
    parameters: {
      type: "object",
      properties: {
        source_type: {
          type: "string",
          enum: [
            "college_scorecard",
            "ipeds",
            "public_course_schedule",
            "opensyllabus_proxy",
            "adoption_proxy",
            "ai_estimate",
            "manual_override",
            "unavailable",
          ],
          description:
            "Best characterization of the strongest evidence you used. Use 'unavailable' only if you truly cannot estimate.",
        },
        source_year: { type: "string", description: "e.g. '2023' if you used a specific year." },
        source_url: { type: "string", description: "Optional. Empty string if none." },
        confidence_label: {
          type: "string",
          enum: ["high", "medium", "low", "unknown"],
          description:
            "high = real course enrollment data; medium = official enrollment + program proxy; low = adoption-only / pure estimate; unknown = insufficient data.",
        },
        confidence_score: { type: "integer", minimum: 0, maximum: 100 },
        undergraduate_enrollment: { type: "integer", description: "Best estimate of total undergrad enrollment. Omit if unknown." },
        total_enrollment: { type: "integer" },
        business_school_enrollment: { type: "integer" },
        accounting_major_estimate: { type: "integer", description: "Estimated number of accounting majors enrolled (all years)." },
        accounting_completions: { type: "integer", description: "Annual accounting bachelor's completions if known." },
        business_completions: { type: "integer" },
        tam_intro1: {
          type: "object",
          properties: {
            low: { type: "integer" },
            base: { type: "integer" },
            high: { type: "integer" },
          },
          required: ["low", "base", "high"],
        },
        tam_intro2: {
          type: "object",
          properties: {
            low: { type: "integer" },
            base: { type: "integer" },
            high: { type: "integer" },
          },
          required: ["low", "base", "high"],
        },
        tam_intermediate1: {
          type: "object",
          properties: {
            low: { type: "integer" },
            base: { type: "integer" },
            high: { type: "integer" },
          },
          required: ["low", "base", "high"],
        },
        tam_intermediate2: {
          type: "object",
          properties: {
            low: { type: "integer" },
            base: { type: "integer" },
            high: { type: "integer" },
          },
          required: ["low", "base", "high"],
        },
        assumptions: {
          type: "object",
          description: "Assumptions made in the estimate.",
          properties: {
            intro_pct_of_undergrad: { type: "number", description: "% of undergrads taking intro accounting in a year (e.g. 0.06)" },
            intermediate_pct_of_accounting_majors: { type: "number" },
            data_sources_used: { type: "array", items: { type: "string" } },
            notes: { type: "string" },
          },
        },
        ai_summary: { type: "string", description: "2-3 sentence plain English summary of the estimate." },
      },
      required: [
        "source_type",
        "confidence_label",
        "confidence_score",
        "tam_intro1",
        "tam_intro2",
        "tam_intermediate1",
        "tam_intermediate2",
        "assumptions",
        "ai_summary",
      ],
    },
  },
};

async function callOpenAI(campus: any, intel: any | null): Promise<any> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY not set");

  const ctx = [
    `University: ${campus.name}`,
    campus.short_name && `Short name: ${campus.short_name}`,
    campus.city && campus.state && `Location: ${campus.city}, ${campus.state}`,
    campus.country && `Country: ${campus.country}`,
    campus.school_type && `Type: ${campus.school_type}`,
    campus.business_school_name && `Business school: ${campus.business_school_name}`,
    campus.accounting_department_name && `Accounting dept: ${campus.accounting_department_name}`,
    campus.website_url && `Website: ${campus.website_url}`,
    intel?.adoption_count_intro != null && `Wild/Shaw intro adoption count: ${intel.adoption_count_intro}`,
    intel?.adoption_count_intermediate != null && `Kieso intermediate adoption count: ${intel.adoption_count_intermediate}`,
    intel?.adoption_count_total != null && `Total textbook adoption count: ${intel.adoption_count_total}`,
    intel?.institution_type && `Institution type (intel): ${intel.institution_type}`,
    intel?.international && `International campus: yes`,
  ].filter(Boolean).join("\n");

  const prompt = `You are estimating the Total Addressable Market (TAM) of accounting students per year at a university for Survive Accounting, a study platform.

Campus context:
${ctx}

For this campus, estimate the ANNUAL student volume in each of these four courses:
- Intro Financial Accounting (Intro 1)
- Intro Managerial Accounting (Intro 2)
- Intermediate Accounting I
- Intermediate Accounting II

Estimation guidance:
- Use ranges (low/base/high). Never pretend exact precision.
- For Intro courses: many non-accounting business majors take them. Typical large public US universities have hundreds to a few thousand intro accounting students per year.
- For Intermediate courses: only serious accounting students. Usually 30-300 per year depending on program size.
- Adoption counts are a confidence signal, NOT a direct student count. High intermediate adoption suggests a real program.
- Community colleges may have meaningful intro volume but very low intermediate volume.
- International campuses: data is harder. Lower confidence unless you really know it.
- If you only have name + location, be honest: confidence_label='low' or 'unknown' and conservative ranges.
- For the four major US flagships (Texas, Michigan, Illinois, BYU, Indiana, USC, etc.) you may be more confident.
- If you genuinely have no signal at all, set source_type='unavailable' and put 0/0/0 ranges with confidence_label='unknown'.

Return everything via the save_tam_estimate tool.`;

  const r = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      tools: [TAM_TOOL],
      tool_choice: { type: "function", function: { name: "save_tam_estimate" } },
    }),
    signal: AbortSignal.timeout(90000),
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

function computeTamScore(totalBase: number, confidence: string): { score: number; tier: string } {
  let sizeScore = 0;
  if (totalBase >= 4000) sizeScore = 80;
  else if (totalBase >= 2500) sizeScore = 65;
  else if (totalBase >= 1500) sizeScore = 50;
  else if (totalBase >= 800) sizeScore = 35;
  else if (totalBase >= 300) sizeScore = 20;
  else if (totalBase > 0) sizeScore = 10;

  const confMult = confidence === "high" ? 1.0 : confidence === "medium" ? 0.85 : confidence === "low" ? 0.65 : 0.4;
  const score = Math.round(sizeScore * confMult + (confidence === "high" ? 20 : confidence === "medium" ? 12 : confidence === "low" ? 5 : 0));

  let tier = "unknown";
  if (totalBase === 0 && confidence === "unknown") tier = "unknown";
  else if (score >= 75) tier = "very_high";
  else if (score >= 55) tier = "high";
  else if (score >= 30) tier = "medium";
  else tier = "low";

  return { score: Math.min(100, score), tier };
}

async function processOne(supabase: any, campusId: string, force: boolean) {
  const { data: campus, error: cErr } = await supabase
    .from("campuses")
    .select("id, name, short_name, city, state, country, school_type, business_school_name, accounting_department_name, website_url")
    .eq("id", campusId)
    .single();
  if (cErr || !campus) throw new Error(cErr?.message || "Campus not found");

  const { data: existing } = await supabase
    .from("campus_tam_estimates")
    .select("id, source_type, estimated_at")
    .eq("campus_id", campusId)
    .maybeSingle();

  if (existing && !force) {
    return { campus_id: campusId, status: "skipped", reason: "estimate_exists" };
  }

  const { data: intel } = await supabase
    .from("campus_intelligence")
    .select("adoption_count_intro, adoption_count_intermediate, adoption_count_total, adoption_tracks, adoption_sources, institution_type, international")
    .eq("campus_id", campusId)
    .maybeSingle();

  let result: any;
  try {
    result = await callOpenAI(campus, intel);
  } catch (e) {
    return { campus_id: campusId, status: "failed", error: (e as Error).message };
  }

  const i1 = result.tam_intro1 || { low: 0, base: 0, high: 0 };
  const i2 = result.tam_intro2 || { low: 0, base: 0, high: 0 };
  const m1 = result.tam_intermediate1 || { low: 0, base: 0, high: 0 };
  const m2 = result.tam_intermediate2 || { low: 0, base: 0, high: 0 };

  const totalLow = (i1.low || 0) + (i2.low || 0) + (m1.low || 0) + (m2.low || 0);
  const totalBase = (i1.base || 0) + (i2.base || 0) + (m1.base || 0) + (m2.base || 0);
  const totalHigh = (i1.high || 0) + (i2.high || 0) + (m1.high || 0) + (m2.high || 0);

  const conf = result.confidence_label || "low";
  const { score, tier } = computeTamScore(totalBase, conf);

  const row = {
    campus_id: campusId,
    source_type: result.source_type || "ai_estimate",
    source_year: result.source_year || null,
    source_url: result.source_url || null,
    confidence_score: result.confidence_score ?? 0,
    confidence_label: conf,
    undergraduate_enrollment: result.undergraduate_enrollment ?? null,
    total_enrollment: result.total_enrollment ?? null,
    business_school_enrollment: result.business_school_enrollment ?? null,
    accounting_major_estimate: result.accounting_major_estimate ?? null,
    accounting_completions: result.accounting_completions ?? null,
    business_completions: result.business_completions ?? null,
    adoption_count_intro: intel?.adoption_count_intro ?? 0,
    adoption_count_intermediate: intel?.adoption_count_intermediate ?? 0,
    adoption_count_total: intel?.adoption_count_total ?? 0,
    adoption_tracks: intel?.adoption_tracks ?? [],
    adoption_sources: intel?.adoption_sources ?? [],
    tam_intro1_low: i1.low ?? 0,
    tam_intro1_base: i1.base ?? 0,
    tam_intro1_high: i1.high ?? 0,
    tam_intro2_low: i2.low ?? 0,
    tam_intro2_base: i2.base ?? 0,
    tam_intro2_high: i2.high ?? 0,
    tam_intermediate1_low: m1.low ?? 0,
    tam_intermediate1_base: m1.base ?? 0,
    tam_intermediate1_high: m1.high ?? 0,
    tam_intermediate2_low: m2.low ?? 0,
    tam_intermediate2_base: m2.base ?? 0,
    tam_intermediate2_high: m2.high ?? 0,
    tam_total_low: totalLow,
    tam_total_base: totalBase,
    tam_total_high: totalHigh,
    tam_score: score,
    tam_tier: tier,
    assumptions_json: result.assumptions || {},
    raw_source_json: { raw: result, model: MODEL, generated_at: new Date().toISOString() },
    ai_summary: result.ai_summary || null,
    estimated_at: new Date().toISOString(),
  };

  if (existing) {
    const { error: uErr } = await supabase.from("campus_tam_estimates").update(row).eq("id", existing.id);
    if (uErr) throw new Error(uErr.message);
  } else {
    const { error: iErr } = await supabase.from("campus_tam_estimates").insert(row);
    if (iErr) throw new Error(iErr.message);
  }

  try {
    const { data: intelRow } = await supabase
      .from("campus_intelligence")
      .select("id")
      .eq("campus_id", campusId)
      .maybeSingle();
    if (intelRow?.id) {
      await supabase.from("campus_intelligence").update({
        tam_score: score,
        tam_tier: tier,
        tam_total_base: totalBase,
        tam_confidence_label: conf,
      }).eq("id", intelRow.id);
      await supabase.rpc("recompute_campus_intelligence_score", { p_id: intelRow.id });
    }
  } catch (_e) {}

  return {
    campus_id: campusId,
    status: "estimated",
    tam_total_base: totalBase,
    tam_tier: tier,
    confidence: conf,
    low_confidence: conf === "low" || conf === "unknown",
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
      await new Promise((r) => setTimeout(r, 300));
    }

    const summary = {
      processed: results.length,
      estimated: results.filter((r) => r.status === "estimated").length,
      skipped: results.filter((r) => r.status === "skipped").length,
      failed: results.filter((r) => r.status === "failed").length,
      low_confidence: results.filter((r) => r.low_confidence).length,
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
