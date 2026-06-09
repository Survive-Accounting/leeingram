# Outreach UX cleanup

Four small changes in `src/pages/ProfessorOutreach.tsx` (plus a tab rename involving `ScheduleWeekGrid`).

## 1. Multi-select archive on Campuses tab
- Add a checkbox column (header + per-row) to the campuses table.
- Track `selectedIds: Set<string>` in `CampusesTab`.
- When ≥1 row is selected, show a thin action bar above the table: "N selected · Archive · Unarchive · Clear" (Unarchive only shown when viewing archived list).
- Bulk action runs one Supabase update with `.in('id', [...selectedIds])` setting `archived_at` to `now()` or `null`, then invalidates the query.
- Remove the per-row Archive/Unarchive icon buttons (no more button per row).
- Keep the existing "Archived (N)" toggle for filtering.

## 2. Combine "Estimate students" + "Sync from Scorecard" into one Sync button
- Replace both toolbar buttons with a single **Sync** button (with caret) using shadcn `DropdownMenu`.
- Menu items:
  - "Sync enrollment from Government Data" → existing scorecard-sync flow
  - "Estimate students with AI" → existing AI estimate flow
- Preserve current confirm dialogs, batch sizing, and toasts; only the entry-point UI changes.

## 3. Rename "Schedule" tab → "Admin Settings"; move "Assign to VAs" inside it
- Change `TabsTrigger value="schedule"` label to "Admin Settings" (keep `value="schedule"` to avoid breaking URL/state, or rename to `admin`).
- In that tab's content, render a stacked layout:
  - Section: **VA Campus Assignments** — renders `VaCampusAssignmentsDialog` content inline, OR keeps a single "Open VA assignments" button that opens the existing dialog. Recommend: keep the dialog, surface its trigger here.
  - Section: **Weekly Schedule** — existing `<ScheduleWeekGrid />`.
- Remove the "Assign to VAs" button from the Campuses toolbar.

## 4. Rename "Templates" tab → "Email Queue"
- Change `TabsTrigger` label only. Keep `value="templates"` and the existing `<TemplatesPanel />` component unchanged (label-only change per request).

## Out of scope
- No DB/schema changes.
- No edge function changes (Scorecard + AI estimate functions stay as-is).
- No changes to `TemplatesPanel` internals — label only.
