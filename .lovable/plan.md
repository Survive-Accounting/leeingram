Plan:

1. Fix the template editor reverting while typing
- Replace the current state reset logic in `TemplateFormDialog` with a proper effect that only reloads form values when the dialog opens or a different template is selected.
- This should stop the body/subject fields from snapping back to the saved placeholder while you type.

2. Simplify merge tag guidance and syntax
- Remove the long helper text from the dialog.
- Show only two supported variables:
  - `{first name}`
  - `{surviveaccounting.com}` — campus landing page when available, fallback otherwise.
- Update preview/send rendering to support the new variables while preserving existing `[First Name]` and `[SurviveAccounting.com]` so old templates do not break.
- Remove `[Booking Link]` from the UI guidance.

3. Add editable template “versions”
- Add version rows for the Initial Email:
  - Default
  - If PhD
  - If only Intro 1 textbook match
  - If only Intro 2 textbook match
  - If only Intermediate textbook match
  - If only Intermediate 2 textbook match
- Show these as selectable/editable version cards or a compact list under Email Templates.
- Each version can have its own subject/body/active/locked settings.

4. Wire version selection for sending and previews
- Use lead/campus data to pick the best active version:
  - PhD lead wins first.
  - Otherwise choose the matching single course-family textbook version when the campus only has that match.
  - Otherwise fall back to Default.
- Keep the existing send flow intact; the active selected version is what gets merged and sent.

5. Database + backend support
- Add a migration to store a `variant` on `outreach_email_templates`, with grants/RLS preserved.
- Update the send email function to select the right active template variant using lead `is_phd` and campus course-family textbook status.
- Seed/backfill existing templates as the `default` variant so current sending keeps working.

Technical notes:
- Files likely changed: `src/pages/ProfessorOutreach.tsx`, `supabase/functions/outreach-send-email/index.ts`, one new migration.
- I’ll deploy the changed email function after implementation so sends use the new variable + version logic.