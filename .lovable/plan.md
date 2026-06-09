## 1. Assign-to-King modal: one field, "Due by"

- Remove the **Schedule day** date picker entirely.
- Rename **Due date (optional)** → **Due by (optional)**.
- On submit, when a Due by date is set:
  - Write it to `campuses.due_date` (unchanged).
  - **Also** insert one row per campus into `outreach_va_campus_assignments` with `va_account_id = King`, `assigned_for_date = due_by`, `assigned_by_email`, `notes` — i.e. the behavior the old "Schedule day" field had.
  - Keep the existing dedupe (skip campuses already on King's grid for that date) and the "Undo schedule" toast action.
- Helper text under the field: "Pins these campuses to King's queue for that day."
- Modal subtitle drops "Optionally schedule for a specific day."

No DB migration needed — fields already exist.

## 2. Today's Work → "Due Today"

Rename the eyebrow label "TODAY'S WORK" → **"DUE TODAY"** in the top card on the Home tab. Keep the existing daily-target headline, progress bar, and "Approved today X / 20" sidebar exactly as they are.

## 3. Replace 3-card QuickActionsRow with a step-by-step Due Today checklist

Delete the current `QuickActionsRow` (three side-by-side cards: Approve Campus Details, Import Professors, Send Cold Emails). Replace it with a single Card containing three numbered steps stacked vertically. All three steps are scoped to **today's campuses** = campuses in `outreach_va_campus_assignments` where `assigned_for_date = today (Chicago)` and `va_account_id = King`.

### STEP 1 — Approve {N} campuses for outreach today
- Bullet list of today's campus names (linked → opens that campus row on the Campuses tab). Each row shows a small check when `approval_status = 'approved'`.
- Batch stats line beneath the list:
  - `~$XX,XXX avg tuition/yr` — average of `annual_tuition_out_state_cents ?? annual_tuition_in_state_cents` across today's campuses with a value.
  - `~NNN,NNN target students/yr` — sum of `tam_total_base` across today's campuses (skip nulls), matching the toolbar format.
- Empty state: "No campuses due today. Assign some from the Campuses tab."

### STEP 2 — Import accounting professors for each campus
- One row per today's campus with: campus name, professor count, an **Import** button that opens the existing Import Professors flow pre-scoped to that campus.
- Aggregate metric beneath: `X of N campuses have professors`.

### STEP 3 — Schedule / send out cold emails
- Aggregate metric: `X ready · Y sent today` scoped to today's campuses.
- Primary button: **Go to Email Queue** → jumps to the Ready-to-Send tab pre-filtered to today's campuses.

## 4. Files touched

- `src/components/outreach/AssignToKingModal.tsx` — remove Schedule day field + calendar; rename Due date → Due by; mutation always inserts the schedule-grid rows when due_by is set.
- `src/pages/ProfessorOutreach.tsx`
  - Header label change in the Today's Work card (line ~504).
  - Delete `QuickActionsRow` component + its render site (lines ~537, 548–591).
  - Add new `DueTodayChecklist` component rendering Steps 1–3 with the per-campus list and batch stats.
  - New hook `useTodaysCampuses()` that queries `outreach_va_campus_assignments` joined to `campuses` for today (Chicago tz) + King's `va_account_id`.

## Out of scope

- Changing the daily target number or the progress bar.
- Touching MetricsPanel or OutreachActivityFeed.
- Backfilling existing `due_date` rows into the schedule grid retroactively.
