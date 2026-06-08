## Goal
Remove the standalone "Book Virtual Accounting Tutoring" section. Make Book Tutoring an inline toggle that reveals course pills directly under the hero CTAs, each pill opening the correct Square booking link in a new tab. Wire Read Reviews to scroll to the testimonials section.

## Changes

### 1. `src/lib/squareBookingLinks.ts` (new)
- Export the four Square URLs as constants (`INTRO_1`, `INTRO_2`, `INTERMEDIATE_1`, `INTERMEDIATE_2`).
- Export `getSquareLinkForCourseCode(code: string): string | null` that auto-infers level from the numeric portion of the code:
  - Extract first integer found in the code.
  - Map by hundreds digit (or first digit of 3-digit / 4-digit number):
    - `1xx` or `2xxx` ending in `1` → Intro 1
    - `2xx` → Intro 2
    - `3xx` → Intermediate 1
    - `4xx` → Intermediate 2
  - More precise rule: take the last 3 digits, then bucket by first digit (1→Intro1, 2→Intro2, 3→Int1, 4→Int2). Handles ACCY 201/202/303/304, ACC 2301/2302/3311/3312, ACCT 201/202/301/302, etc.
  - Return null if no match (button still opens generic Square location URL as fallback).

### 2. `src/components/campus/BookVirtualTutoring.tsx` → repurpose as `BookTutoringPills`
- Strip the section wrapper, headline, subheadline, dropdown, and Square placeholder.
- Component renders only the pills row (course code pills + "Not seeing your course?" pill) with a smooth height/opacity transition (CSS max-height + opacity, ~200ms).
- Controlled by `open` prop from parent so the hero button toggles it.
- Pill click → `window.open(getSquareLinkForCourseCode(code) ?? FALLBACK, "_blank", "noopener")`.
- "Not seeing your course?" → calls `onNotSeeingCourse` (existing prefill scroll behavior preserved).
- Keep `forwardRef` exposing `scrollIntoViewAndPrompt` only if still needed; otherwise remove (parent now owns open state).

### 3. `src/pages/CampusTemplatePage.tsx`
- Replace portal-after-hero injection of the full section with a portal that mounts the pills strip directly beneath the hero button row (target a stable selector inside the hero, or mount as a sibling immediately after hero with minimal vertical spacing).
- Hold `pillsOpen` state on the page. Hero click handler:
  - "Book Tutoring" → toggle `pillsOpen` (open if closed, close if open).
  - "Read Reviews" → smooth scroll to the testimonials/"From students who studied with Lee" section. Identify that section in `StagingLandingPage` and add a stable id (`id="student-reviews"`) if not present; scroll via `document.getElementById("student-reviews")?.scrollIntoView({ behavior: "smooth" })`.
- Remove the auto-prompt-on-Book-Tutoring scroll behavior (no longer scrolls; pills appear in place).

### 4. `src/pages/StagingLandingPage.tsx` (light touch)
- Locate the testimonials section ("From students who studied with Lee") and add `id="student-reviews"` to its outer element so Read Reviews can target it. No visual changes.

## Out of scope
- Hero copy, layout, contact form, admin preview bar, schools/leads workflow.
- No DB changes; course-code → Square mapping is pure client logic.

## Verification
- Open `/school/:slug` in preview, click Book Tutoring → pills slide in under buttons; click again → collapse.
- Click each pill → new tab opens correct Square URL.
- Click Read Reviews → page scrolls smoothly to testimonials.
- Verify on `/template` (defaults: ACCY 201/202/303/304) all four map correctly.
