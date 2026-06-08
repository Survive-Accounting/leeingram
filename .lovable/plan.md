## Goal
New public route `/booking-prep` where students who already booked a Zoom session send Lee their materials and topics ahead of time. Simple, mobile-first, no extras.

## Backend

### Table `public.session_prep_submissions`
Columns:
- `id uuid pk default gen_random_uuid()`
- `name text not null`
- `email text not null`
- `school text` (nullable)
- `course text` (nullable)
- `appointment_at timestamptz` (nullable — single datetime field)
- `notes text` (nullable)
- `file_paths text[] not null default '{}'` (paths inside storage bucket)
- `created_at timestamptz not null default now()`

Grants + RLS:
- `GRANT SELECT, INSERT ON ... TO anon, authenticated; GRANT ALL ... TO service_role;`
- RLS enabled.
- Policy: anyone (anon + authenticated) may INSERT.
- Policy: only Lee (existing `useIsLee` email whitelist via `is_lee_email(auth.jwt() ->> 'email')` helper — or simpler: `auth.email() IN (...)` inline) may SELECT/UPDATE/DELETE. If a Lee-check function already exists in the DB, reuse it; otherwise restrict SELECT to `false` and rely on service_role for any admin viewer (out of scope for this page).

### Storage bucket `session-prep-uploads`
- Private bucket.
- RLS on `storage.objects`:
  - Anyone (anon + authenticated) may INSERT into this bucket only.
  - SELECT/UPDATE/DELETE limited to service_role (Lee can fetch via signed URLs later; admin viewer out of scope).
- File path convention: `<yyyy>/<mm>/<submission-temp-id>/<original-filename>`.

## Frontend

### Route
Add `/booking-prep` to the router (public, no auth required) → `src/pages/BookingPrep.tsx`.

### Page `src/pages/BookingPrep.tsx`
Layout: centered single-column card, brand navy header, Inter body, max-w-2xl, generous mobile padding.

Form fields (in order):
1. Name *
2. Email *
3. School
4. Course
5. Appointment Date / Time — single `datetime-local` input (simplest, mobile-native)
6. File Upload — `<input type="file" multiple />` with drag-and-drop affordance, list selected filenames with remove buttons, 25MB per file cap, max 10 files.
7. Notes / Topics to Cover — large `<Textarea>` with the exact placeholder copy from the prompt.

Submit button: "Submit Session Prep" (primary, full-width on mobile).

Validation (zod):
- name: trim, 1–120 chars, required
- email: trim, valid email, required
- school/course/notes: optional strings, ≤ 500 / 200 / 5000
- files: optional, each ≤ 25MB, total ≤ 10 files

Submit flow:
1. Validate.
2. Generate `tempId = crypto.randomUUID()`.
3. For each file, upload to `session-prep-uploads/<yyyy>/<mm>/<tempId>/<safeName>` (sanitize filename). Collect returned paths.
4. Insert one row into `session_prep_submissions` with the field values + `file_paths` array.
5. On success, swap the card content to the success state:
   > Thanks! I've received your materials and will review them before our session.
6. On error: toast error, keep form populated.

No analytics, no AI, no ratings, no auth gate.

### Headline / subheadline
- H1: "Help Lee Prepare for Your Session"
- Sub: "Upload any homework, screenshots, review guides, or topics you'd like to cover during our Zoom session."

## Files touched
- `supabase/migrations/<ts>_session_prep.sql` — table + RLS + grants. Bucket created via tool. RLS on storage.objects added via migration.
- `src/pages/BookingPrep.tsx` — new page.
- `src/App.tsx` — add `<Route path="/booking-prep" element={<BookingPrep />} />` in the public routes block.

## Out of scope
- Admin viewer for submissions (Lee can read via Supabase dashboard / service_role until a UI is added).
- Confirmation email to Lee or to the student.
- Linking to a specific Square appointment.
- Magic link / auth on the page.

## Verification
- Open `/booking-prep` on desktop and mobile preview, fill the form with and without files, submit, confirm success state.
- Check DB row appears in `session_prep_submissions` and files appear under `session-prep-uploads/...`.
- Confirm anon SELECT is denied (privacy of student submissions).
