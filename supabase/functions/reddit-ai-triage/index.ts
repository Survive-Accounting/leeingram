// Reddit AI Triage — classify imported reddit_posts into opportunities
// Uses Lovable AI Gateway (gemini-3-flash-preview) with tool calling for structured output.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const OPP_TYPES = [
  "ceq_candidate",
  "short_video_candidate",
  "free_explainer_candidate",
  "reddit_reply_candidate",
  "campus_signal",
  "course_code_signal",
  "textbook_signal",
  "ignore",
] as const;

const RESOURCE_TYPES = ["CEQ", "short_video", "explainer", "worksheet", "ignore"] as const;

const SYSTEM_PROMPT = `You are an internal research analyst for Survive Accounting, an exam prep platform for Intro Accounting (ACCY 201/202) and Intermediate Accounting (ACCY 303/304) students.

You classify Reddit posts into useful content + outreach opportunities. NEVER recommend spammy replies. NEVER help with academic dishonesty (e.g. "do my exam tomorrow", live test help, graded homework copies). Old posts (>120 days) should usually become content ideas, not reply targets.

For each post, return STRUCTURED JSON via the classify_reddit_post tool. Be conservative with should_reply=true — only set it true when the post is recent, the subreddit allows helpful replies, and you can offer real value without self-promotion.

Opportunity types:
- ceq_candidate: common exam question worth turning into a CEQ asset
- short_video_candidate: clear pain point that fits a short tutorial video
- free_explainer_candidate: deep concept confusion that fits a free explainer
- reddit_reply_candidate: recent post where a helpful, non-promotional reply makes sense
- campus_signal: surfaces campus interest (BAP, accounting club, professor mentions, course code chatter)
- course_code_signal: explicit course code mention (e.g. ACCY 201, ACG 2021)
- textbook_signal: textbook mention (Wild/Shaw, Kieso, Spiceland, Weygandt, etc.)
- ignore: not relevant or low value

Scoring (sum, then clamp to 0-100):
+5 direct accounting help question
+5 textbook / problem / chapter match
+4 campus match
+3 course code match
+3 high comment activity (>20 comments)
+2 recent post (<30 days)
+2 matches Survive Accounting CEQ topic (revenue recognition, leases, bonds, EPS, cash flow, deferred tax, inventory, AR, depreciation, JEs)
-5 too old to reply usefully (>120 days)
-5 likely academic dishonesty
-10 subreddit likely discourages self-promotion (e.g. r/Accounting general, r/AskReddit)`;

const tool = {
  type: "function",
  function: {
    name: "classify_reddit_post",
    description: "Classify a Reddit post into a Survive Accounting opportunity.",
    parameters: {
      type: "object",
      properties: {
        opportunity_type: { type: "string", enum: [...OPP_TYPES] },
        opportunity_score: { type: "integer", minimum: -50, maximum: 100 },
        matched_course: { type: "string", description: "e.g. ACCY 201, ACCY 303, or empty" },
        matched_chapter_or_topic: { type: "string" },
        student_pain_point: { type: "string" },
        content_angle: { type: "string" },
        recommended_action: { type: "string" },
        should_reply: { type: "boolean" },
        reply_risk: { type: "string", enum: ["low", "medium", "high"] },
        why_it_matters: { type: "string" },
        possible_asset_title: { type: "string" },
        suggested_free_resource_type: { type: "string", enum: [...RESOURCE_TYPES] },
        ai_response_draft: {
          type: "string",
          description: "ONLY if should_reply is true. Helpful, non-promotional draft reply, max 120 words. Empty string otherwise.",
        },
      },
      required: [
        "opportunity_type", "opportunity_score", "matched_course", "matched_chapter_or_topic",
        "student_pain_point", "content_angle", "recommended_action", "should_reply",
        "reply_risk", "why_it_matters", "possible_asset_title", "suggested_free_resource_type",
        "ai_response_draft",
      ],
      additionalProperties: false,
    },
  },
};

function ageDays(iso: string | null): number | null {
  if (!iso) return null;
  const d = new Date(iso).getTime();
  if (isNaN(d)) return null;
  return Math.floor((Date.now() - d) / 86400000);
}

async function classifyOne(post: any, campusName: string | null, courseName: string | null) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

  const matched = (post.matched_keywords || []) as any[];
  const courseCode = matched.find((m) => m.type === "course_code")?.value;
  const textbook = matched.find((m) => m.type === "textbook")?.value;
  const searchQuery = matched.find((m) => m.type === "search_query")?.value;

  const userContent = JSON.stringify({
    title: post.title,
    body: (post.body || "").slice(0, 4000),
    subreddit: post.subreddit,
    score: post.score,
    comment_count: post.comment_count,
    age_days: ageDays(post.created_utc),
    permalink: post.permalink,
    matched_campus_name: campusName,
    matched_course_name: courseName,
    matched_course_code: courseCode || null,
    matched_textbook: textbook || null,
    matched_topic: post.matched_topic || null,
    search_query: searchQuery || null,
  });

  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
      tools: [tool],
      tool_choice: { type: "function", function: { name: "classify_reddit_post" } },
    }),
  });

  if (!resp.ok) {
    const text = await resp.text();
    if (resp.status === 429) throw new Error("RATE_LIMIT");
    if (resp.status === 402) throw new Error("PAYMENT_REQUIRED");
    throw new Error(`AI error ${resp.status}: ${text.slice(0, 200)}`);
  }

  const data = await resp.json();
  const call = data.choices?.[0]?.message?.tool_calls?.[0];
  if (!call?.function?.arguments) throw new Error("No tool call returned");
  return JSON.parse(call.function.arguments);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const {
      reddit_post_ids,
      search_job_ids,
      limit,
      mode,
    } = body as {
      reddit_post_ids?: string[];
      search_job_ids?: string[];
      limit?: number;
      mode?: "selected" | "unreviewed" | "by_job";
    };

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sbHeaders = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` };

    const cap = Math.max(1, Math.min(limit || 25, 100));

    // Resolve target post IDs
    let targetIds: string[] = [];

    if (reddit_post_ids?.length) {
      targetIds = reddit_post_ids.slice(0, cap);
    } else if (search_job_ids?.length) {
      // Posts created by these search jobs (source_type='search_job', source_id in jobs)
      const idList = search_job_ids.map((i) => `"${i}"`).join(",");
      const rows = await fetch(
        `${SUPABASE_URL}/rest/v1/reddit_posts?select=id&source_type=eq.search_job&source_id=in.(${idList})&limit=${cap}`,
        { headers: sbHeaders },
      ).then((r) => r.json());
      targetIds = rows.map((r: any) => r.id);
    } else {
      // unreviewed: opportunities with no AI summary yet
      const untriaged = await fetch(
        `${SUPABASE_URL}/rest/v1/reddit_opportunities?select=reddit_post_id&ai_summary=is.null&limit=${cap}`,
        { headers: sbHeaders },
      ).then((r) => r.json());
      targetIds = untriaged.map((u: any) => u.reddit_post_id);
    }

    if (!targetIds.length) {
      return new Response(JSON.stringify({ processed: 0, message: "Nothing to triage" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const postsUrl = `${SUPABASE_URL}/rest/v1/reddit_posts?select=*&id=in.(${targetIds.map((i) => `"${i}"`).join(",")})`;

    const posts = await fetch(postsUrl, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    }).then((r) => r.json());

    if (!Array.isArray(posts) || !posts.length) {
      return new Response(JSON.stringify({ processed: 0, message: "No posts found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Lookup campus + course names
    const campusIds = [...new Set(posts.map((p: any) => p.matched_campus_id).filter(Boolean))];
    const courseIds = [...new Set(posts.map((p: any) => p.matched_course_id).filter(Boolean))];
    const campusMap = new Map<string, string>();
    const courseMap = new Map<string, string>();
    if (campusIds.length) {
      const cs = await fetch(
        `${SUPABASE_URL}/rest/v1/campuses?select=id,canonical_name,institution_name&id=in.(${campusIds.map((i) => `"${i}"`).join(",")})`,
        { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
      ).then((r) => r.json());
      cs.forEach((c: any) => campusMap.set(c.id, c.canonical_name || c.institution_name));
    }
    if (courseIds.length) {
      const cs = await fetch(
        `${SUPABASE_URL}/rest/v1/courses?select=id,course_name&id=in.(${courseIds.map((i) => `"${i}"`).join(",")})`,
        { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
      ).then((r) => r.json());
      cs.forEach((c: any) => courseMap.set(c.id, c.course_name));
    }

    let processed = 0;
    const errors: { post_id: string; error: string }[] = [];

    for (const post of posts) {
      try {
        const result = await classifyOne(
          post,
          post.matched_campus_id ? campusMap.get(post.matched_campus_id) || null : null,
          post.matched_course_id ? courseMap.get(post.matched_course_id) || null : null,
        );

        const score = Math.max(0, Math.min(100, Number(result.opportunity_score) || 0));
        const oppType = OPP_TYPES.includes(result.opportunity_type) ? result.opportunity_type : "ignore";

        const ai_summary = [
          `**Pain point:** ${result.student_pain_point}`,
          `**Why it matters:** ${result.why_it_matters}`,
          `**Content angle:** ${result.content_angle}`,
          result.matched_course ? `**Course:** ${result.matched_course}` : null,
          result.matched_chapter_or_topic ? `**Topic:** ${result.matched_chapter_or_topic}` : null,
          result.possible_asset_title ? `**Asset idea:** ${result.possible_asset_title}` : null,
          `**Suggested format:** ${result.suggested_free_resource_type}`,
          `**Reply risk:** ${result.reply_risk}`,
        ].filter(Boolean).join("\n");

        const draft = result.should_reply && result.ai_response_draft ? result.ai_response_draft : null;

        // Update the most recent opportunity for this post
        const updateUrl = `${SUPABASE_URL}/rest/v1/reddit_opportunities?reddit_post_id=eq.${post.id}`;
        const upd = await fetch(updateUrl, {
          method: "PATCH",
          headers: {
            apikey: SERVICE_KEY,
            Authorization: `Bearer ${SERVICE_KEY}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({
            opportunity_type: oppType,
            opportunity_score: score,
            ai_summary,
            recommended_action: result.recommended_action || null,
            ai_response_draft: draft,
          }),
        });
        if (!upd.ok) {
          const t = await upd.text();
          errors.push({ post_id: post.id, error: `update failed: ${t.slice(0, 120)}` });
        } else {
          processed++;
        }
      } catch (e: any) {
        errors.push({ post_id: post.id, error: e.message || String(e) });
        if (e.message === "RATE_LIMIT" || e.message === "PAYMENT_REQUIRED") break;
      }
      // Small delay to avoid rate limiting
      await new Promise((r) => setTimeout(r, 300));
    }

    return new Response(
      JSON.stringify({ processed, total: posts.length, errors }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e: any) {
    console.error("triage error", e);
    return new Response(
      JSON.stringify({ error: e.message || "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
