# Assign-to-King on the Campuses Tab

## Goal
Give Lee a fast way to bulk-assign campuses to King directly from the Campuses tab, dropping them onto a specific day on King's outreach calendar. Sundays and Mondays are not assignable. The existing Schedule (VA campus assignments) tab is retired in favor of this flow.

## UX

### Campuses tab — new selection toolbar (Lee only)
- Add a **checkbox column** as the first column of the campuses table. Header checkbox = select all currently filtered rows.
- When 1+ rows are selected, a sticky action bar appears above the table:
  - `N selected` · `Clear`
  - **Assign to King** button (navy, `Calendar` icon)
- Visible only when `isLee` — VAs see no checkboxes, no button.

### "Assign to King" modal
- Title: *Assign N campus(es) to King*
- Body:
  - Compact summary list of selected campus names (scrollable, max ~6 visible).
  - **shadcn `Calendar`** in single-date mode.
    - `disabled` prop disables every Sunday and Monday, plus past dates.
    - Default month: current month. No date pre-selected.
  - Helper text: *"Sundays and Mondays are off-days. Pick any Tue–Sat."*
- Footer: `Cancel` · **Assign to [Fri, Jun 13]** (disabled until a valid date is picked).
- On confirm:
  - Insert one row per selected campus into `outreach_va_campus_assignments` with `va_account_id = King's id`, `assigned_for_date = picked date`, `assigned_by_email = lee's email`.
  - Use Postgres conflict handling so re-assigning a campus already on that date is a silent no-op (don't error the whole batch).
  - Toast: *"Assigned N campuses to King for Fri, Jun 13"* — include a quick "Undo" that deletes the just-inserted rows.
  - Clear selection, close modal, invalidate relevant queries.

### Retire the Schedule tab
- Remove the `schedule` `TabsTrigger` + `TabsContent` from `ProfessorOutreach.tsx`.
- Delete (or stop importing) `ScheduleWeekGrid`.
- King's view of "what's assigned to me today" continues to work — `useAssignedCampuses` already filters to today's assignments.

## Technical notes

- **Files touched**
  - `src/pages/ProfessorOutreach.tsx` — checkbox column, selection state, sticky action bar, modal, tab removal.
  - `src/components/outreach/AssignToKingModal.tsx` (new) — calendar + confirm logic + insert mutation.
  - `src/components/outreach/ScheduleWeekGrid.tsx` — remove import and references (file can stay in repo, or be deleted in a follow-up).
- **King lookup** — find King's `va_accounts.id` once via `role = 'lead_va'` (mirrors existing `ScheduleWeekGrid` logic). Cache with React Query.
- **Disabled days** — `disabled={(date) => { const d = date.getDay(); return d === 0 || d === 1 || date < startOfToday; }}` on the shadcn `Calendar`.
- **No schema changes** — reuses `outreach_va_campus_assignments` exactly as today.
- **Access guard** — gate the checkbox column, action bar, and modal on the existing `isLee` value already in `ProfessorOutreach.tsx`.

## Out of scope
- Drag-and-drop between days.
- Editing/removing assignments from the Campuses tab (still possible via row context, future work).
- Assigning to any VA other than King.
