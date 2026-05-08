// Live Reddit Listener
// ----------------------------------------------------------------------------
// Polls active rows in `reddit_sources` for recent posts via the Arctic Shift
// public API (no OAuth required), filters by accounting keywords, dedupes,
// inserts into reddit_posts, creates paired reddit_opportunities, runs AI
// triage, updates last_scanned_at, and pushes a dashboard_notification for
// any high-score opportunity (score >= 70).
//
// Triggers:
//   POST { source_ids: ["..."] }       -> scan only those sources
//   POST { limit: 10 }                 -> auto-claim due active sources
//   POST { force: true }               -> ignore scan_frequency_minutes when paired with source_ids
//
// Does NOT:
//   - auto-comment, DM, or scrape Reddit HTML
//   - bypass scan_frequency_minutes unless explicitly forced

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ARCTIC_SHIFT_BASE = "https://arctic-shift.photon-reddit.com/api/posts/search";
const USER_AGENT = "survive-accounting-listener/1.0";

const DEFAULT_KEYWORDS = [
  "accounting",
  "financial accounting",
  "managerial accounting",
  "intermediate accounting",
  "journal entry",
  "journal entries",
  "homework",
  "exam",
  "study guide",
  "kieso",
  "wild",
  "weygandt",
  "acc ",
  "acct",
  "accy",
];

type RedditSource = {
  id: string;
  source_type: string;
  subreddit_name: string | null;
  search_query: string | null;
  campus_id: string | null;
  course_id: string | null;
  scan_frequency_minutes: number;
  last_scanned_at: string | null;
};

type Normalized = {
  reddit_post_id: string | null;
  subreddit: string | null;
  title: string | null;
  body: string | null;
  permalink: string | null;
  url: string | null;
  author: string | null;
  created_utc: string | null;
  score: number | null;
  num_comments: number | null;
  raw: any;
};

async function sha256Hex(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashAuthor(author: string | null): Promise<string | null> {
  if (!author || author === "[deleted]") return null;
  return (await sha256Hex(`reddit:${author.toLowerCase()}`)).slice(0, 16);
}

function matchKeywords(title: string | null, body: string | null): string[] {
  const hay = `${title ?? ""}\n${body ?? ""}`.toLowerCase();
  const hits: string[] = [];
  for (const kw of DEFAULT_KEYWORDS) {
    if (hay.includes(kw.toLowerCase())) hits.push(kw.trim());
  }
  return hits;
}

async function fetchArcticShift(source: RedditSource, sinceEpoch: number): Promise<{
  posts: Normalized[];
  raw: any;
  error?: string;
}> {
  const params = new URLSearchParams();
  params.set("limit", "100");
  params.set("sort", "desc");
  params.set("after", String(sinceEpoch));
  if (source.subreddit_name) {
    params.set("subreddit", source.subreddit_name.replace(/^r\//, ""));
  }
  if (source.search_query) {
    // Arctic Shift uses `selftext` as a free-text filter (subset of Reddit search)
    params.set("selftext", source.search_query);
  }
  const url = `${ARCTIC_SHIFT_BASE}?${params.toString()}`;
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  const text = await res.text();
  if (!res.ok) {
    return { posts: [], raw: { status: res.status, body: text.slice(0, 500) }, error: `Arctic Shift ${res.status}` };
  }
  let json: any;
  try { json = JSON.parse(text); } catch {
    return { posts: [], raw: { body: text.slice(0, 500) }, error: "Arctic Shift returned non-JSON" };
  }
  const data: any[] = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  const posts: Normalized[] = data.map((r) => ({
    reddit_post_id: r.id ? String(r.id) : null,
    subreddit: r.subreddit ?? null,
    title: r.title ?? null,
    body: r.selftext ?? r.body ?? null,
    permalink: r.permalink ? `https://www.reddit.com${r.permalink}` : null,
    url: r.url ?? null,
    author: r.author ?? null,
    created_utc: r.created_utc ? new Date(Number(r.created_utc) * 1000).toISOString() : null,
    score: typeof r.score === "number" ? r.score : null,
    num_comments: typeof r.num_comments === "number" ? r.num_comments : null,
    raw: r,
  }));
  return { posts, raw: { count: posts.length } };
}

async function processSource(supabase: any, source: RedditSource) {
  const startedAt = new Date().toISOString();
  // Look back at least 1 hour, or 2x scan_frequency_minutes (whichever is larger),
  // to give Arctic Shift time to ingest and to catch missed posts.
  const lookbackMin = Math.max(60, source.scan_frequency_minutes * 2);
  const sinceEpoch = Math.floor((Date.now() - lookbackMin * 60_000) / 1000);

  const { posts, raw, error: fetchErr } = await fetchArcticShift(source, sinceEpoch);

  let postsScanned = posts.length;
  let postsInserted = 0;
  let duplicates = 0;
  let opportunitiesCreated = 0;
  const insertedPostIds: string[] = [];
  const insertedOppIds: string[] = [];
  let scanError: string | null = fetchErr ?? null;

  for (const p of posts) {
    if (!p.reddit_post_id && !p.permalink) continue;

    const matched = matchKeywords(p.title, p.body);
    if (matched.length === 0) continue;

    // Dedup by reddit_post_id first, then permalink
    const dedupOr = [
      p.reddit_post_id ? `reddit_post_id.eq.${p.reddit_post_id}` : null,
      p.permalink ? `permalink.eq.${p.permalink}` : null,
    ].filter(Boolean).join(",");
    const { data: existing } = await supabase
      .from("reddit_posts").select("id").or(dedupOr).limit(1).maybeSingle();
    if (existing) { duplicates++; continue; }

    const { data: inserted, error: insErr } = await supabase
      .from("reddit_posts")
      .insert({
        reddit_post_id: p.reddit_post_id,
        subreddit: p.subreddit ?? source.subreddit_name,
        title: p.title,
        body: p.body,
        permalink: p.permalink,
        url: p.url,
        author_hash: await hashAuthor(p.author),
        created_utc: p.created_utc,
        score: p.score ?? 0,
        comment_count: p.num_comments ?? 0,
        matched_keywords: matched,
        matched_campus_id: source.campus_id,
        matched_course_id: source.course_id,
        source_type: "live_listener",
        source_id: source.id,
        import_source: "arctic_shift_live",
        raw_json: p.raw,
      })
      .select("id").single();
    if (insErr || !inserted) continue;

    postsInserted++;
    insertedPostIds.push(inserted.id);

    const { data: opp } = await supabase.from("reddit_opportunities").insert({
      reddit_post_id: inserted.id,
      campus_id: source.campus_id,
      course_id: source.course_id,
      opportunity_type: "needs_triage",
      status: "new",
    }).select("id").single();
    if (opp) {
      opportunitiesCreated++;
      insertedOppIds.push(opp.id);
    }
  }

  // Optional: AI triage on inserted posts (best-effort)
  let triagedCount = 0;
  if (insertedPostIds.length > 0) {
    try {
      const supaUrl = Deno.env.get("SUPABASE_URL")!;
      const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
      const triageRes = await fetch(`${supaUrl}/functions/v1/reddit-ai-triage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${anon}`,
          "apikey": anon,
        },
        body: JSON.stringify({ reddit_post_ids: insertedPostIds.slice(0, 25) }),
      });
      if (triageRes.ok) {
        const j = await triageRes.json().catch(() => null);
        triagedCount = j?.triaged ?? insertedPostIds.length;
      }
    } catch (e) {
      console.warn("triage call failed", (e as Error).message);
    }
  }

  // High-score notifications (post-triage)
  if (insertedOppIds.length > 0) {
    const { data: hot } = await supabase
      .from("reddit_opportunities")
      .select("id, opportunity_score, opportunity_type, recommended_action, ai_summary, reddit_post:reddit_posts(title, permalink, subreddit)")
      .in("id", insertedOppIds)
      .gte("opportunity_score", 70);

    for (const o of hot ?? []) {
      const post: any = (o as any).reddit_post;
      await supabase.from("dashboard_notifications").insert({
        kind: "reddit_high_score",
        severity: (o as any).opportunity_score >= 85 ? "warning" : "info",
        title: `Hot Reddit signal • r/${post?.subreddit ?? "?"} • score ${(o as any).opportunity_score}`,
        body: post?.title ?? (o as any).ai_summary ?? "",
        link_url: post?.permalink ?? null,
        source_table: "reddit_opportunities",
        source_id: (o as any).id,
        metadata: {
          opportunity_type: (o as any).opportunity_type,
          recommended_action: (o as any).recommended_action,
          source_id: source.id,
        },
      }).select("id").maybeSingle().then(() => {}, () => {});
    }
  }

  const finishedAt = new Date().toISOString();

  await supabase.from("reddit_scan_logs").insert({
    source_id: source.id,
    started_at: startedAt,
    finished_at: finishedAt,
    duration_ms: Date.parse(finishedAt) - Date.parse(startedAt),
    posts_scanned: postsScanned,
    posts_inserted: postsInserted,
    duplicates_skipped: duplicates,
    opportunities_created: opportunitiesCreated,
    triaged_count: triagedCount,
    error: scanError,
    details: { raw, lookback_minutes: lookbackMin },
  });

  await supabase.from("reddit_sources").update({
    last_scanned_at: finishedAt,
    last_scan_stats: {
      scanned: postsScanned,
      inserted: postsInserted,
      duplicates,
      opportunities: opportunitiesCreated,
      triaged: triagedCount,
    },
    last_scan_error: scanError,
  }).eq("id", source.id);

  return {
    source_id: source.id,
    scanned: postsScanned,
    inserted: postsInserted,
    duplicates,
    opportunities: opportunitiesCreated,
    triaged: triagedCount,
    error: scanError,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json().catch(() => ({}));
    const sourceIds: string[] = Array.isArray(body?.source_ids) ? body.source_ids : [];
    const limit: number = Number.isFinite(body?.limit) ? Math.min(Number(body.limit), 25) : 10;
    const force: boolean = body?.force === true;

    let sources: RedditSource[] = [];

    if (sourceIds.length > 0) {
      const { data, error } = await supabase
        .from("reddit_sources")
        .select("id, source_type, subreddit_name, search_query, campus_id, course_id, scan_frequency_minutes, last_scanned_at")
        .in("id", sourceIds);
      if (error) throw error;
      sources = (data ?? []) as RedditSource[];
    } else {
      const { data, error } = await supabase
        .from("reddit_sources")
        .select("id, source_type, subreddit_name, search_query, campus_id, course_id, scan_frequency_minutes, last_scanned_at")
        .eq("is_active", true)
        .order("last_scanned_at", { ascending: true, nullsFirst: true })
        .limit(limit);
      if (error) throw error;
      const now = Date.now();
      sources = (data ?? []).filter((s: any) => {
        if (!s.last_scanned_at) return true;
        const due = Date.parse(s.last_scanned_at) + (s.scan_frequency_minutes ?? 60) * 60_000;
        return due <= now;
      }) as RedditSource[];
    }

    if (sources.length === 0) {
      return new Response(JSON.stringify({ processed: 0, results: [], note: "no due sources" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results: any[] = [];
    for (const src of sources) {
      // Honor frequency unless force or specific source_ids passed
      if (!force && sourceIds.length === 0 && src.last_scanned_at) {
        const due = Date.parse(src.last_scanned_at) + src.scan_frequency_minutes * 60_000;
        if (due > Date.now()) {
          results.push({ source_id: src.id, skipped: "not_due" });
          continue;
        }
      }
      try {
        results.push(await processSource(supabase, src));
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        console.error("scan failed", src.id, msg);
        await supabase.from("reddit_sources").update({
          last_scan_error: msg, last_scanned_at: new Date().toISOString(),
        }).eq("id", src.id);
        results.push({ source_id: src.id, error: msg });
      }
    }

    return new Response(JSON.stringify({ processed: results.length, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("reddit-live-scan error", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
