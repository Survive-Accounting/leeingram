// Sends a single outreach email via Resend, with open + click tracking.
// Auth: requires a logged-in Supabase user (admin gate enforced in the UI).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const FROM = "Lee Ingram <lee@mail.surviveaccounting.com>";
const REPLY_TO = "lee@surviveaccounting.com";

type Body = {
  lead_id: string;
  subject: string;
  html: string;
  follow_up?: 0 | 1 | 2;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // Require an authenticated user
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as Body;
    if (!body?.lead_id || !body.subject?.trim() || !body.html?.trim()) {
      return new Response(JSON.stringify({ error: "lead_id, subject, html required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const { data: lead, error: leadErr } = await admin
      .from("professor_leads")
      .select("id, email, university, contact_name")
      .eq("id", body.lead_id)
      .single();
    if (leadErr || !lead) {
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Send via Resend with native open + click tracking
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [lead.email],
        reply_to: REPLY_TO,
        subject: body.subject,
        html: body.html,
        tags: [
          { name: "lead_id", value: lead.id },
          { name: "campaign", value: "professor_outreach" },
          { name: "follow_up", value: String(body.follow_up ?? 0) },
        ],
      }),
    });

    const resendJson = await resendRes.json();
    if (!resendRes.ok) {
      return new Response(JSON.stringify({ error: "Resend error", details: resendJson }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const messageId: string | null = resendJson?.id ?? null;
    const now = new Date().toISOString();

    // Update lead based on follow-up step
    const patch: Record<string, any> = {
      last_message_id: messageId,
      status: "sent",
    };
    if (body.follow_up === 1) patch.follow_up_1_sent_at = now;
    else if (body.follow_up === 2) patch.follow_up_2_sent_at = now;
    else patch.email_sent_at = now;

    await admin.from("professor_leads").update(patch).eq("id", lead.id);
    await admin.from("professor_email_events").insert({
      lead_id: lead.id,
      message_id: messageId,
      event_type: "sent",
      payload: { subject: body.subject, follow_up: body.follow_up ?? 0 },
    });

    return new Response(JSON.stringify({ ok: true, message_id: messageId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
