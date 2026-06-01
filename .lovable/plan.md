## Goal

Slim down `/` (StagingLandingPage), gate the laptop study tools by admin role, add a "Common Exam Questions" waitlist card visible to everyone, add an admin-only "Coming Later" section, and simplify the bottom contact form.

## Assumptions (please confirm)

- "Admin" = the `useIsStaff()` hook already in the codebase (admins + VAs). Used for all the admin-only logic below.
- Non-admin handling of Journal Entry Helper: **completely hidden** (not even greyed out). Admins still see it as a clickable, fully-functional card alongside Homework Problem Helper.
- "Common Exam Questions" card sits next to Homework Problem Helper in the main tool grid (visible to everyone). It is a coming-soon card with a "Join Waitlist for 20% off" button instead of "Open Helper". TikTok-style video tutorials are described in the card copy only — no actual video player yet.
- Waitlist email storage: insert into a new `exam_questions_waitlist` table (email, created_at, source) and fire a notification email to lee@survivestudios.com via the existing `send-contact-notification` edge function (with a `subject` like "New Common Exam Questions waitlist signup").

## Changes

### 1. Hero copy (`StagingHero.tsx`)
- Replace the headline/subhead area with:
  - H1: "Help build the best way to cram for accounting exams."
  - Sub: "Try Survive Accounting for free. Paid exam prep content coming soon."
- Keep CTA buttons as-is.

### 2. Remove the red "Free Beta / Your exam is coming up" section
- In `StagingLandingPage.tsx`, remove the `<StagingFinalCtaSection />` render and the navy→red gradient bridge above it.

### 3. Reorder sections on the landing page
New order:
1. Navbar
2. Hero
3. SocialProofStrip
4. LandingStudyPreviewerSection (laptop)
5. StagingTestimonialsSection
6. **WelcomeVideoSection** ("A quick hello from Lee") — moved here from above the laptop
7. ContactForm (simplified)
8. Footer

### 4. Laptop study tools — role-gated (`StudyPreviewer.tsx` + `RetroTerminalFrame.tsx`)
- Pass `isAdmin` (from `useIsStaff`) into `StudyPreviewer`, forward into `RetroTerminalFrame` as a new prop.
- TERMINAL_TOOLS becomes dynamic:
  - Everyone: **Homework Problem Helper** — CTA label changes from "Open helper" to a **"BETA"** badge/pill style at the bottom-right of the card (replacing the "Open helper ▸" line).
  - Everyone: new **Common Exam Questions** card — copy: "TikTok-style video tutorials of what you'll see on exams." Bottom CTA = "Join Waitlist for 20% off ▸". Clicking opens the new waitlist modal (does not open a tool iframe).
  - Admins only: **Journal Entry Helper** card, fully clickable, normal CTA. (Hidden entirely for non-admins.)
- RetroTerminalFrame: add a `ctaVariant?: "default" | "beta-badge"` per-tool so the Homework Helper card renders a small "BETA" pill instead of the "▸" arrow line, while everything else keeps the existing footer cue.
- Card click handler in `StudyPreviewer` already supports tool keys; add `common-exam` key that opens the waitlist modal instead of an iframe.

### 5. Admin-only "Coming Later" section (bottom of the laptop screen)
- Replace the existing "MORE STUDY TOOLS ARE COMING / Share Feedback" strip with admin-gated rendering inside `RetroTerminalFrame`:
  - Non-admin: hide the strip entirely.
  - Admin: render a labeled "COMING LATER" block listing four read-only chips:
    - Practice Exams & Quizzes
    - Journal Entry Helper
    - Concepts to Know
    - Get 1on1 Tutoring
  - Keep the existing phosphor/dashed styling consistent with the terminal.
- Note: `JEHelperPanel.tsx` also has a "Share Feedback" button — leave that one alone (it's inside the JE tool, not the laptop chrome).

### 6. Waitlist modal + backend
- New component `CommonExamQuestionsWaitlistModal.tsx` (dashboard folder): minimal modal — title, one short sentence, email input, "Join Waitlist" button, success state.
- New migration: `exam_questions_waitlist` table (id, email, source, created_at) with GRANT INSERT to `anon` + `authenticated` and `SELECT` to authenticated only, plus appropriate RLS (allow public insert, no public select).
- On submit: insert row, then invoke `send-contact-notification` with `{ name: "Waitlist signup", email, subject: "Common Exam Questions waitlist", message: "New waitlist signup for Common Exam Questions / 20% off." }`. (No new edge function needed — reuses the existing Resend pipeline that already emails Lee.)

### 7. Contact form simplification (`ContactForm.tsx`)
- Header copy: "Get in touch with Lee" (replace "Stuck, confused, or have an idea? Send it to Lee.").
- Remove the subject dropdown entirely (and the `SUBJECTS` constant). Send `subject: "Message from landing page"` to the edge function so notifications still work.
- Left column copy: "I personally read and reply to all messages." (Replace whatever is there now — confirm by reading lines 80–204 during build.)
- Keep name / email / message fields and submit button. Button label: "Send Lee a message".

## Out of scope
- No changes to GetAccess.tsx, CourseLanding.tsx, StudentDashboard.tsx, or any other page that mentions "Free Beta" / "Your exam is coming up" — only `/` (StagingLandingPage) is being slimmed.
- No actual TikTok video player — only the card + waitlist flow.
- No new admin tools UI; the bottom "Coming Later" block is read-only chips.

## Files touched
- `src/pages/StagingLandingPage.tsx` (reorder, remove final CTA)
- `src/components/landing/StagingHero.tsx` (copy)
- `src/components/landing/ContactForm.tsx` (simplify)
- `src/components/study-previewer/StudyPreviewer.tsx` (role-aware tool list, waitlist click)
- `src/components/study-previewer/RetroTerminalFrame.tsx` (BETA badge variant, admin-only Coming Later block)
- `src/components/dashboard/CommonExamQuestionsWaitlistModal.tsx` (new)
- Supabase migration: `exam_questions_waitlist` table + RLS + GRANTs
