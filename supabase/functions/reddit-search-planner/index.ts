// AI Reddit Historical Search Planner — generates planned search jobs for
// each selected campus. AI only writes search queries + reasons; never
// invents Reddit results.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are a research planner for Survive Accounting (Intro & Intermediate Accounting exam prep).
You generate Reddit historical SEARCH QUERIES — never invent results.

For each campus, produce search jobs across these categories:
- campus_pain: campus name + accounting pain phrases ("intermediate accounting", "accounting exam", "accounting homework", "financial accounting")
- course_code: explicit course codes (use provided local codes; common patterns: ACCY 201, ACCT 2301, ACC 202)
- textbook: textbook titles/authors (Kieso, Wild/Shaw, Weygandt, Spiceland, "Financial and Managerial Accounting Information for Decisions")
- topic: accounting topics ("effective interest method", "statement of cash flows" + "indirect method", "bank reconciliation", "journal entries", "CVP analysis", "deferred tax", "EPS", "leases", "revenue recognition")

Rules:
- Use double-quoted phrases inside queries for exact-match (e.g. "ACCY 201" "exam").
- Prefer 2 quoted phrases per query; never bare keyword soup.
- Do not repeat the same query twice for one campus.
- Skip topic queries for campuses with no adoption signal — keep topic queries lean and shared.
- Each job must include a one-line ai_reason explaining why it's worth running.
- Respect the per-campus query budget.

Return STRUCTURED JSON via the plan_searches tool.`;

const TOOL = {
  type: "function",
  function: {
    name: "plan_searches",
    description: "Return a list of Reddit search jobs to create.",
    parameters: {
      type: "object",
      properties: {
        jobs: {
          type: "array",
          items: {
            type: "object",
            properties: {
              campus_id: { type: ["string", "null"] },
              search_category: {
                type: "string",
                enum: ["campus_pain", "course_code", "textbook", "topic", "subreddit_scan"],
              },
              search_query: { type: "string" },
              subreddit: { type: ["string", "null"] },
              ai_reason: { type: "string" },
            },
            required: ["search_category", "search_query", "ai_reason"],
            additionalProperties: false,
          },
        },
      },
      required: ["jobs"],
      additionalProperties: false,
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const {
      campuses = [],
      textbook_tracks = [],
      adoption_tracks = [],
      max_per_campus = 12,
      subreddits = [],
      include_topic_queries = true,
    } = await req.json();

    if (!Array.isArray(campuses) || campuses.length === 0) {
      return new Response(JSON.stringify({ error: "campuses required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userMsg = `Generate up to ${max_per_campus} search jobs PER campus.
Allowed subreddits to optionally focus on: ${subreddits.length ? subreddits.join(", ") : "none specified — leave subreddit null"}.
Include topic queries: ${include_topic_queries ? "yes" : "no"}.
Adoption tracks of interest: ${adoption_tracks.join(", ") || "any"}.
Textbook tracks of interest: ${textbook_tracks.join(", ") || "any"}.

Campuses:
${JSON.stringify(campuses, null, 2)}`;

    const key = Deno.env.get("LOVABLE_API_KEY");
    if (!key) throw new Error("LOVABLE_API_KEY not configured");

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMsg },
        ],
        tools: [TOOL],
        tool_choice: { type: "function", function: { name: "plan_searches" } },
      }),
    });

    if (!resp.ok) {
      if (resp.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (resp.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await resp.text();
      throw new Error(`AI gateway error ${resp.status}: ${t}`);
    }

    const data = await resp.json();
    const call = data.choices?.[0]?.message?.tool_calls?.[0];
    let jobs: any[] = [];
    if (call?.function?.arguments) {
      try {
        jobs = JSON.parse(call.function.arguments).jobs || [];
      } catch {
        jobs = [];
      }
    }

    // Lookup map for quick id assignment + fallback when AI omits campus_id
    const campusMap = new Map(campuses.map((c: any) => [c.id, c]));

    // Normalize: enforce per-campus cap, dedupe, attach default subreddit if missing
    const seen = new Set<string>();
    const perCampusCount = new Map<string, number>();
    const normalized = jobs
      .map((j) => ({
        ...j,
        campus_id: j.campus_id && campusMap.has(j.campus_id) ? j.campus_id : null,
        subreddit: j.subreddit || null,
        search_query: String(j.search_query || "").trim(),
      }))
      .filter((j) => j.search_query.length > 0)
      .filter((j) => {
        const key = `${j.campus_id || "global"}::${j.search_query.toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        const cid = j.campus_id || "global";
        const c = perCampusCount.get(cid) || 0;
        if (c >= max_per_campus) return false;
        perCampusCount.set(cid, c + 1);
        return true;
      });

    return new Response(JSON.stringify({ jobs: normalized }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
