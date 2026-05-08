// Generate AI suggestions for content task title OR draft a Reddit reply
// from a reddit_opportunity. Mode: "suggest_title" | "draft_reply".

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const TITLE_PROMPT = `You are an internal content producer for Survive Accounting (accounting exam prep).
Given a Reddit post and an opportunity classification, propose ONE concise content task title.
Format: "<TYPE>: <Specific accounting concept and angle>"
Examples:
- "CEQ: Effective Interest Method for Bonds Payable"
- "Short video: Why Unearned Revenue is a Liability"
- "Free explainer: Adjusting Entries for Prepaid Insurance"
- "Worksheet: LIFO vs FIFO COGS Calculation"
Return ONLY the title string. No quotes, no extra words, max 90 chars.`;

const REPLY_PROMPT = `You are Lee Ingram, an accounting tutor since 2015 who runs Survive Accounting.
Draft a short, natural Reddit reply to the post below. This is a DRAFT for human review — never auto-posted.

Required structure (in order, keep it short — usually 3-6 sentences total):
1. Brief direct answer to the question.
2. Optional 1-2 sentence explanation of the "why" if it actually helps.
3. Optional free resource link — ONLY if a genuinely free, directly relevant resource is referenced in the AI summary or recommended action. If no free resource exists, skip this entirely. Never link to paid pages, signup walls, or generic homepages.
4. Soft disclosure when relevant (when offering help/perspective, not for purely factual one-liners): "(I tutor accounting, fwiw.)" or similar low-key wording.

Hard rules:
- Be helpful even if the reader never clicks any link.
- No hype, no marketing language, no urgency, no "DM me", no emojis, no exclamation points.
- Don't ask anyone to sign up. Don't pitch the platform.
- Don't use spam-flavored phrases like "check out", "amazing", "game changer", "definitely worth", "100%".
- Plain, conversational, second-person where natural. Short sentences.
- If the post looks like academic dishonesty (live exam, graded quiz in progress, "due in an hour" graded work), do NOT draft a reply. Return exactly: "SKIP: appears to be live exam / academic dishonesty."
- If the post is too old to usefully reply to (>6 months) and is more of a content idea than a reply target, return exactly: "SKIP: post too old to reply usefully."

Return ONLY the reply text (or the SKIP: line). No preamble, no quotes, no markdown headers.`;

async function callAI(system: string, user: string): Promise<string> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY not configured");
  const resp = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-5-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!resp.ok) {
    if (resp.status === 429) throw new Error("Rate limited, please try again shortly.");
    if (resp.status === 402) throw new Error("OpenAI credits exhausted.");
    throw new Error(`OpenAI error ${resp.status}: ${await resp.text()}`);
  }
  const data = await resp.json();
  return (data.choices?.[0]?.message?.content || "").trim();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { mode, post, opportunity } = await req.json();
    if (!mode || !post) {
      return new Response(JSON.stringify({ error: "mode and post required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const ctx = `Subreddit: r/${post.subreddit || "?"}
Title: ${post.title || "(none)"}
Body: ${(post.body || "").slice(0, 1500)}
Opportunity type: ${opportunity?.opportunity_type || "unknown"}
AI summary so far: ${(opportunity?.ai_summary || "").slice(0, 600)}
Recommended action: ${opportunity?.recommended_action || "—"}`;

    if (mode === "suggest_title") {
      const title = await callAI(TITLE_PROMPT, ctx);
      return new Response(JSON.stringify({ title: title.replace(/^["']|["']$/g, "").slice(0, 120) }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (mode === "draft_reply") {
      const reply = await callAI(REPLY_PROMPT, ctx);
      return new Response(JSON.stringify({ reply }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ error: "unknown mode" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
