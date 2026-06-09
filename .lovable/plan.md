# Refresh the Book Tutoring pills panel

Scope is limited to the pills component plus a tiny wiring change in `CampusTemplatePage.tsx`. No DB or schema changes.

## 1. Pass school colors into the component
**`src/pages/CampusTemplatePage.tsx`**
- Add `primaryColor={page.primary_color}` and `secondaryColor={page.secondary_color}` props on `<BookTutoringPills />`.
- Remove the `setPillsOpen(true)` line in the "book tutoring" click handler — keep only the smooth scroll to `[data-campus-pills-slot]`. The panel is always rendered open now, so the click just scrolls.
- Keep `open` prop hardcoded `true` (or drop the gating — see below).

## 2. Redesign `src/components/campus/BookTutoringPills.tsx`

### Props
- Add `primaryColor?: string | null` and `secondaryColor?: string | null`.
- Compute a safe fallback to NAVY/RED when either is missing.
- Resolve "darker" color by comparing perceived luminance of the two school colors → use the darker one for the active pill background.

### Always open
- Remove the max-height/opacity collapse animation. Always render the inner content. Drop the `open`-driven `useEffect` and `maxHeight` state (or accept `open` but ignore it).
- Keep `data-campus-pills-slot` attribute on the outer wrapper (it lives on the portal mount in `StagingLandingPage`, so confirm — if it's on the mount node, no change needed here).

### "Supporting students at [school]" header
- Promote from small chip to a header-style line above "Select Your Course":
  - Font: Inter, 22–24px, weight 700, color NAVY, centered.
  - Keep the small graduation-cap glyph inline at left.
  - Wrap it in a pill container with:
    - Background: `#FFFFFF`.
    - Border: `1.5px solid ${secondary}` (lighter school color).
    - Box-shadow stack using both school colors for a subtle dual-tone glow, e.g.
      `0 0 0 4px ${primary}14, 0 8px 24px -12px ${primary}55, 0 4px 14px -8px ${secondary}66`.
    - Padding ~`12px 22px`, radius 999.
- Add ~28–32px vertical whitespace between this header pill and "Select Your Course".

### Course code pills
- When `active`, set background and border to the **darker** school color (computed above), text white. Inactive state unchanged (navy outline, white bg).
- Hover state uses the darker school color at low opacity for bg/border.

### Replace the booking panel
When a course is selected, render an **email-gate card** instead of the current "Book Tutoring" button:
- Heading: the selected course code (existing styling).
- Subhead (only when not family-labels mode): family label (existing).
- New copy below: **"Enter your email to view availability"** (Inter, 14px, NAVY, weight 600, centered).
- Email `<input type="email">` with NAVY border, focus ring in primary school color, placeholder `you@school.edu`.
- Submit button labeled **"View availability →"**, filled with the darker school color, white text. Disabled until input is non-empty.
- On submit:
  1. Trim + validate with a simple regex (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`). Show inline error "Please enter a valid email." on fail.
  2. Resolve booking URL via existing `getSquareLinkForCourseCode(code) ?? SQUARE_FALLBACK_URL` (use the same code mapping currently passed to `handleBook`, including the `useFamilyLabels` DEFAULT_CODES fallback).
  3. `window.location.href = url` (full redirect — student lands on Square page). No tracking/DB write in this pass.
- Remove the existing "Book Tutoring" red button + `handleBook` flow.

### Cleanup
- Remove unused `open`/`maxHeight` plumbing if fully dropped.
- Keep the "Not seeing your course?" link unchanged.

## Out of scope
- No DB writes for captured emails (can be added later if Lee wants a lead capture).
- No changes to `CampusPagesPanel`, approval modal, or other surfaces.
- Color contrast: we trust approved school colors (already vetted via `schoolColorSafety`); no additional contrast check added here.
