// Reports which Reddit data providers are configured via secrets.
// No credentials are exposed — only booleans.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const has = (k: string) => {
    const v = Deno.env.get(k);
    return typeof v === "string" && v.trim().length > 0;
  };

  const status = {
    reddit_api: has("REDDIT_CLIENT_ID") && has("REDDIT_CLIENT_SECRET") && has("REDDIT_USER_AGENT"),
    reddit_api_fields: {
      client_id: has("REDDIT_CLIENT_ID"),
      client_secret: has("REDDIT_CLIENT_SECRET"),
      user_agent: has("REDDIT_USER_AGENT"),
    },
    arctic_shift: has("ARCTIC_SHIFT_API_KEY"),
    apify: has("APIFY_API_TOKEN"),
    manual_csv: true,
    ai_search_planner: true,
  };

  return new Response(JSON.stringify(status), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
