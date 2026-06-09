## Changes

### 1. `src/pages/ProfessorOutreach.tsx`
- **Send Emails tab — remove Follow-ups #1/#2/#3:**
  - Change `TEMPLATE_KIND_ORDER` to `["initial"]` so the template list under Send Emails renders only the Initial template.
  - Keep the `TemplateKind` union and `TEMPLATE_META` intact (other code paths still reference follow_up_1/2/3 for historical sends).
- **Remove the Landing Pages tab:**
  - Delete the `<TabsTrigger value="campus-pages">Landing Pages</TabsTrigger>` and its matching `<TabsContent value="campus-pages">…</TabsContent>` block (which renders `CampusPagesPanel`). Leave `CampusPagesPanel.tsx` in the repo untouched in case Lee wants it back.

### 2. `src/components/outreach/ApproveCampusModal.tsx` — simplify approval flow
- **Rename Step 1:** "Campus Details" → "Confirm Course Codes" (in the `steps` array, the `TabsTrigger`, and the dialog progress label).
- **Step 1 fields:** remove the Slug input entirely (keep `slug` value pass-through using existing `school.slug` so the save payload still includes it unchanged). Keep School Name (disabled), Course Codes, and Internal Notes.
- **Step 2 textbook labels:** update `FAMILIES`:
  - `intro_1` textbook → `"McGraw Hill — Financial and Managerial Accounting (Wild/Shaw)"`
  - `intro_2` textbook → `"McGraw Hill — Financial and Managerial Accounting (Wild/Shaw)"`
  - `intermediate_1` / `intermediate_2` unchanged.
- **Step 2:** remove the "Textbook / course notes" Label + Textarea. Drop `textbookNotes` state and stop sending `textbook_notes` in the save payload (internal notes from Step 1 are the single notes field).
- **Remove Color Review (Step 3):**
  - Drop the Colors tab trigger and `<TabsContent value="3">` block.
  - Remove `useSchoolColors` state, `step3Done`, and the `colors_reviewed` / `use_school_colors` fields from the save payload (leave DB columns untouched).
  - Renumber remaining steps so Landing Page Preview becomes Step 3. Update `steps` array, `TabsList` to `grid-cols-3`, and `TabsTrigger` values accordingly (`"1" Confirm Course Codes`, `"2" Textbook`, `"3" Preview`).
  - `canApprove = step1Done && step2Done && step3Done` (where step3Done is now the landing-page-reviewed checkbox).
  - In the preview URL, drop the `?colors=…` query param (always use default).

### Out of scope
- No DB migration; legacy columns (`use_school_colors`, `colors_reviewed`, `textbook_notes`, `slug`) remain on `campuses` but are no longer written by this modal.
- `CampusPagesPanel.tsx` left in repo, just unmounted.
- Follow-up template records and historical sends remain in the database.
