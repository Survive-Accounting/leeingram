// Historical Reddit Search Runner
//
// Processes queued reddit_search_jobs by dispatching to a provider adapter.
// Providers:
//   - arctic_shift: live Arctic Shift public API (no auth required)
//       - posts:    https://arctic-shift.photon-reddit.com/api/posts/search
//       - comments: https://arctic-shift.photon-reddit.com/api/comments/search
//   - apify: optional, requires APIFY_API_TOKEN + apify_actor_id metadata
//   - manual_csv: marks the job as awaiting CSV upload (no automated run)
//
// Imports normalized rows into reddit_posts (deduped by reddit_post_id /
// permalink / title+created+subreddit fingerprint) and creates a paired
// reddit_opportunities row per imported post.
//
// Usage (POST JSON body):
//   { "jobIds": ["..."] }              -> run those jobs
//   { "limit": 5 }                     -> claim up to N queued jobs
//   { "action": "pause", "jobIds": [...] }
//   { "action": "retry", "jobIds": [...] }
//   { "triggerTriage": true }          -> invoke reddit-ai-triage after import

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type Job = {
  id: string;
  provider: string;
  search_query: string;
  search_target: string | null;
  subreddit: string | null;
  campus_id: string | null;
  course_id: string | null;
  date_start: string | null;
  date_end: string | null;
  max_results: number | null;
  status: string;
  attempts: number | null;
  apify_actor_id: string | null;
  log: any[] | null;
};

type NormalizedPost = {
  reddit_post_id: string | null;
  subreddit: string | null;
  title: string | null;
  body: string | null;
  permalink: string | null;
  url: string | null;
  author_hash: string | null;
  created_utc: string | null;
  score: number | null;
  comment_count: number | null;
  matched_keywords: string[];
  raw: any;
};

const ARCTIC_SHIFT_POSTS_URL =
  "https://arctic-shift.photon-reddit.com/api/posts/search";
const ARCTIC_SHIFT_COMMENTS_URL =
  "https://arctic-shift.photon-reddit.com/api/comments/search";

const DEFAULT_KEYWORDS = [
  "accounting", "financial accounting", "managerial accounting",
  "intermediate accounting", "journal entry", "journal entries",
  "homework", "exam", "study guide",
  "kieso", "wild", "weygandt", "acc", "acct", "accy",
];

async function sha256Hex(input: string): Promise<string> {
  const buf = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashAuthor(author: string | null | undefined): Promise<string | null> {
  if (!author || author === "[deleted]") return null;
  const h = await sha256Hex(`reddit:${author.toLowerCase()}`);
  return h.slice(0, 16);
}

function isoToEpoch(d: string | null): number | undefined {
  if (!d) return undefined;
  const t = Date.parse(d);
  return Number.isFinite(t) ? Math.floor(t / 1000) : undefined;
}

function matchKeywords(...texts: (string | null | undefined)[]): string[] {
  const blob = texts.filter(Boolean).join(" \n ").toLowerCase();
  if (!blob) return [];
  const hits: string[] = [];
  for (const kw of DEFAULT_KEYWORDS) {
    if (blob.includes(kw.toLowerCase())) hits.push(kw);
  }
  return hits;
}

// ---------- Provider: Arctic Shift ----------
async function fetchArcticShift(
  endpoint: string,
  params: URLSearchParams,
): Promise<{ ok: boolean; status: number; data: any[]; rawSnippet: any; error?: string }> {
  const url = `${endpoint}?${params.toString()}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45_000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "survive-accounting-research/1.0" },
      signal: ctrl.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      return { ok: false, status: res.status, data: [], rawSnippet: { body: text.slice(0, 1000) }, error: `Arctic Shift HTTP ${res.status}` };
    }
    let json: any;
    try { json = JSON.parse(text); } catch {
      return { ok: false, status: res.status, data: [], rawSnippet: { body: text.slice(0, 1000) }, error: "Arctic Shift returned non-JSON" };
    }
    const data: any[] = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
    return { ok: true, status: res.status, data, rawSnippet: { count: data.length } };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, status: 0, data: [], rawSnippet: null, error: `Arctic Shift fetch error: ${message}` };
  } finally {
    clearTimeout(timer);
  }
}

async function runArcticShift(job: Job): Promise<{
  raw: any;
  posts: NormalizedPost[];
  error?: string;
}> {
  const target = (job.search_target || "posts").toLowerCase();
  const after = isoToEpoch(job.date_start);
  const before = isoToEpoch(job.date_end);
  const limit = String(Math.min(job.max_results ?? 100, 100));
  const sub = job.subreddit ? job.subreddit.replace(/^r\//, "") : null;

  const buildParams = (queryKey: "query" | "body") => {
    const p = new URLSearchParams();
    p.set("limit", limit);
    if (job.search_query) p.set(queryKey, job.search_query);
    if (sub) p.set("subreddit", sub);
    if (after !== undefined) p.set("after", String(after));
    if (before !== undefined) p.set("before", String(before));
    p.set("sort", "desc");
    return p;
  };

  const results: NormalizedPost[] = [];
  const errors: string[] = [];
  const meta: any = { target };

  if (target === "posts" || target === "both") {
    const r = await fetchArcticShift(ARCTIC_SHIFT_POSTS_URL, buildParams("query"));
    meta.posts = r.rawSnippet;
    if (!r.ok && r.error) errors.push(r.error);
    for (const x of r.data) {
      const author = x.author ?? x.author_fullname ?? null;
      const title = x.title ?? null;
      const body = x.selftext ?? x.body ?? null;
      results.push({
        reddit_post_id: x.id ? String(x.id) : null,
        subreddit: x.subreddit ?? null,
        title,
        body,
        permalink: x.permalink ? `https://www.reddit.com${x.permalink}` : null,
        url: x.url ?? null,
        author_hash: await hashAuthor(author),
        created_utc: x.created_utc
          ? new Date(Number(x.created_utc) * 1000).toISOString()
          : null,
        score: typeof x.score === "number" ? x.score : null,
        comment_count: typeof x.num_comments === "number" ? x.num_comments : null,
        matched_keywords: matchKeywords(title, body, job.search_query),
        raw: { ...x, _kind: "post" },
      });
    }
  }

  if (target === "comments" || target === "both") {
    const r = await fetchArcticShift(ARCTIC_SHIFT_COMMENTS_URL, buildParams("body"));
    meta.comments = r.rawSnippet;
    if (!r.ok && r.error) errors.push(r.error);
    for (const x of r.data) {
      const author = x.author ?? null;
      const body = x.body ?? null;
      // Comments don't have titles; synthesize a short label.
      const title = body ? `Comment in r/${x.subreddit ?? "?"}` : null;
      results.push({
        reddit_post_id: x.id ? `t1_${String(x.id)}` : null,
        subreddit: x.subreddit ?? null,
        title,
        body,
        permalink: x.permalink ? `https://www.reddit.com${x.permalink}` : null,
        url: null,
        author_hash: await hashAuthor(author),
        created_utc: x.created_utc
          ? new Date(Number(x.created_utc) * 1000).toISOString()
          : null,
        score: typeof x.score === "number" ? x.score : null,
        comment_count: null,
        matched_keywords: matchKeywords(body, job.search_query),
        raw: { ...x, _kind: "comment" },
      });
    }
  }

  if (results.length === 0 && errors.length > 0) {
    return { raw: meta, posts: [], error: errors.join("; ") };
  }
  return { raw: meta, posts: results };
}

// ---------- Provider: Apify (placeholder) ----------
async function runApify(job: Job): Promise<{
  raw: any;
  posts: NormalizedPost[];
  error?: string;
}> {
  const token = Deno.env.get("APIFY_API_TOKEN");
  if (!token) {
    return {
      raw: null,
      posts: [],
      error: "Apify provider not configured. Add APIFY_API_TOKEN secret to enable.",
    };
  }
  if (!job.apify_actor_id) {
    return {
      raw: null,
      posts: [],
      error: "Job missing apify_actor_id. Set it on the job before running.",
    };
  }
  const url = `https://api.apify.com/v2/acts/${encodeURIComponent(job.apify_actor_id)}/run-sync-get-dataset-items?token=${token}`;
  const body = {
    searches: [job.search_query],
    subreddits: job.subreddit ? [job.subreddit.replace(/^r\//, "")] : undefined,
    startDate: job.date_start ?? undefined,
    endDate: job.date_end ?? undefined,
    maxItems: job.max_results ?? 100,
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    return { raw: { status: res.status, body: text.slice(0, 2000) }, posts: [], error: `Apify ${res.status}` };
  }
  let arr: any[] = [];
  try { arr = JSON.parse(text); } catch { /* ignore */ }
  const posts: NormalizedPost[] = [];
  for (const r of (Array.isArray(arr) ? arr : [])) {
    const author = r.author ?? r.username ?? null;
    const title = r.title ?? null;
    const body = r.text ?? r.body ?? r.selftext ?? null;
    posts.push({
      reddit_post_id: r.id ?? r.postId ?? null,
      subreddit: r.subreddit ?? r.community ?? null,
      title,
      body,
      permalink: r.permalink ?? r.url ?? null,
      url: r.url ?? null,
      author_hash: await hashAuthor(author),
      created_utc: r.createdAt ?? r.created_utc ?? null,
      score: r.score ?? r.upVotes ?? null,
      comment_count: r.numberOfComments ?? r.commentCount ?? null,
      matched_keywords: matchKeywords(title, body, job.search_query),
      raw: r,
    });
  }
  return { raw: { count: posts.length }, posts };
}

// ---------- Persistence ----------
async function importPosts(
  supabase: any,
  job: Job,
  posts: NormalizedPost[],
): Promise<{ imported: number; duplicates: number; failed: number; opportunityIds: string[] }> {
  let imported = 0;
  let duplicates = 0;
  let failed = 0;
  const opportunityIds: string[] = [];

  for (const p of posts) {
    if (!p.reddit_post_id && !p.permalink && !(p.title && p.created_utc && p.subreddit)) {
      failed++;
      continue;
    }

    // Dedupe lookup
    let existingId: string | null = null;
    if (p.reddit_post_id) {
      const { data } = await supabase
        .from("reddit_posts")
        .select("id")
        .eq("reddit_post_id", p.reddit_post_id)
        .maybeSingle();
      if (data) existingId = data.id;
    }
    if (!existingId && p.permalink) {
      const { data } = await supabase
        .from("reddit_posts")
        .select("id")
        .eq("permalink", p.permalink)
        .maybeSingle();
      if (data) existingId = data.id;
    }
    if (!existingId && p.title && p.created_utc && p.subreddit) {
      const { data } = await supabase
        .from("reddit_posts")
        .select("id")
        .eq("title", p.title)
        .eq("subreddit", p.subreddit)
        .eq("created_utc", p.created_utc)
        .maybeSingle();
      if (data) existingId = data.id;
    }

    if (existingId) {
      duplicates++;
      continue;
    }

    const { data: inserted, error: insErr } = await supabase
      .from("reddit_posts")
      .insert({
        reddit_post_id: p.reddit_post_id,
        subreddit: p.subreddit ?? "unknown",
        title: p.title,
        body: p.body,
        permalink: p.permalink,
        url: p.url,
        author_hash: p.author_hash,
        created_utc: p.created_utc,
        score: p.score ?? 0,
        comment_count: p.comment_count ?? 0,
        matched_keywords: p.matched_keywords ?? [],
        matched_campus_id: job.campus_id,
        matched_course_id: job.course_id,
        source_type: "arctic_shift",
        source_id: null,
        import_source: job.provider,
        raw_json: p.raw,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      failed++;
      continue;
    }

    const { data: opp } = await supabase
      .from("reddit_opportunities")
      .insert({
        reddit_post_id: inserted.id,
        campus_id: job.campus_id,
        course_id: job.course_id,
        opportunity_type: "campus_signal",
        opportunity_score: 0,
        status: "new",
        recommended_action: null,
      })
      .select("id")
      .single();

    if (opp?.id) opportunityIds.push(opp.id);
    imported++;
  }

  return { imported, duplicates, failed, opportunityIds };
}

// ---------- Job processing ----------
async function runJob(supabase: any, job: Job, triggerTriage: boolean): Promise<{ imported: number; opportunityIds: string[] } | null> {
  const startedAt = new Date().toISOString();
  const { error: lockErr } = await supabase
    .from("reddit_search_jobs")
    .update({
      status: "running",
      locked_at: startedAt,
      attempts: (job.attempts ?? 0) + 1,
      last_run_at: startedAt,
      error_message: null,
    })
    .eq("id", job.id)
    .in("status", ["queued", "failed", "planned"]);

  if (lockErr) {
    console.error("lock error", job.id, lockErr);
    return null;
  }

  try {
    let result: { raw: any; posts: NormalizedPost[]; error?: string };
    switch (job.provider) {
      case "arctic_shift":
        result = await runArcticShift(job);
        break;
      case "apify":
        result = await runApify(job);
        break;
      case "manual_csv":
        result = {
          raw: null,
          posts: [],
          error: "manual_csv jobs are processed via CSV upload, not the runner.",
        };
        break;
      default:
        result = {
          raw: null,
          posts: [],
          error: `Provider "${job.provider}" adapter not implemented yet. Use Import CSV or implement provider adapter.`,
        };
    }

    if (result.error && result.posts.length === 0) {
      const newLog = [
        ...(job.log ?? []),
        { ts: new Date().toISOString(), level: "error", message: result.error, raw: result.raw },
      ];
      await supabase
        .from("reddit_search_jobs")
        .update({
          status: job.provider === "manual_csv" ? "manual_required" : "failed",
          error_message: result.error,
          locked_at: null,
          completed_at: new Date().toISOString(),
          log: newLog,
          metadata: { last_raw: result.raw },
        })
        .eq("id", job.id);
      return null;
    }

    const { imported, duplicates, failed, opportunityIds } = await importPosts(supabase, job, result.posts);

    const newLog = [
      ...(job.log ?? []),
      {
        ts: new Date().toISOString(),
        level: "info",
        message: `Imported ${imported}, dupes ${duplicates}, failed ${failed} (returned ${result.posts.length})`,
      },
    ];

    await supabase
      .from("reddit_search_jobs")
      .update({
        status: "completed",
        results_count: result.posts.length,
        imported_count: imported,
        duplicate_count: duplicates,
        completed_at: new Date().toISOString(),
        locked_at: null,
        error_message: failed > 0 ? `${failed} rows failed to import` : null,
        log: newLog,
        metadata: { last_raw: result.raw, failed_rows: failed },
      })
      .eq("id", job.id);

    return { imported, opportunityIds };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const newLog = [
      ...(job.log ?? []),
      { ts: new Date().toISOString(), level: "error", message },
    ];
    await supabase
      .from("reddit_search_jobs")
      .update({
        status: "failed",
        error_message: message,
        locked_at: null,
        completed_at: new Date().toISOString(),
        log: newLog,
      })
      .eq("id", job.id);
    return null;
  }
}

async function fireTriage(
  supabaseUrl: string,
  serviceKey: string,
  opportunityIds: string[],
): Promise<{ ok: boolean; error?: string }> {
  if (opportunityIds.length === 0) return { ok: true };
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/reddit-ai-triage`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ opportunityIds }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `triage HTTP ${res.status}: ${text.slice(0, 200)}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

// ---------- HTTP handler ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

    const body = await req.json().catch(() => ({}));
    const action: string = body?.action ?? "run";
    const jobIds: string[] = Array.isArray(body?.jobIds) ? body.jobIds : [];
    const limit: number = Number.isFinite(body?.limit) ? Math.min(body.limit, 25) : 5;
    const triggerTriage: boolean = !!body?.triggerTriage;

    if (action === "pause") {
      if (jobIds.length === 0) {
        return new Response(JSON.stringify({ error: "jobIds required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      await supabase
        .from("reddit_search_jobs")
        .update({ status: "paused", locked_at: null })
        .in("id", jobIds);
      return new Response(JSON.stringify({ paused: jobIds.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "retry") {
      if (jobIds.length === 0) {
        // Bulk: retry all failed
        await supabase
          .from("reddit_search_jobs")
          .update({ status: "queued", locked_at: null, error_message: null })
          .eq("status", "failed");
        return new Response(JSON.stringify({ requeued: "all_failed" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      await supabase
        .from("reddit_search_jobs")
        .update({ status: "queued", locked_at: null, error_message: null })
        .in("id", jobIds);
      return new Response(JSON.stringify({ requeued: jobIds.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // action === "run"
    let q = supabase
      .from("reddit_search_jobs")
      .select("id, provider, search_query, search_target, subreddit, campus_id, course_id, date_start, date_end, max_results, status, attempts, apify_actor_id, log");

    if (jobIds.length > 0) {
      q = q.in("id", jobIds);
    } else {
      q = q.eq("status", "queued").order("created_at", { ascending: true }).limit(limit);
    }

    const { data: jobs, error } = await q;
    if (error) throw error;

    const results: any[] = [];
    const allOpportunityIds: string[] = [];
    let totalImported = 0;

    for (const job of (jobs ?? []) as Job[]) {
      if (job.status === "running") {
        results.push({ id: job.id, skipped: "already_running" });
        continue;
      }
      const r = await runJob(supabase, job, triggerTriage);
      if (r) {
        totalImported += r.imported;
        allOpportunityIds.push(...r.opportunityIds);
      }
      results.push({ id: job.id, processed: true, imported: r?.imported ?? 0 });
    }

    let triageResult: any = null;
    if (triggerTriage && allOpportunityIds.length > 0) {
      triageResult = await fireTriage(SUPABASE_URL, SERVICE_KEY, allOpportunityIds);
    }

    return new Response(JSON.stringify({
      processed: results.length,
      imported: totalImported,
      opportunities_created: allOpportunityIds.length,
      triage: triageResult,
      results,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("reddit-search-runner error", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
