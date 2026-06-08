// Receives Resend webhook events (email.delivered, opened, clicked, bounced, complained)
// and updates the matching professor_leads row.
//
// Configure in Resend dashboard → Webhooks:
//   https://<PROJECT_REF>.supabase.co/functions/v1/outreach-resend-webhook
//
// Signature verification is intentionally lightweight (lead_id from tags).
// Resend Svix-style signature verification can be added later if needed.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function extractTag(tags: any, name: string): string | null {
  if (!Array.isArray(tags)) return null;
  for (const t of tags) {
    if (t && typeof t === "object" && t.name === name && typeof t.value === "string") {
      return t.value;
    }
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const evt = await req.json();
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const type: string = evt?.type ?? "";
    const data = evt?.data ?? {};
    const messageId: string | null = data?.email_id ?? data?.id ?? null;
    const tagLeadId = extractTag(data?.tags, "lead_id");
    const occurredAt = evt?.created_at ?? data?.created_at ?? new Date().toISOString();

    // Resolve lead_id either from tag or via last_message_id lookup
    let leadId: string | null = tagLeadId;
    if (!leadId && messageId) {
      const { data: row } = await admin
        .from("professor_leads")
        .select("id")
        .eq("last_message_id", messageId)
        .maybeSingle();
      leadId = row?.id ?? null;
    }

    // Always log the raw event
    await admin.from("professor_email_events").insert({
      lead_id: leadId,
      message_id: messageId,
      event_type: type,
      occurred_at: occurredAt,
      payload: evt,
    });

    if (leadId) {
      const patch: Record<string, any> = {};
      switch (type) {
        case "email.delivered":
          patch.delivered_at = occurredAt;
          break;
        case "email.opened":
          patch.first_opened_at = patch.first_opened_at ?? occurredAt;
          break;
        case "email.clicked":
          patch.first_clicked_at = patch.first_clicked_at ?? occurredAt;
          break;
        case "email.bounced":
          patch.bounced_at = occurredAt;
          break;
        case "email.complained":
          patch.complained_at = occurredAt;
          break;
      }

      // For counters we need an RPC-style increment; fetch then update
      if (type === "email.opened" || type === "email.clicked") {
        const { data: row } = await admin
          .from("professor_leads")
          .select("opens_count, clicks_count, first_opened_at, first_clicked_at")
          .eq("id", leadId)
          .single();
        if (row) {
          if (type === "email.opened") {
            patch.opens_count = (row.opens_count ?? 0) + 1;
            if (!row.first_opened_at) patch.first_opened_at = occurredAt;
          }
          if (type === "email.clicked") {
            patch.clicks_count = (row.clicks_count ?? 0) + 1;
            if (!row.first_clicked_at) patch.first_clicked_at = occurredAt;
          }
        }
      }

      if (Object.keys(patch).length > 0) {
        await admin.from("professor_leads").update(patch).eq("id", leadId);
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
