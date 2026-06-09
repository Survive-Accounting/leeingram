// Nightly enqueuer: finds campuses with missing course codes and
// fires campus-ai-enrichment in background. Capped to avoid blowing
// through Anthropic budget in a single night.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const NIGHTLY_CAP = 200;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json().catch(() => ({}));
    const limit: number = Math.min(Number(body?.limit) || NIGHTLY_CAP, 500);

    // Pull candidates: missing course codes and not currently processing.
    // We intentionally re-try campuses with empty course_codes_json regardless
    // of prior ai_enrichment_status (except 'processing'), since "missing
    // course codes" is the user-visible problem we're fixing nightly.
    const { data: rows, error } = await supabase
      .from("campuses")
      .select("id, course_codes_json, ai_enrichment_status")
      .or("ai_enrichment_status.is.null,ai_enrichment_status.neq.processing")
      .limit(2000);

    if (error) throw new Error(error.message);

    const missing = (rows ?? []).filter((r: any) => {
      const cc = r.course_codes_json;
      if (!cc) return true;
      if (Array.isArray(cc)) return cc.length === 0;
      if (typeof cc === "object") return Object.keys(cc).length === 0;
      return true;
    }).slice(0, limit).map((r: any) => r.id);

    if (!missing.length) {
      return new Response(JSON.stringify({ queued: 0, message: "No campuses missing course codes." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Dispatch in small chunks so each campus-ai-enrichment invocation
    // finishes within Edge runtime limits (it caps internally at 25).
    const CHUNK = 25;
    const url = `${Deno.env.get("SUPABASE_URL")}/functions/v1/campus-ai-enrichment`;
    const dispatches: Array<{ status: number; count: number }> = [];
    for (let i = 0; i < missing.length; i += CHUNK) {
      const slice = missing.slice(i, i + CHUNK);
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
            "apikey": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
          },
          body: JSON.stringify({ campus_ids: slice }),
        });
        dispatches.push({ status: r.status, count: slice.length });
      } catch (e) {
        dispatches.push({ status: 0, count: slice.length });
        console.error("enqueue dispatch failed", (e as Error).message);
      }
      await new Promise((r) => setTimeout(r, 250));
    }

    return new Response(JSON.stringify({
      queued: missing.length,
      batches: dispatches,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
