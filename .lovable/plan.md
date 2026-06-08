## Problem

1. **Course Codes column is empty.** `campuses.course_codes_json` is an *object* keyed by SA course slug (e.g. `intro-accounting-1`) with fields like `local_course_code: "ACCT 410x"`. The current `useSchools()` in `ProfessorOutreach.tsx` treats it as a string array, so nothing renders.
2. **Slug column** is shown in the Schools table and is not wanted.
3. **`/outreach/school/east-central-university` → "School not found"** because `OutreachSchoolLanding.tsx` queries the legacy `outreach_schools` table; the data lives in `campuses`.

## Changes

### `src/pages/ProfessorOutreach.tsx`
- In `useSchools()`, parse `course_codes_json` as an object: extract `local_course_code` for each of the 4 SA course slugs in fixed order (`intro-accounting-1`, `intro-accounting-2`, `intermediate-accounting-1`, `intermediate-accounting-2`), filter out empties. Result populates `course_codes: string[]` as before so the rest of the UI keeps working.
- Remove the Slug `<th>` and `<td>` from the Schools table (header + row in `SchoolsPanel`). Keep slug in the underlying data (still used by the school landing link and editor).
- Update the search filter to drop the `slug.includes` check (or keep — minor); update placeholder to "Search schools, course codes…".
- The edit modal's Slug field stays (admin still needs it).

### `src/pages/OutreachSchoolLanding.tsx`
- Switch the lookup from `outreach_schools` to `campuses`:
  - select `id, name, slug, course_codes_json, mascot, color_primary, color_secondary, color_tertiary`
  - reshape into the existing `School` interface: `school_name = name`, `course_codes` = array of `local_course_code` values (same extraction logic as above), `school_colors` = `[color_primary, color_secondary, color_tertiary].filter(Boolean)`.
- Waitlist insert continues to use `outreach_waitlist_signups` with `school_id = campuses.id` (column is untyped uuid, no FK problem expected — will verify on build).

### Notes
- No DB migration needed; the data exists.
- No edit to the AI enrichment edge function.
- Both files share the same extraction; I'll factor a small helper `extractCourseCodes(json)` inside each file (or a tiny shared util) — keeping it local to avoid scope creep.