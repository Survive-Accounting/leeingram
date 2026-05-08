// Historical Reddit Search Runner
//
// Processes queued reddit_search_jobs by dispatching to a provider adapter.
// Providers:
//   - arctic_shift: live Arctic Shift public API (no auth required)
//   - apify: placeholder (requires APIFY_API_TOKEN + apify_actor_id metadata)
//   - manual_csv: marks the job as awaiting CSV upload (no automated run)
//
// Imports normalized rows into reddit_posts (deduped by reddit_post_id /
// permalink) and creates a paired reddit_opportunities row per imported post.
//
// Usage (POST JSON body):
//   { "jobIds": ["..."] }     -> run those jobs
//   { "limit": 5 }            -> claim up to N queued jobs
//   { "action": "pause", "jobIds": [...] }
//   { "action": "retry", "jobIds": [...] }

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
  raw: any;
};

const ARCTIC_SHIFT_BASE =
  "https://arctic-shift.photon-reddit.com/api/posts/search";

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

// ---------- Provider: Arctic Shift ----------
async function runArcticShift(job: Job): Promise<{
  raw: any;
  posts: NormalizedPost[];
  error?: string;
}> {
  const params = new URLSearchParams();
  params.set("limit", String(Math.min(job.max_results ?? 100, 100)));
  if (job.search_query) params.set("selftext", job.search_query);
  // Arctic Shift accepts `subreddit` for filtering
  if (job.subreddit) params.set("subreddit", job.subreddit.replace(/^r\//, ""));
  const after = isoToEpoch(job.date_start);
  const before = isoToEpoch(job.date_end);
  if (after !== undefined) params.set("after", String(after));
  if (before !== undefined) params.set("before", String(before));
  params.set("sort", "desc");

  const url = `${ARCTIC_SHIFT_BASE}?${params.toString()}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "survive-accounting-research/1.0" },
  });
  const text = await res.text();
  if (!res.ok) {
    return { raw: { status: res.status, body: text.slice(0, 2000) }, posts: [], error: `Arctic Shift ${res.status}` };
  }
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    return { raw: { body: text.slice(0, 2000) }, posts: [], error: "Arctic Shift returned non-JSON" };
  }
  const data: any[] = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  const posts: NormalizedPost[] = [];
  for (const r of data) {
    const author = r.author ?? r.author_fullname ?? null;
    posts.push({
      reddit_post_id: r.id ? String(r.id) : null,
      subreddit: r.subreddit ?? null,
      title: r.title ?? null,
      body: r.selftext ?? r.body ?? null,
      permalink: r.permalink ? `https://www.reddit.com${r.permalink}` : null,
      url: r.url ?? null,
      author_hash: await hashAuthor(author),
      created_utc: r.created_utc
        ? new Date(Number(r.created_utc) * 1000).toISOString()
        : null,
      score: typeof r.score === "number" ? r.score : null,
      comment_count: typeof r.num_comments === "number" ? r.num_comments : null,
      raw: r,
    });
  }
  return { raw: { count: posts.length }, posts };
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
  // Sync run-sync endpoint returns dataset items directly.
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
    posts.push({
      reddit_post_id: r.id ?? r.postId ?? null,
      subreddit: r.subreddit ?? r.community ?? null,
      title: r.title ?? null,
      body: r.text ?? r.body ?? r.selftext ?? null,
      permalink: r.permalink ?? r.url ?? null,
      url: r.url ?? null,
      author_hash: await hashAuthor(author),
      created_utc: r.createdAt ?? r.created_utc ?? null,
      score: r.score ?? r.upVotes ?? null,
      comment_count: r.numberOfComments ?? r.commentCount ?? null,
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
): Promise<{ imported: number; duplicates: number; failed: number }> {
  let imported = 0;
  let duplicates = 0;
  let failed = 0;

  for (const p of posts) {
    if (!p.reddit_post_id && !p.permalink) {
      failed++;
      continue;
    }

    // Dedup check
    const { data: existing } = await supabase
      .from("reddit_posts")
      .select("id")
      .or(
        [
          p.reddit_post_id ? `reddit_post_id.eq.${p.reddit_post_id}` : null,
          p.permalink ? `permalink.eq.${p.permalink.replace(/,/g, "")}` : null,
        ].filter(Boolean).join(","),
      )
      .limit(1)
      .maybeSingle();

    if (existing) {
      duplicates++;
      continue;
    }

    const { data: inserted, error: insErr } = await supabase
      .from("reddit_posts")
      .insert({
        reddit_post_id: p.reddit_post_id,
        subreddit: p.subreddit,
        title: p.title,
        body: p.body,
        permalink: p.permalink,
        url: p.url,
        author_hash: p.author_hash,
        created_utc: p.created_utc,
        score: p.score,
        comment_count: p.comment_count,
        matched_campus_id: job.campus_id,
        matched_course_id: job.course_id,
        source_type: "search_job",
        source_id: job.id,
        import_source: job.provider,
        raw_json: p.raw,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      failed++;
      continue;
    }

    // Create paired opportunity (lightweight, status=new for triage queue)
    await supabase.from("reddit_opportunities").insert({
      reddit_post_id: inserted.id,
      campus_id: job.campus_id,
      course_id: job.course_id,
      opportunity_type: "needs_triage",
      status: "new",
    });

    imported++;
  }

  return { imported, duplicates, failed };
}

// ---------- Job processing ----------
async function runJob(supabase: any, job: Job): Promise<void> {
  const startedAt = new Date().toISOString();
  // Lock + mark running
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
    .in("status", ["queued", "failed", "pending"]);

  if (lockErr) {
    console.error("lock error", job.id, lockErr);
    return;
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
        result = { raw: null, posts: [], error: `Unsupported provider: ${job.provider}` };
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
          log: newLog,
          metadata: { last_raw: result.raw },
        })
        .eq("id", job.id);
      return;
    }

    const { imported, duplicates, failed } = await importPosts(supabase, job, result.posts);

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
        log: newLog,
      })
      .eq("id", job.id);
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
        return new Response(JSON.stringify({ error: "jobIds required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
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
      .select("id, provider, search_query, subreddit, campus_id, course_id, date_start, date_end, max_results, status, attempts, apify_actor_id, log");

    if (jobIds.length > 0) {
      q = q.in("id", jobIds);
    } else {
      q = q.eq("status", "queued").order("created_at", { ascending: true }).limit(limit);
    }

    const { data: jobs, error } = await q;
    if (error) throw error;

    const results: any[] = [];
    for (const job of (jobs ?? []) as Job[]) {
      // Skip if currently locked (defensive)
      if (job.status === "running") {
        results.push({ id: job.id, skipped: "already_running" });
        continue;
      }
      await runJob(supabase, job);
      results.push({ id: job.id, processed: true });
    }

    return new Response(JSON.stringify({ processed: results.length, results }), {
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
