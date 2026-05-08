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
Draft a Reddit reply to the post below. Rules:
- Answer the question briefly and directly in the comment itself (3-6 short sentences). Real value first.
- Disclose: "(Full disclosure: I'm an accounting tutor.)" near the end.
- Only include a link if a clearly relevant FREE resource is mentioned in the suggested asset; otherwise NO links.
- No hype, no marketing language, no emojis, no calls to DM.
- Plain, conversational tone. If the question is academic dishonesty (live exam help, graded test), refuse politely and don't draft a real reply — instead return: "SKIP: appears to be live exam / academic dishonesty."
- Never auto-post. This is a draft for human review.
Return ONLY the reply text.`;

async function callAI(system: string, user: string): Promise<string> {
  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) throw new Error("LOVABLE_API_KEY not configured");
  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!resp.ok) {
    if (resp.status === 429) throw new Error("Rate limited, please try again shortly.");
    if (resp.status === 402) throw new Error("AI credits exhausted.");
    throw new Error(`AI gateway error ${resp.status}: ${await resp.text()}`);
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
