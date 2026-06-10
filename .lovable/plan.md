## Goal
Rework the schedule navigator at the top of `/outreach` from a rolling 7-day strip into a fixed **Monday–Sunday week** view, with clear roles for each day of the week.

## Changes (single file: `src/pages/ProfessorOutreach.tsx`, `ScheduleDateNavigator`)

### 1. Header
- Replace "Today / Wednesday, June 10, 2026" centered label with a left-aligned **"Week of Mon Jun 10"** title (Monday of the displayed week).
- Keep small secondary line: today's date + "Jump to today" pill when off the current week.
- Left/right chevrons advance the view by **a full week** (not a single day).

### 2. Week grid (fixed Mon → Sun)
Always render the seven days of the displayed week in **Mon, Tue, Wed, Thu, Fri, Sat, Sun** order (no more rolling window). Each cell behavior:

| Day | Visual | Click |
|---|---|---|
| **Mon** | Subtle background, **diagonal "Meet on Discord" label** (`-rotate-12`, muted indigo text), no campus count badge | Disabled (non-selectable) |
| **Tue–Sat** | Highlighted as marketing days — light brand-red wash (`bg-[#CE1126]/5`), red top border accent, normal day number + campus count badge | Selectable, selecting sets `selectedDate` to that ISO |
| **Sun** | Greyed out (`opacity-40`, muted bg), "Off" label in place of count | Disabled |

Selected day keeps current navy treatment (`border-[#14213D]/70 bg-[#14213D]/5`).

### 3. Data & guards
- Compute Monday of the displayed week via existing date helpers (add a small `mondayOfISO` helper using `startOfWeek(..., { weekStartsOn: 1 })` and the local `fmtDateOnly` pattern).
- Keep `useKingWeekCounts(weekStart, weekEnd)` query, just pass Mon–Sun bounds.
- If `selectedDate` falls on Mon or Sun, auto-shift to the nearest Tue–Sat in that week on first render so the rest of the page stays in sync.
- Prev/Next: `addDaysISO(currentMonday, -7 | +7)`; "Jump to today" snaps to today's Monday and selects today (or nearest marketing day).

### 4. Out of scope
- No changes to `DueTodayChecklist`, lead lists, queue, or DB schema.
- No backend / RLS changes.
- Numbering like "Week 1 / 2 / 3" intentionally skipped per your answer — using "Week of Mon Jun 10".

## Technical notes
- All styling stays in semantic tokens + the existing `#14213D` / `#CE1126` brand colors already used in this file.
- Diagonal Discord label uses Tailwind `rotate-[-12deg]` + `text-[10px] font-semibold uppercase tracking-wider` inside the Monday cell, centered.
- Day cells become `<div>` (not `<button>`) when disabled, with `aria-disabled` and `cursor-not-allowed`, so a11y stays correct.