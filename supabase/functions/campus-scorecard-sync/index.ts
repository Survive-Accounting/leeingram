// Syncs campus enrollment + tuition from the US Dept of Education
// College Scorecard API (free, official IPEDS data).
// Docs: https://collegescorecard.ed.gov/data/api-documentation/
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SCORECARD_URL = "https://api.data.gov/ed/collegescorecard/v1/schools";

const FIELDS = [
  "id",
  "school.name",
  "school.state",
  "school.city",
  "school.school_url",
  "latest.student.size",
  "latest.student.enrollment.undergrad_12_month",
  "latest.cost.tuition.in_state",
  "latest.cost.tuition.out_of_state",
  "latest.cost.academic_year",
].join(",");

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(the|of|at|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function similarity(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return 1;
  const ta = new Set(na.split(" "));
  const tb = new Set(nb.split(" "));
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : inter / union;
}

async function searchScorecard(apiKey: string, name: string, state: string | null): Promise<any[]> {
  const params = new URLSearchParams({
    "api_key": apiKey,
    "fields": FIELDS,
    "per_page": "20",
    "school.operating": "1",
  });
  // School name search (Scorecard supports school.search by name)
  params.set("school.search", name);
  if (state) params.set("school.state", state);

  const r = await fetch(`${SCORECARD_URL}?${params.toString()}`, {
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`Scorecard ${r.status}: ${t.slice(0, 200)}`);
  }
  const data = await r.json();
  return data.results || [];
}

async function processOne(supabase: any, apiKey: string, campusId: string, force: boolean) {
  const { data: campus, error: cErr } = await supabase
    .from("campuses")
    .select("id, name, state, country, ipeds_unitid, enrollment_source")
    .eq("id", campusId)
    .single();
  if (cErr || !campus) throw new Error(cErr?.message || "Campus not found");

  // Skip non-US (Scorecard is US-only)
  const isUS = !campus.country || /^(us|usa|united states)/i.test(campus.country);
  if (!isUS) {
    return { campus_id: campusId, status: "skipped", reason: "non_us" };
  }

  if (!force && campus.enrollment_source === "college_scorecard") {
    return { campus_id: campusId, status: "skipped", reason: "already_synced" };
  }

  let results: any[] = [];
  try {
    // If we already have UNITID, fetch directly
    if (campus.ipeds_unitid && !force) {
      const params = new URLSearchParams({
        api_key: apiKey,
        fields: FIELDS,
        id: String(campus.ipeds_unitid),
      });
      const r = await fetch(`${SCORECARD_URL}?${params.toString()}`, { signal: AbortSignal.timeout(30000) });
      if (r.ok) results = (await r.json()).results || [];
    }
    if (!results.length) {
      results = await searchScorecard(apiKey, campus.name, campus.state || null);
    }
  } catch (e) {
    return { campus_id: campusId, status: "failed", error: (e as Error).message };
  }

  if (!results.length) {
    return { campus_id: campusId, status: "no_match", searched: campus.name };
  }

  // Rank by name similarity
  const ranked = results
    .map((r) => ({ r, sim: similarity(campus.name, r["school.name"] || "") }))
    .sort((a, b) => b.sim - a.sim);
  const best = ranked[0];
  if (best.sim < 0.4) {
    return {
      campus_id: campusId,
      status: "low_confidence_match",
      best_match: best.r["school.name"],
      similarity: Number(best.sim.toFixed(2)),
    };
  }

  const r = best.r;
  const inState = r["latest.cost.tuition.in_state"];
  const outState = r["latest.cost.tuition.out_of_state"];
  const totalEnrollment = r["latest.student.size"];
  const undergrad12mo = r["latest.student.enrollment.undergrad_12_month"];
  const acadYear = r["latest.cost.academic_year"];

  const update: any = {
    ipeds_unitid: r.id,
    scorecard_school_name: r["school.name"],
    total_enrollment: totalEnrollment ?? null,
    undergrad_enrollment: undergrad12mo ?? null,
    enrollment_source: "college_scorecard",
    enrollment_source_year: acadYear ? String(acadYear) : null,
    enrollment_updated_at: new Date().toISOString(),
  };
  if (inState != null) {
    update.annual_tuition_in_state_cents = Math.round(Number(inState) * 100);
    update.tuition_source = "college_scorecard";
    update.tuition_currency = "USD";
    update.tuition_estimated_at = new Date().toISOString();
    update.tuition_source_url = "https://collegescorecard.ed.gov/school/?" + r.id;
    update.tuition_notes = acadYear ? `College Scorecard, ${acadYear} academic year` : "College Scorecard";
  }
  if (outState != null) {
    update.annual_tuition_out_state_cents = Math.round(Number(outState) * 100);
  } else if (inState != null) {
    // Private/single-rate school: mirror
    update.annual_tuition_out_state_cents = Math.round(Number(inState) * 100);
  }

  const { error: uErr } = await supabase.from("campuses").update(update).eq("id", campusId);
  if (uErr) throw new Error(uErr.message);

  return {
    campus_id: campusId,
    status: "synced",
    matched: r["school.name"],
    similarity: Number(best.sim.toFixed(2)),
    ipeds_unitid: r.id,
    total_enrollment: totalEnrollment,
    undergrad_enrollment: undergrad12mo,
    tuition_in_state: inState,
    tuition_out_state: outState,
    academic_year: acadYear,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("DATA_GOV_API_KEY");
    if (!apiKey) throw new Error("DATA_GOV_API_KEY not set");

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
        results.push(await processOne(supabase, apiKey, id, !!force));
      } catch (e) {
        results.push({ campus_id: id, status: "failed", error: (e as Error).message });
      }
      // gentle pacing
      await new Promise((r) => setTimeout(r, 150));
    }

    const summary = {
      processed: results.length,
      synced: results.filter((r) => r.status === "synced").length,
      skipped: results.filter((r) => r.status === "skipped").length,
      no_match: results.filter((r) => r.status === "no_match").length,
      low_confidence: results.filter((r) => r.status === "low_confidence_match").length,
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
