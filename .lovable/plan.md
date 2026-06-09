# Capture student leads + add Leads tab with lead-type dropdown

## 1. New table: `outreach_student_leads`
A dedicated table keeps student leads cleanly separated from the professor outreach pipeline (which has its own status/sequence columns).

**Migration creates `public.outreach_student_leads`:**
- `id uuid pk`
- `email text not null` (lowercased)
- `campus_id uuid` references `campuses(id)` (nullable — template/no-campus case)
- `campus_slug text` (denormalized for fast display when campus is null)
- `school_name text` (denormalized)
- `course_code text` (the pill they picked, e.g. `ACCY 201`)
- `source text default 'campus_landing_pill'`
- `user_agent text`, `referrer text` (light diagnostic)
- `created_at`, `updated_at`
- Unique index on `(email, campus_slug, course_code)` so a refresh doesn't dupe

**Grants + RLS:**
- `GRANT SELECT, INSERT ON ... TO anon` (insert is public; landing page is unauthenticated)
- `GRANT SELECT, INSERT, UPDATE, DELETE ON ... TO authenticated`
- `GRANT ALL TO service_role`
- RLS: anon can INSERT only; authenticated can SELECT (Lee/VAs already gated by `AccessRestrictedGuard` at the page level — no additional role check needed in policy for v1).

## 2. Write student lead on email submit
**`src/components/campus/BookTutoringPills.tsx`** — in the existing `handleSubmit`, after email validation and before `window.location.href = url`:
- Fire-and-forget `supabase.from('outreach_student_leads').insert({...})` with email, campus_slug, school_name, course_code, user_agent, referrer.
- Use `.then()` without awaiting so the redirect isn't blocked. Swallow errors silently (no UX impact).
- Pass `campusSlug` as a new prop from `CampusTemplatePage.tsx` (`page.slug`). `campus_id` lookup is skipped client-side — the slug is sufficient; we can join later if needed.

## 3. Rename "Follow-ups" → "Leads" with category dropdown
**`src/pages/ProfessorOutreach.tsx`:**
- Rename the `follow-ups` tab trigger to **"Leads"** (keep the internal value `follow-ups` to avoid breaking deep links, or switch to `leads` — choose `leads`).
- Inside `TabsContent value="leads"`, add a `<Select>` above the panel with these options:
  - **Professors** (default) → renders existing `<AllLeadsPanel />`
  - **Students** → renders new `<StudentLeadsPanel />`
  - **BAP Advisors** *(coming soon)* — disabled, italic label
  - **Accounting Departments** *(coming soon)* — disabled, italic
  - **CPA Alumni** *(coming soon)* — disabled, italic
- shadcn `Select` supports `disabled` per `SelectItem`; italicize via className.

## 4. New `StudentLeadsPanel` component
**`src/components/outreach/StudentLeadsPanel.tsx`** (new file):
- `useQuery` pulls from `outreach_student_leads` ordered by `created_at desc`, limit 500.
- Simple table with three columns: **Email**, **Campus** (school_name + slug fallback), **Course Code**.
- Empty state: "No student leads yet."
- Match the existing `AllLeadsPanel` styling (Card + table look).

## Out of scope
- No CSV export, no status/follow-up workflow, no dedupe-merge UI — v1 is read-only display.
- No backfill of historical data.
- No campus_id resolution job; we rely on the slug for now.
