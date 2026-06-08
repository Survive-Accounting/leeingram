# Fix Outreach School Landing Pages + Backfill Course Codes

## Problem

1. `/outreach/school/:slug` currently renders a stripped-down custom page (small red header + waitlist form) instead of the full marketing layout from `/template` (eyebrow bar, course-code pills, hero, school colors, full StagingLandingPage content).
2. In the Schools tab, the "Course Codes" column is empty for almost every school: **390 of 445 campuses** have `course_codes_json = '{}'`. Only 55 have populated AI-generated codes from the prior enrichment run.

## Plan

### 1. Make `/outreach/school/:slug` render like `/template`

Rewrite `src/pages/OutreachSchoolLanding.tsx` so it loads a row from `campuses` and renders `CampusTemplatePage`'s layout (eyebrow bar + course-code pills + `StagingLandingPage` + hero glow + book-tutoring pills), instead of the custom mini-form.

Implementation:
- Refactor `CampusTemplatePage` so the inner render is split into a presentational component, e.g. `CampusTemplateView({ page })`, that takes a `CampusPageRow`-shaped object. The existing route `/template` and `/template/:slug` keep their current data source (`campus_landing_pages` / `DEFAULTS`). The outreach route uses the same view but maps its data from `campuses`.
- `OutreachSchoolLanding` queries `campuses` by `slug` and maps to the shared shape:
  - `school_name` ← `name`
  - `course_codes` ← extracted from `course_codes_json` (reuse current ordered extraction: intro1, intro2, intermediate1, intermediate2, then remainder)
  - `primary_color` ← `color_primary`, `secondary_color` ← `color_secondary`
  - `use_school_colors` ← `use_school_colors` (already in `campuses` per the approval migration)
  - `status` ← `approval_status === 'approved' ? 'approved' : 'needs_review'`
  - `color_review_status` ← `'approved'` when `use_school_colors === true`, else `'pending'`
  - `fallback_to_default_colors` ← `true`
- Honors `?colors=default` and `?colors=force` exactly like `/template` so the approval modal's preview buttons keep working.
- "School not found" only when the slug truly doesn't exist in `campuses`.

The custom waitlist form is dropped; the StagingLandingPage already has its own contact form (`#contact-form`) which the pills scroll to.

### 2. Backfill course codes for the 390 empty campuses

Add a one-click bulk action in the Schools tab of `ProfessorOutreach.tsx`:

- New button in the Schools tab toolbar: **"Generate Missing Course Codes"** with a count badge (e.g. "390 missing").
- On click: gather all campuses where `course_codes_json` is `{}` or null, then call the existing `campus-ai-enrichment` edge function in batches (e.g. 10 campus_ids per invocation) with a small progress toast. This is the same function `CampusMarketingDashboard` already uses.
- After completion, re-fetch the Schools list so the Course Codes column populates.
- Single school re-run: add a small "Generate" link in the Course Codes cell when it's empty, calling the same function with one `campus_id`.

No schema changes are needed — `course_codes_json` already exists and the edge function already writes to it.

### Out of scope

- Editing the StagingLandingPage content
- Changing the approval workflow
- Re-running enrichment on campuses that already have codes (only fills empties)

## Technical details

Files to change:
- `src/pages/CampusTemplatePage.tsx` — extract presentational `CampusTemplateView` (no behavior change for `/template`)
- `src/pages/OutreachSchoolLanding.tsx` — replace body with `CampusTemplateView` driven by a `campuses` row mapped to `CampusPageRow`
- `src/pages/ProfessorOutreach.tsx` — Schools tab: add bulk "Generate Missing Course Codes" button + per-row "Generate" affordance, both invoking `supabase.functions.invoke("campus-ai-enrichment", { body: { campus_ids: [...] } })` in batches of 10, then refetch
