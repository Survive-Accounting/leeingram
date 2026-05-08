// HIPOLABS university lookup — searches http://universities.hipolabs.com
// by university name, saves result(s) back to the campuses row, and sets
// hipolabs_status accordingly. Supports single campus, batch, and explicit
// "use this match" selection from a multi-match list.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const HIPOLABS_URL = "http://universities.hipolabs.com/search";

interface HipolabsMatch {
  name: string;
  country?: string;
  "state-province"?: string | null;
  domains?: string[];
  web_pages?: string[];
  alpha_two_code?: string;
}

type Status =
  | "not_started"
  | "found_single_match"
  | "needs_manual_match"
  | "no_match"
  | "error";

async function searchHipolabs(name: string, country = "United States"): Promise<HipolabsMatch[]> {
  const url = `${HIPOLABS_URL}?name=${encodeURIComponent(name)}&country=${encodeURIComponent(country)}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HIPOLABS HTTP ${r.status}`);
  const data = await r.json();
  return Array.isArray(data) ? data : [];
}

function pickPrimary(match: HipolabsMatch) {
  const domains = (match.domains || []).filter(Boolean);
  const websites = (match.web_pages || []).filter(Boolean);
  const eduDomain = domains.find(d => d.toLowerCase().endsWith(".edu")) || domains[0] || null;
  return {
    domains,
    email_domain: eduDomain,
    website_url: websites[0] || null,
  };
}

async function processOne(supabase: any, campusId: string, override?: HipolabsMatch) {
  const { data: campus, error: cErr } = await supabase
    .from("campuses")
    .select("id, name, short_name, country")
    .eq("id", campusId)
    .single();
  if (cErr || !campus) {
    return { campus_id: campusId, status: "error" as Status, error: cErr?.message || "Campus not found" };
  }

  let matches: HipolabsMatch[];
  let status: Status;
  let primary: ReturnType<typeof pickPrimary> | null = null;

  if (override) {
    matches = [override];
    primary = pickPrimary(override);
    status = "found_single_match";
  } else {
    try {
      const searchName = campus.short_name || campus.name;
      const country = campus.country === "US" ? "United States" : (campus.country || "United States");
      matches = await searchHipolabs(searchName, country);
    } catch (e) {
      const update = {
        hipolabs_status: "error" as Status,
        hipolabs_raw_json: { error: (e as Error).message, attempted_at: new Date().toISOString() },
      };
      await supabase.from("campuses").update(update).eq("id", campusId);
      return { campus_id: campusId, status: "error" as Status, error: (e as Error).message };
    }

    if (matches.length === 0) {
      status = "no_match";
    } else if (matches.length === 1) {
      status = "found_single_match";
      primary = pickPrimary(matches[0]);
    } else {
      status = "needs_manual_match";
    }
  }

  const update: Record<string, unknown> = {
    hipolabs_status: status,
    hipolabs_raw_json: {
      query_name: campus.short_name || campus.name,
      match_count: matches.length,
      matches,
      fetched_at: new Date().toISOString(),
      auto_selected: !!override || matches.length === 1,
    },
  };

  if (primary) {
    if (primary.domains.length) update.domains = primary.domains;
    if (primary.email_domain) update.email_domain = primary.email_domain;
    if (primary.website_url) update.website_url = primary.website_url;
  }

  const { error: uErr } = await supabase.from("campuses").update(update).eq("id", campusId);
  if (uErr) {
    return { campus_id: campusId, status: "error" as Status, error: uErr.message };
  }

  return { campus_id: campusId, status, match_count: matches.length, primary };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json().catch(() => ({}));
    const { campus_id, campus_ids, selected_match } = body as {
      campus_id?: string;
      campus_ids?: string[];
      selected_match?: HipolabsMatch;
    };

    if (campus_id && selected_match) {
      const result = await processOne(supabase, campus_id, selected_match);
      return new Response(JSON.stringify({ result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ids = campus_ids?.length ? campus_ids : (campus_id ? [campus_id] : []);
    if (!ids.length) {
      return new Response(JSON.stringify({ error: "campus_id or campus_ids required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Sequential to be polite to the public HIPOLABS API.
    const results = [];
    for (const id of ids) {
      results.push(await processOne(supabase, id));
      // tiny delay between requests
      await new Promise(r => setTimeout(r, 200));
    }

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
