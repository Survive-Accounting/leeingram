## Schema (migration on `campuses`)

Add columns:
- `approval_status` text, default `'not_reviewed'`, check in (`not_reviewed`, `needs_review`, `approved`, `needs_fix`)
- `course_codes_reviewed` boolean, default false
- `course_code_notes` text
- `textbook_status` text, default `'not_checked'`, check in (`same_textbook_confirmed`, `different_textbook`, `textbook_not_viewable`, `not_checked`)
- `textbook_notes` text
- `colors_reviewed` boolean, default false
- `use_school_colors` boolean (nullable — null = no choice made)
- `landing_page_reviewed` boolean, default false
- `approved_by` text (email)
- `approved_at` timestamptz
- `review_notes` text
- `ready_for_outreach` boolean, default false (set true when approved)

Reuse existing `color_primary/secondary/tertiary` and `slug`/`course_codes_json` for the rest.

## Schools tab cleanup (`src/pages/ProfessorOutreach.tsx` → `SchoolsPanel`)

- Remove columns: **Emails Sent**, **Waitlist**
- Remove **Edit** and **Approve** action buttons
- Replace with a single **Review** button per row that opens the new Approve Campus modal
- Add an **Approval** column showing a status badge (Not Reviewed / Needs Review / Approved / Needs Fix)
- Keep: School, Course Codes, Landing Page status, Preview link, Review button

## New modal: `ApproveCampusModal`

File: `src/components/outreach/ApproveCampusModal.tsx`. Sections:

1. **Campus Details** — read-only School Name + Landing Page URL (`/outreach/school/:slug`); editable Slug, Course Codes (comma-separated), Internal Notes (`review_notes`)
2. **Landing Page Preview** — two buttons opening new tabs:
   - `Preview with School Colors` → `/outreach/school/:slug?colors=school`
   - `Preview with Default Survive Colors` → `/outreach/school/:slug?colors=default`
   - Radio: **Use School Colors** (Yes / No → sets `use_school_colors`, `colors_reviewed=true`)
3. **Course Code Review** — checkbox "I reviewed the course codes and they appear accurate" → `course_codes_reviewed`; optional `course_code_notes`
4. **Textbook Review** — dropdown (4 options) → `textbook_status`; `textbook_notes` textarea. If `different_textbook`, notes required. If `not_checked`, approval disabled.
5. **Landing Page Review** — checkbox "I reviewed the landing page and it looks ready" → `landing_page_reviewed`
6. **Final Approval** — Approve button enabled only when: `course_codes_reviewed && landing_page_reviewed && textbook_status in {same_textbook_confirmed, textbook_not_viewable} && use_school_colors !== null`.

On save (Approve):
- If `textbook_status === 'different_textbook'` → set `approval_status='needs_fix'`, `ready_for_outreach=false`, show warning banner inline.
- Else → set `approval_status='approved'`, `approved_at=now()`, `approved_by={current user email}`, `ready_for_outreach=true`.
- Always persist all field edits (slug, course_codes_json rebuilt from comma list preserving any non-edited keys is risky → write codes as a simple array `["ACC 200", ...]`; both extractors already handle string arrays).
- Also allow plain **Save Progress** (no-status-change) so King can stop mid-review.

`OutreachSchoolLanding.tsx` reads `?colors=default` query param → ignore `school_colors`, use brand navy `#14213D`.

## Ready-to-Send gating

Update `LeadsPanel` (and any "Ready to Send" computation) so a lead is Ready only when: valid email + lead status `not_sent` + school `approval_status === 'approved'` + email template active. Filter out leads whose campus is not approved; surface a small "Campus not approved" badge instead of Send action.

## Approved by

Pull current user email from `useAuth()` (or supabase `auth.getUser()`); store as text.

## Out of scope (per request)

- No surveys/ratings
- No email-template edits
- No analytics changes