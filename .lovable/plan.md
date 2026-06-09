## Goal
A campus with one or more courses marked "Different Textbook" should still be **approved** — not flagged as Needs Fix. Per-course textbook status simply changes the booking CTA (booking link vs. "Join Waitlist" email field) downstream.

## Changes (single file: `src/components/outreach/ApproveCampusModal.tsx`)

1. **`approve` mutation (lines 242–276)** — remove the `different_textbook` branch. Always set:
   - `approval_status = "approved"`
   - `approved_at`, `approved_by`
   - `ready_for_outreach = true`
   - Still persist `textbook_status` and `course_family_status_json` so downstream booking logic can decide per course.
   - Success toast: always "Campus approved & ready for outreach".

2. **Footer button (line 614)** — always read "Approve Campus" (drop the "Save as Needs Fix" variant).

3. **Warning banner on Step 2 (lines 560–568)** — replace the amber "will flag Needs Fix" message with a neutral info note: "Courses marked 'Different Textbook' will show a 'Join Waitlist' email capture instead of a booking link. Campus will still be approved."

## Out of scope
- Booking link vs. waitlist rendering on the public side (already keyed off per-course `course_family_status_json` / `textbook_status`; no change requested here).
- Any DB schema / migration changes.
