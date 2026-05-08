// Resolves the Rate My Professor (RMP) school ID for a given campus.
// Internal-only. Stores raw candidates + best-match metadata on `campuses`.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const RMP_GRAPHQL = "https://www.ratemyprofessors.com/graphql";
// Public anonymous token used by the RMP web client (test:test).
const RMP_AUTH = "Basic dGVzdDp0ZXN0";

const SCHOOL_QUERY = `
query NewSearchSchoolsQuery($query: SchoolSearchQuery!) {
  newSearch {
    schools(query: $query, first: 10) {
      edges {
        cursor
        node { id legacyId name city state }
      }
    }
  }
}`;

// System-level / catch-all institution names that produce noisy RMP matches.
const GENERIC_PATTERNS = [
  /\bsystem\b/i,
  /\bcolleges\b/i,
  /\bivy tech\b/i,
  /\balamo\b/i,
  /\bpenn state\b(?! [a-z])/i, // bare "Penn State" without campus
  /\bsuny\b/i,
  /\bcuny\b/i,
  /\bcal state\b(?! [a-z])/i,
];

const STOPWORDS = new Set([
  "the","of","and","at","in","on","for","a","an","university","college",
  "campus","school","institute","state","community",
]);

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(t => t && !STOPWORDS.has(t));
}

function jaccard(a: string, b: string): number {
  const A = new Set(tokenize(a));
  const B = new Set(tokenize(b));
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  A.forEach(t => { if (B.has(t)) inter++; });
  const union = new Set([...A, ...B]).size;
  return inter / union;
}

interface RmpEdgeNode {
  id: string;
  legacyId: number;
  name: string;
  city: string | null;
  state: string | null;
}

interface ScoredCandidate {
  legacy_id: number;
  graphql_id: string;
  name: string;
  city: string | null;
  state: string | null;
  url: string;
  name_similarity: number;
  city_match: boolean;
  state_match: boolean;
  confidence: number; // 0-100
  confidence_band: "high" | "medium" | "low";
}

function scoreCandidate(
  node: RmpEdgeNode,
  query: { name: string; city: string | null; state: string | null; isGeneric: boolean }
): ScoredCandidate {
  const sim = jaccard(query.name, node.name);
  const cityMatch = !!(query.city && node.city &&
    node.city.trim().toLowerCase() === query.city.trim().toLowerCase());
  const stateMatch = !!(query.state && node.state &&
    node.state.trim().toLowerCase() === query.state.trim().toLowerCase());

  let conf = Math.round(sim * 70); // up to 70 from name
  if (cityMatch) conf += 20;
  if (stateMatch) conf += 10;
  if (query.isGeneric) conf = Math.min(conf, 55); // cap generic
  if (sim < 0.2) conf = Math.min(conf, 20);
  conf = Math.max(0, Math.min(100, conf));

  let band: "high" | "medium" | "low" = "low";
  if (sim >= 0.6 && (cityMatch || stateMatch) && !query.isGeneric) band = "high";
  else if (sim >= 0.6 && !query.isGeneric) band = "medium";
  else if (sim >= 0.45 && !query.isGeneric) band = "medium";

  return {
    legacy_id: node.legacyId,
    graphql_id: node.id,
    name: node.name,
    city: node.city,
    state: node.state,
    url: `https://www.ratemyprofessors.com/school/${node.legacyId}`,
    name_similarity: Math.round(sim * 100) / 100,
    city_match: cityMatch,
    state_match: stateMatch,
    confidence: conf,
    confidence_band: band,
  };
}

async function searchRmp(name: string): Promise<RmpEdgeNode[]> {
  const res = await fetch(RMP_GRAPHQL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": RMP_AUTH,
    },
    body: JSON.stringify({
      query: SCHOOL_QUERY,
      variables: { query: { text: name } },
    }),
  });
  if (!res.ok) throw new Error(`RMP HTTP ${res.status}`);
  const json = await res.json();
  const edges = json?.data?.newSearch?.schools?.edges || [];
  return edges.map((e: any) => e.node).filter((n: any) => n && typeof n.legacyId === "number");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    const body = await req.json();
    const campusId: string | undefined = body?.campus_id;
    if (!campusId || typeof campusId !== "string") {
      return new Response(JSON.stringify({ error: "campus_id required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: campus, error: cErr } = await supabase
      .from("campuses")
      .select("id, name, institution_name, city, state, country")
      .eq("id", campusId)
      .maybeSingle();

    if (cErr || !campus) {
      return new Response(JSON.stringify({ error: cErr?.message || "campus not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const queryName = (campus.institution_name || campus.name || "").trim();
    if (!queryName) {
      await supabase.from("campuses").update({
        rmp_match_status: "error",
        rmp_match_notes: "Missing institution name",
        rmp_last_checked_at: new Date().toISOString(),
      }).eq("id", campusId);
      return new Response(JSON.stringify({ status: "error", reason: "no_name" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isGeneric = GENERIC_PATTERNS.some(rx => rx.test(queryName));

    let nodes: RmpEdgeNode[] = [];
    try {
      nodes = await searchRmp(queryName);
    } catch (e) {
      await supabase.from("campuses").update({
        rmp_match_status: "unavailable",
        rmp_match_notes: `RMP fetch failed: ${(e as Error).message}`,
        rmp_last_checked_at: new Date().toISOString(),
      }).eq("id", campusId);
      return new Response(JSON.stringify({ status: "unavailable" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const scored = nodes
      .map(n => scoreCandidate(n, { name: queryName, city: campus.city, state: campus.state, isGeneric }))
      .sort((a, b) => b.confidence - a.confidence);

    const top = scored[0];
    const second = scored[1];

    let status: string;
    let bestId: string | null = null;
    let bestUrl: string | null = null;
    let bestName: string | null = null;
    let bestConf = 0;
    let notes = "";

    if (scored.length === 0) {
      status = "no_match";
      notes = "RMP returned no schools for this name.";
    } else if (top.confidence >= 75 && (!second || top.confidence - second.confidence >= 15)) {
      status = "matched";
      bestId = String(top.legacy_id);
      bestUrl = top.url;
      bestName = top.name;
      bestConf = top.confidence;
      notes = `Auto-matched (${top.confidence_band}, ${top.confidence}%).`;
    } else if (top.confidence >= 40) {
      status = "needs_manual_match";
      notes = `Multiple plausible candidates (top ${top.confidence}%${second ? `, runner-up ${second.confidence}%` : ""}). Pick one.`;
    } else {
      status = "no_match";
      notes = `Top candidate too weak (${top.confidence}%).`;
    }

    await supabase.from("campuses").update({
      rmp_school_id: bestId,
      rmp_school_url: bestUrl,
      rmp_school_name: bestName,
      rmp_match_status: status,
      rmp_match_confidence: bestConf,
      rmp_match_notes: notes,
      rmp_raw_matches_json: { query: queryName, is_generic: isGeneric, candidates: scored },
      rmp_last_checked_at: new Date().toISOString(),
    }).eq("id", campusId);

    return new Response(JSON.stringify({
      status, confidence: bestConf, candidates: scored.length, top: top || null,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
