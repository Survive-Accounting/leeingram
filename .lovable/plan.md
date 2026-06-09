# Campuses Table: Filter-First + Bulk Assignment Workflow

Rebuild the Campuses tab on `/outreach` (ProfessorOutreach.tsx) around a filter-first workflow so Lee can methodically batch-assign campuses to King.

## 1. Schema changes (new migration)

Add to `outreach_schools` (the campus row table used in this view):

- `assigned_to text` — e.g. "king", "lee", null
- `assignment_batch text` — free-text batch name
- `assignment_status text` — enum-like: `not_assigned | assigned | in_progress | approved | blocked` (default `not_assigned`)
- `assigned_at timestamptz`
- `due_date date`
- `assignment_notes text`

Plus a `outreach_saved_views` table for per-user saved filter sets:

- `id`, `user_id`, `name`, `filters jsonb`, `is_shared bool`, `created_at`, `updated_at`
- RLS: owner read/write; shared rows readable by any authenticated admin
- GRANTs to `authenticated` + `service_role`

Seed four built-in views (stored as `is_shared=true`, owned by Lee or system):
Test Batch · High Tuition Campuses · SEC Campuses · Unassigned High-Priority Campuses.

## 2. Filter bar (replaces dual-sort UI)

New `<CampusFilterBar />` above the table:

- **Tuition range**: Min / Max numeric inputs
- **Student count range**: Min / Max numeric inputs
- **Campus Status** select: All · Not Reviewed · Needs Review · Approved · Ready for Outreach · Assigned
- **Conference / Region**:
  - SEC-only toggle
  - State dropdown (from existing campus.state values)
  - Region dropdown (if `region` data exists; hidden otherwise)
- **Assignment** select: All · Assigned only · Unassigned only · Assigned to King
- "Clear filters" + "Save view…" + saved-view dropdown (built-in + user views)

Filters are applied client-side over the already-fetched campus list (same pattern as today). URL-synced via query params so views are shareable.

## 3. Column sorting (after filtering)

Keep existing sort-on-header behavior but limit clickable sort to:
- Campus name
- Students / yr
- Tuition / yr

Remove the current "dual sort" controls.

## 4. Default columns (clean view)

Reduce the default table to:

`☐ · Campus · Landing Page · Students / yr · Tuition / yr · Assignment Status · Actions`

Other existing columns move behind a "Columns" popover (toggle on/off, persisted to localStorage). Approved / Import Leads / View Metrics stay inside the Actions cell as today.

Assignment Status renders as a colored pill (gray/blue/amber/green/red) with the assignee name + batch on hover.

## 5. Bulk assignment workflow

- Checkbox column + header "select all (filtered)"
- Sticky bottom action bar appears when ≥1 selected:
  - "Assign N campuses to King" primary button
  - Count + "Clear selection"
- Clicking opens `<AssignToKingDialog />`:
  - Assignee: King (fixed for now, dropdown-ready)
  - Assignment Batch Name (optional, free text, autocomplete from existing batches)
  - Due Date (optional, shadcn DatePicker with `pointer-events-auto`)
  - Notes (optional textarea)
  - Confirm → single update writing `assigned_to`, `assignment_batch`, `assignment_status='assigned'`, `assigned_at=now()`, `due_date`, `assignment_notes` for all selected ids
  - Toast on success, refetch list

## 6. Saved views

- Dropdown next to filter bar lists built-in + user views
- "Save current filters as view…" opens small dialog (name + shared toggle)
- Built-in view definitions:
  - **Test Batch**: `assignment_batch = 'Test Batch'`
  - **High Tuition Campuses**: tuition ≥ 40000
  - **SEC Campuses**: SEC toggle on
  - **Unassigned High-Priority Campuses**: assignment = unassigned + status in (Approved, Ready for Outreach)

## 7. Files

- `supabase/migrations/<new>.sql` — schema + saved views table + GRANTs + RLS + seed views
- `src/pages/ProfessorOutreach.tsx` — wire new UI, remove dual sort, swap columns
- `src/components/outreach/CampusFilterBar.tsx` — new
- `src/components/outreach/AssignToKingDialog.tsx` — new
- `src/components/outreach/SavedViewsMenu.tsx` — new
- `src/components/outreach/CampusColumnsMenu.tsx` — new
- `src/hooks/useCampusFilters.ts` — filter state + URL sync + saved-view apply

## Out of scope (for this pass)
- Multi-assignee management UI (only King for now, schema supports more)
- Per-batch dashboard / progress reports — can come next once batches exist

Ready to build on approval.