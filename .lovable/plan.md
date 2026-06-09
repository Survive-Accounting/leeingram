# Plan: Archive Campuses + Batch AI Student Estimates

## 1. Archive a campus (super admin only)

**DB migration**
- Add `archived_at timestamptz` and `archived_by text` columns to `public.campuses`.
- Add index on `archived_at` for fast filtering.

**UI in `src/pages/ProfessorOutreach.tsx`**
- Extend `School` type + `useSchools` query to include `archived_at`.
- By default, hide archived campuses from the table.
- Add a "Show archived" toggle next to the SEC filter (Lee-only via `useIsLee()`).
- Per-row action (Lee-only): an Archive button (trash/box icon) in the row actions menu → confirms, sets `archived_at = now()`, refetches.
- Archived rows (when shown) get a muted style + an "Unarchive" button.
- Update the campus counter to reflect filtering.

Note: VAs (e.g. King) never see archived campuses and cannot archive — gated by `useOutreachRole().isLee`.

## 2. AI student-count estimation (batch)

We already have `supabase/functions/campus-tam-estimate/` which estimates per-course TAM (Intro 1/2, Intermediate 1/2) plus `undergraduate_enrollment` and `accounting_major_estimate`, stored in `campus_tam_estimates`. This already answers "how many students" at a finer grain than a single number.

**Reuse, don't duplicate.** Plan:

- **Surface existing estimate in the outreach table**: add a compact "Students / yr" column that shows `tam_total_base` (or `undergraduate_enrollment` if base is 0) with a tooltip breaking out Intro 1/2 + Intermediate 1/2 and confidence label. Pulled via a join on `campus_tam_estimates`.
- **Batch run button (Lee-only)** in the outreach toolbar: "Estimate students for all visible campuses". Sends the currently-filtered, non-archived campus IDs in chunks of 10 to the existing `campus-tam-estimate` edge function with `force: false` (skips ones already estimated). Shows progress (X / Y done, Z skipped, W failed) via a small inline status.
- **Per-row re-estimate** (Lee-only) in row menu: "Re-estimate students" → calls the same function with `force: true` for that one campus.

No new edge function needed.

## Technical notes

- Edge function already exists at `supabase/functions/campus-tam-estimate/index.ts` and accepts `{ campus_ids: string[], force?: boolean }`. We call it from the client via `supabase.functions.invoke`.
- Batching client-side in groups of 10 to stay under function timeout; sequential awaits with a tiny delay.
- Tooltip uses existing `tam_intro1_base`, `tam_intro2_base`, `tam_intermediate1_base`, `tam_intermediate2_base`, `confidence_label` columns.
- Permissions: archive + batch estimate buttons gated by `useIsLee()`. The `archived_at` column update is a normal `campuses` update; RLS already allows Lee.

## Out of scope

- No new conferences beyond SEC.
- No changes to the existing TAM scoring logic.
- No bulk un-archive UI beyond per-row.
