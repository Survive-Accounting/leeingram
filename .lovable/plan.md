## Goal
Make importing leads faster and richer: surface an Import button next to the Approved filter, replace the Excel template with a shared Google Sheet, capture a "PhD" prefix per professor, and let the importer pre-select a campus (with King unrestricted to today's assignments).

## Changes

### 1. Schema (`outreach_leads`)
- Add column `is_phd boolean NOT NULL DEFAULT false`.

### 2. `src/pages/ProfessorOutreach.tsx` — Campuses tab toolbar
- Add a second **Import** button **under** the Approved status dropdown (left side of the toolbar), styled red:
  - `variant="default"` + `className="bg-[#CE1126] hover:bg-[#CE1126]/90 text-white"`, icon `Upload` rotated 180.
  - Reuses the existing `setImportOpen(true)` handler — same modal, same dropdown-like behavior.
- Keep the existing top-right "Import" outline button as-is (it can stay; both open the same modal). Confirm with Lee in build if he'd rather remove the duplicate.
- Add `onReview` per-row support: when a user clicks **Review** on a campus row, pass `campusId` into `ImportLeadsDialog` via new state `importDefaultCampusId`. (Note: Review currently opens the approve flow — we'll add a small "Import leads" action to the row's overflow menu too, defaulting to that campus.)

### 3. `ImportLeadsDialog` / `ImportPanel`
- New prop `defaultCampusId?: string` threaded into `ImportPanel`.
- Add a **Campus** Select at the top of `ImportPanel` (above the upload input):
  - Options = all approved campuses (see #4).
  - Default value = `defaultCampusId` if provided.
  - When a file is parsed, every row whose `school_name` doesn't auto-match is pre-filled with the selected campus.
  - Per-row Select stays, so VAs can still override per row.
- Replace **Download Excel Template** button with **Open Google Sheet Template** button:
  - Link: `https://docs.google.com/spreadsheets/d/1qKxojll0uBmAum9ePnColg3OlZNCJJEbJkunIR51VEg/edit?usp=sharing`
  - Opens in new tab; helper text: "Make a copy, fill it in, then File → Download → CSV and upload below."
  - Delete `downloadImportTemplate` and the lazy `xlsx` template generation (keep `.xlsx` parsing in `onFile` for back-compat).
- Add `is_phd` to `ImportRow` and parsing:
  - Header normalization already lowercases; accept `phd_or_no`, `phd`, `is_phd` → truthy if value in {`yes`, `y`, `true`, `1`}.
  - Show a "PhD" column in the preview table (Yes/No badge).
  - Include `is_phd` in the `outreach_leads` insert payload.

### 4. `useAssignedCampuses` (campus dropdown scope)
- Change the VA branch to fetch all approved campuses instead of today's assignments only:
  - Query `campuses` where `approval_status = 'approved'`, ordered by name.
  - Keeps Lee on the same query path; King now sees the full approved list.
- Drop the "no assignments" warning banner (no longer applicable) — show nothing when the list is non-empty.

## Out of scope
- Wiring `is_phd` into email templates (Lee asked to defer).
- Removing the existing top-right Import button.
- Any change to the actual "Review" modal flow beyond passing a default campus to the import dialog.
