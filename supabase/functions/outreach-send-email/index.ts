// Sends a single outreach email via Resend using the active template.
// Enforces a 50/day cap for non-Lee senders.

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
const BOOKING_LINK = "https://surviveaccounting.com/book"; // placeholder until Lee sets the real URL
const LEE_EMAILS = ["lee@survivestudios.com", "lee@surviveaccounting.com"];
const DAILY_CAP = 50;

type Body = {
  lead_id: string;
  include_landing_page?: boolean;
  follow_up?: 0 | 1 | 2 | 3;
  sender_email?: string; // only honored when service-role auth is used (scheduler)
};


function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

// SurviveAccounting.com merge-tag token placeholder used during HTML rendering
const SA_LINK_TOKEN = "@@SA_LINK@@";

function renderHtml(body: string, surviveLinkUrl: string) {
  // Replace token with an actual anchor; everything else gets HTML-escaped
  const paras = body.split(/\n\n+/).map((p) => {
    const parts = p.split(SA_LINK_TOKEN);
    const escaped = parts.map((piece) => escapeHtml(piece).replace(/\n/g, "<br/>"));
    const anchor = `<a href="${escapeHtml(surviveLinkUrl)}" style="color:#CE1126;text-decoration:underline;">SurviveAccounting.com</a>`;
    const joined = escaped.join(anchor);
    return `<p style="margin:0 0 14px;line-height:1.55;color:#1f2937;font-size:15px;">${joined}</p>`;
  }).join("");
  return `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:600px;">${paras}</div>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const bearer = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";

    // Service-role caller (scheduler) bypasses user auth + daily cap.
    const isServiceRole = !!bearer && bearer === SERVICE_ROLE;

    let senderEmail: string;
    let isLee: boolean;

    if (isServiceRole) {
      const body0 = await req.clone().json().catch(() => ({} as any));
      senderEmail = (body0?.sender_email ?? "lee@surviveaccounting.com").toLowerCase();
      isLee = true;
    } else {
      const userClient = createClient(SUPABASE_URL, ANON_KEY, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user }, error: userErr } = await userClient.auth.getUser();
      if (userErr || !user?.email) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      senderEmail = user.email.toLowerCase();
      isLee = LEE_EMAILS.includes(senderEmail);
    }


    const body = (await req.json()) as Body;
    if (!body?.lead_id) {
      return new Response(JSON.stringify({ error: "lead_id required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    // Daily cap (non-Lee)
    if (!isLee) {
      const since = new Date();
      since.setHours(0, 0, 0, 0);
      const { count } = await admin
        .from("outreach_send_log")
        .select("*", { count: "exact", head: true })
        .eq("sender_email", senderEmail)
        .gte("sent_at", since.toISOString());
      if ((count ?? 0) >= DAILY_CAP) {
        return new Response(JSON.stringify({
          error: "daily_limit_reached",
          message: `Daily limit reached (${DAILY_CAP}/day).`,
        }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Fetch lead + school
    const { data: lead, error: leadErr } = await admin
      .from("outreach_leads")
      .select("id, email, first_name, last_name, school_id, is_phd")
      .eq("id", body.lead_id)
      .single();
    if (leadErr || !lead) {
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let landingUrl: string | null = null;
    let schoolApproved = false;
    let courseFamilyStatus: Record<string, string> = {};
    if (lead.school_id) {
      const { data: school } = await admin
        .from("outreach_schools")
        .select("slug, landing_page_status, course_family_status_json")
        .eq("id", lead.school_id)
        .single();
      if (school?.landing_page_status === "approved") {
        const origin = req.headers.get("origin") ?? "https://learn.surviveaccounting.com";
        landingUrl = `${origin}/outreach/school/${school.slug}`;
        schoolApproved = true;
      }
      if (school?.course_family_status_json && typeof school.course_family_status_json === "object") {
        courseFamilyStatus = school.course_family_status_json as Record<string, string>;
      }
    }

    // SurviveAccounting.com link: campus landing if approved, else marketing site
    // Append per-professor referral tag so we can attribute landings back to this lead.
    const baseSurviveUrl = landingUrl ?? "https://surviveaccounting.com";
    const refQs = `ref=${encodeURIComponent(lead.id)}&utm_source=cold_email&utm_medium=email&utm_campaign=professor_outreach`;
    const surviveLinkUrl = baseSurviveUrl + (baseSurviveUrl.includes("?") ? "&" : "?") + refQs;

    // Resolve template by follow-up step (kind) — pick the best active variant for this lead.
    const step = Math.max(0, Math.min(3, Number(body.follow_up ?? 0))) as 0 | 1 | 2 | 3;
    const kind = step === 0 ? "initial" : `follow_up_${step}`;
    const { data: candidates, error: tplErr } = await admin
      .from("outreach_email_templates")
      .select("subject, body, variant")
      .eq("is_active", true)
      .eq("kind", kind);
    if (tplErr || !candidates || candidates.length === 0) {
      return new Response(JSON.stringify({ error: `No active template for ${kind}` }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const available = new Set<string>(candidates.map((c: any) => c.variant ?? "default"));
    let chosenVariant = "default";
    if (lead.is_phd && available.has("phd")) {
      chosenVariant = "phd";
    } else {
      const matches = Object.entries(courseFamilyStatus).filter(([, v]) => v === "matches").map(([k]) => k);
      if (matches.length === 1) {
        const map: Record<string, string> = {
          "intro-accounting-1": "intro1_only",
          "intro-accounting-2": "intro2_only",
          "intermediate-accounting-1": "intermediate1_only",
          "intermediate-accounting-2": "intermediate2_only",
        };
        const v = map[matches[0]];
        if (v && available.has(v)) chosenVariant = v;
      }
    }
    const template = candidates.find((c: any) => (c.variant ?? "default") === chosenVariant)
      ?? candidates.find((c: any) => (c.variant ?? "default") === "default")
      ?? candidates[0];


    const firstName = (lead.first_name ?? "").trim() || "there";
    let mergedBody = template.body
      .replace(/\{\s*first\s*name\s*\}/gi, firstName)
      .replace(/\{\s*surviveaccounting\.com\s*\}/gi, SA_LINK_TOKEN)
      .replace(/\[First Name\]/g, firstName)
      .replace(/\[Booking Link\]/g, BOOKING_LINK)
      .replace(/\[SurviveAccounting\.com\]/g, SA_LINK_TOKEN);

    // Optional: also append a trailing landing-page paragraph when explicitly requested
    if (body.include_landing_page && schoolApproved && landingUrl) {
      mergedBody += `\n\nA quick landing page made for your students:\n${landingUrl}`;
    }

    const subject = template.subject
      .replace(/\{\s*first\s*name\s*\}/gi, firstName)
      .replace(/\[First Name\]/g, firstName);


    // Plain-text version: replace token with "SurviveAccounting.com (URL)"
    const textBody = mergedBody.replaceAll(SA_LINK_TOKEN, `SurviveAccounting.com (${surviveLinkUrl})`);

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
        subject,
        html: renderHtml(mergedBody, surviveLinkUrl),
        text: textBody,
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

    const patch: Record<string, any> = {
      last_message_id: messageId,
      status: "sent",
    };
    if (step === 1) patch.follow_up_1_sent_at = now;
    else if (step === 2) patch.follow_up_2_sent_at = now;
    else if (step === 3) patch.follow_up_3_sent_at = now;
    else patch.sent_at = now;


    await admin.from("outreach_leads").update(patch).eq("id", lead.id);
    await admin.from("outreach_send_log").insert({ sender_email: senderEmail, lead_id: lead.id });
    await admin.from("outreach_email_events").insert({
      lead_id: lead.id,
      message_id: messageId,
      event_type: "sent",
      payload: { subject, follow_up: body.follow_up ?? 0, sender: senderEmail },
    });

    return new Response(JSON.stringify({ ok: true, message_id: messageId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as any)?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
