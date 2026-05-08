// HIPOLABS university lookup — assisted matching, not guaranteed truth.
// Searches http://universities.hipolabs.com using normalized name variants,
// scores candidates against the campus's stored state/country, and writes
// results back. Never auto-publishes.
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
  | "error"
  | "skipped_junk";

// ---------- Normalization ----------

const JUNK_PATTERNS = [
  /\bbookstore\b/i,
  /\bbook\s*store\b/i,
  /\bvendor\b/i,
  /\bsupplier\b/i,
  /\binternal\s+account\b/i,
  /\btest\s+account\b/i,
  /\bdo\s+not\s+use\b/i,
  /\bdupe\b/i,
  /\bduplicate\b/i,
  /\bdummy\b/i,
];

function isJunkRecord(name: string): boolean {
  if (!name) return true;
  return JUNK_PATTERNS.some((re) => re.test(name));
}

const CAMPUS_LABEL_STRIPS = [
  /\bmain\s+campus\b/gi,
  /\bdowntown\s+campus\b/gi,
  /\bdowntown\b/gi,
  /\bnorth\s+campus\b/gi,
  /\bsouth\s+campus\b/gi,
  /\beast\s+campus\b/gi,
  /\bwest\s+campus\b/gi,
  /\bkent\s+campus\b/gi,
  /\bcentral\s+campus\b/gi,
  /\bonline\s+campus\b/gi,
  /\bextension\s+campus\b/gi,
  /\bsatellite\s+campus\b/gi,
  /\b-\s*campus\b/gi,
];

const ABBREV_EXPANSIONS: Array<[RegExp, string]> = [
  [/\bUNIV\b\.?/gi, "University"],
  [/\bU\b\.?(?=\s)/g, "University"],
  [/\bCLG\b\.?/gi, "College"],
  [/\bCOLL\b\.?/gi, "College"],
  [/\bCOMM\b\.?/gi, "Community"],
  [/\bCMTY\b\.?/gi, "Community"],
  [/\bTECH\b\.?/gi, "Technical"],
  [/\bINST\b\.?/gi, "Institute"],
  [/\bST\b\.?(?=\s)/gi, "State"],
  [/\bN\b\.?(?=\s)/g, "North"],
  [/\bS\b\.?(?=\s)/g, "South"],
  [/\bE\b\.?(?=\s)/g, "East"],
  [/\bW\b\.?(?=\s)/g, "West"],
];

function normalizeName(raw: string): string {
  let s = raw || "";
  // strip campus labels
  for (const re of CAMPUS_LABEL_STRIPS) s = s.replace(re, " ");
  // expand abbreviations
  for (const [re, rep] of ABBREV_EXPANSIONS) s = s.replace(re, rep);
  // remove account suffixes like " - Bookstore", "(Bookstore)", "ACCT 12345"
  s = s.replace(/\(.*?\)/g, " ");
  s = s.replace(/\bacct\s*#?\s*\d+/gi, " ");
  s = s.replace(/[#]/g, " ");
  s = s.replace(/[-–—]+/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function buildSearchVariants(name: string, shortName?: string | null): string[] {
  const variants = new Set<string>();
  const add = (v: string) => {
    const t = v.trim();
    if (t.length >= 3) variants.add(t);
  };
  if (shortName) add(shortName);
  add(name);
  add(normalizeName(name));
  if (shortName) add(normalizeName(shortName));
  // also try the first chunk before " - " or " at "
  const head = name.split(/\s[-–—]\s|\s+at\s+/i)[0];
  if (head) add(normalizeName(head));
  return Array.from(variants);
}

// ---------- Scoring ----------

function tokenSetSimilarity(a: string, b: string): number {
  const ta = new Set(a.toLowerCase().split(/\W+/).filter(Boolean));
  const tb = new Set(b.toLowerCase().split(/\W+/).filter(Boolean));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  return inter / Math.max(ta.size, tb.size);
}

interface ScoredMatch {
  match: HipolabsMatch;
  score: number;
  reasons: string[];
}

function scoreMatch(
  m: HipolabsMatch,
  campus: { name: string; short_name?: string | null; state?: string | null; country?: string | null },
): ScoredMatch {
  const reasons: string[] = [];
  let score = 0;

  const sim = Math.max(
    tokenSetSimilarity(m.name, campus.name),
    campus.short_name ? tokenSetSimilarity(m.name, campus.short_name) : 0,
    tokenSetSimilarity(m.name, normalizeName(campus.name)),
  );
  score += sim * 60;
  reasons.push(`name_sim=${sim.toFixed(2)}`);

  const expectedCountry = campus.country === "US" || !campus.country ? "United States" : campus.country;
  if (m.country && m.country.toLowerCase() === expectedCountry.toLowerCase()) {
    score += 10;
    reasons.push("country_match");
  }

  if (campus.state && m["state-province"]) {
    if (m["state-province"]!.toLowerCase() === campus.state.toLowerCase()) {
      score += 20;
      reasons.push("state_match");
    } else {
      score -= 15;
      reasons.push("state_mismatch");
    }
  }

  const hasEdu = (m.domains || []).some((d) => d.toLowerCase().endsWith(".edu"));
  if (hasEdu) {
    score += 10;
    reasons.push("edu_domain");
  }

  return { match: m, score, reasons };
}

// ---------- HIPOLABS calls ----------

async function searchHipolabs(name: string, country = "United States"): Promise<HipolabsMatch[]> {
  const url = `${HIPOLABS_URL}?name=${encodeURIComponent(name)}&country=${encodeURIComponent(country)}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HIPOLABS HTTP ${r.status}`);
  const data = await r.json();
  return Array.isArray(data) ? data : [];
}

function dedupeMatches(matches: HipolabsMatch[]): HipolabsMatch[] {
  const seen = new Set<string>();
  const out: HipolabsMatch[] = [];
  for (const m of matches) {
    const key = `${m.name}|${(m.domains || []).join(",")}`.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(m);
    }
  }
  return out;
}

function pickPrimary(match: HipolabsMatch) {
  const domains = (match.domains || []).filter(Boolean);
  const websites = (match.web_pages || []).filter(Boolean);
  const eduDomain = domains.find((d) => d.toLowerCase().endsWith(".edu")) || domains[0] || null;
  return {
    domains,
    email_domain: eduDomain,
    website_url: websites[0] || null,
  };
}

// ---------- Per-campus processing ----------

async function processOne(supabase: any, campusId: string, override?: HipolabsMatch) {
  const { data: campus, error: cErr } = await supabase
    .from("campuses")
    .select("id, name, short_name, country, state")
    .eq("id", campusId)
    .single();
  if (cErr || !campus) {
    return { campus_id: campusId, status: "error" as Status, error: cErr?.message || "Campus not found" };
  }

  // Junk filter — never look up bookstore/internal/vendor records.
  if (isJunkRecord(campus.name) || (campus.short_name && isJunkRecord(campus.short_name))) {
    const update = {
      hipolabs_status: "skipped_junk" as Status,
      hipolabs_raw_json: {
        skipped: true,
        reason: "name matches junk pattern (bookstore/internal/vendor/duplicate)",
        attempted_at: new Date().toISOString(),
      },
    };
    await supabase.from("campuses").update(update).eq("id", campusId);
    return { campus_id: campusId, status: "skipped_junk" as Status };
  }

  let matches: HipolabsMatch[] = [];
  let scored: ScoredMatch[] = [];
  let status: Status;
  let primary: ReturnType<typeof pickPrimary> | null = null;
  let chosen: HipolabsMatch | null = null;
  const tried: string[] = [];

  if (override) {
    matches = [override];
    scored = [scoreMatch(override, campus)];
    chosen = override;
    primary = pickPrimary(override);
    status = "found_single_match";
  } else {
    const country = campus.country === "US" || !campus.country ? "United States" : campus.country;
    const variants = buildSearchVariants(campus.name, campus.short_name);

    try {
      for (const v of variants) {
        tried.push(v);
        const r = await searchHipolabs(v, country);
        if (r.length) {
          matches = matches.concat(r);
          // stop early once we have a reasonable set
          if (matches.length >= 5) break;
        }
        await new Promise((r) => setTimeout(r, 150));
      }
    } catch (e) {
      const update = {
        hipolabs_status: "error" as Status,
        hipolabs_raw_json: {
          error: (e as Error).message,
          tried,
          attempted_at: new Date().toISOString(),
        },
      };
      await supabase.from("campuses").update(update).eq("id", campusId);
      return { campus_id: campusId, status: "error" as Status, error: (e as Error).message };
    }

    matches = dedupeMatches(matches);
    scored = matches.map((m) => scoreMatch(m, campus)).sort((a, b) => b.score - a.score);

    if (scored.length === 0) {
      status = "no_match";
    } else {
      const top = scored[0];
      const second = scored[1];
      const strong = top.score >= 70;
      const clearWinner = !second || top.score - second.score >= 20;
      if (strong && clearWinner) {
        status = "found_single_match";
        chosen = top.match;
        primary = pickPrimary(top.match);
      } else {
        status = "needs_manual_match";
      }
    }
  }

  const update: Record<string, unknown> = {
    hipolabs_status: status,
    hipolabs_raw_json: {
      query_name: campus.short_name || campus.name,
      tried_variants: tried,
      match_count: matches.length,
      matches,
      scored: scored.map((s) => ({
        name: s.match.name,
        score: Math.round(s.score),
        reasons: s.reasons,
        domains: s.match.domains || [],
        state: s.match["state-province"] || null,
        country: s.match.country || null,
      })),
      auto_selected: !!override || status === "found_single_match",
      fetched_at: new Date().toISOString(),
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

  return { campus_id: campusId, status, match_count: matches.length, chosen, primary };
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
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results = [];
    for (const id of ids) {
      results.push(await processOne(supabase, id));
      await new Promise((r) => setTimeout(r, 200));
    }

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
