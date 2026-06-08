## Professor Outreach MVP

Wipe the previous `professor_leads` / `professor_email_events` tables and rebuild a clean, role-split CRM at `/outreach`. Lee = full admin. King (identified via `va_accounts.email`) = view + send + notes only, capped at 50 sends/day, cannot edit locked templates.

---

### 1. Database (single migration, wipes prior outreach tables)

- `outreach_schools` — `school_name`, `slug` (unique), `course_codes` (text[]), `mascot`, `school_colors` (text[]), `landing_page_status` ('needs_review'|'approved'|'needs_edit'), `waitlist_count` (int default 0).
- `outreach_leads` — `school_id` FK, `email` (unique), `first_name`, `last_name`, `affiliation`, `department`, `course_notes`, `source`, `status` ('not_sent'|'sent'|'replied'|'bounced'|'complained'), `sent_at`, `last_message_id`, `opens_count`, `clicks_count`, `replied_at`, `bounced_at`, `notes`, `follow_up_1_sent_at`, `follow_up_2_sent_at`.
- `outreach_email_templates` — `name`, `subject`, `body`, `is_locked`, `is_active` (only one active at a time, enforced by partial unique index).
- `outreach_email_events` — append-only Resend webhook log (`lead_id`, `message_id`, `event_type`, `payload`).
- `outreach_waitlist_signups` — `school_id`, `name`, `email`, `course`, `need_help_with`, `created_at`. Trigger increments `outreach_schools.waitlist_count`.
- `outreach_send_log` — `sender_email`, `lead_id`, `sent_at` (used to count today's sends for King's 50/day cap).
- RLS + GRANTs: authenticated read/write for all admin/VA tables; `anon` insert-only on `outreach_waitlist_signups`; `anon` select on `outreach_schools` (for public landing pages).
- Seed default active template with the spec body and `[Booking Link]` placeholder.

### 2. Roles

- Lee → existing `useIsLee()`.
- King → `va_accounts` row, surfaced via a new `useIsOutreachVa()` (checks `va_accounts.email === current user email` and not Lee). Add `/outreach` (already restricted to Lee) → expand `AccessRestrictedGuard` to allow King's specific VA email through.

### 3. Pages (all under `/outreach`, tabbed layout)

`src/pages/ProfessorOutreach.tsx` — full rebuild with tabs:

1. **Dashboard tab** — metric cards (Total Leads, Not Sent, Sent Today, Daily Limit `X/50`, Delivered, Opens, Clicks, Replies, Waitlist Signups) + lead table with filters (Not Sent / Sent / Replied / By School dropdown / Landing Page Needs Review / Ready to Send) and row actions (View Lead drawer, View Landing Page link, Send Email, Mark Replied, Add Note).
2. **Import tab** (Lee only) — CSV upload, parse client-side with PapaParse, preview, dedupe by email, auto-create schools by name (slug = kebab-case), commit and show summary (`imported / duplicates / schools created`).
3. **Schools tab** — list of schools with landing page status; click row → edit panel (name, slug, course codes, mascot, colors, status). Lee can edit all; King can flip status between Needs Review / Approved / Needs Edit.
4. **Templates tab** (Lee only) — list templates, edit subject/body, toggle locked/active. King sees a read-only preview from the lead drawer.

### 4. Public landing page

`src/pages/OutreachSchoolLanding.tsx` at route `/outreach/school/:slug` (public, no auth). Renders headline `Accounting Help for [School Name]`, subheadline, course code list, waitlist form (Name, Email, Course, What do you need help with?). Form inserts into `outreach_waitlist_signups`. Branded with navy/red per design system.

### 5. Send-Email flow

Replace existing `supabase/functions/outreach-send-email/index.ts`:
- Auth via `getClaims`; identify sender email.
- If sender is not Lee, count today's rows in `outreach_send_log` for that sender → reject with 429 + `daily_limit_reached` when ≥ 50.
- Fetch active template, merge `[First Name]`, `[Booking Link]` (constant placeholder for now), and optional approved landing page URL.
- Send via Resend (`from: Lee Ingram <lee@mail.surviveaccounting.com>`, `reply_to: lee@surviveaccounting.com`) with tags `lead_id`, `campaign=professor_outreach`.
- Update lead `status='sent'`, `sent_at`, `last_message_id`; insert send_log row; insert email_event 'sent'.

Preview modal in UI (`SendEmailModal`) shows merged subject + body + recipient + optional landing page link before confirming. Body is read-only when template is locked.

Keep existing `outreach-resend-webhook` function but point it at the new tables (events table + lead counters for delivered/opened/clicked/bounced/complained).

### 6. Files touched

**New**
- `supabase/migrations/<ts>_outreach_mvp.sql`
- `src/pages/OutreachSchoolLanding.tsx`
- `src/components/outreach/` — `LeadsTable.tsx`, `LeadDrawer.tsx`, `ImportLeadsPanel.tsx`, `SchoolsPanel.tsx`, `TemplatesPanel.tsx`, `SendEmailModal.tsx`, `MetricsCards.tsx`
- `src/hooks/useOutreachRole.ts`

**Edited**
- `src/pages/ProfessorOutreach.tsx` — rewritten as tabbed shell
- `src/App.tsx` — add `/outreach/school/:slug` public route
- `src/components/AccessRestrictedGuard.tsx` — allow King's VA email at `/outreach`
- `supabase/functions/outreach-send-email/index.ts` — template merge + 50/day cap
- `supabase/functions/outreach-resend-webhook/index.ts` — point at new tables

### 7. Explicitly out of scope

- Automated follow-up sequences (placeholder columns only).
- Real booking link (uses `[Booking Link]` placeholder until Lee provides URL).
- Integrating with `campuses` table — schools are a separate lightweight namespace.
