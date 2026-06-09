## Goal

Turn `outreach_va_campus_assignments` from a flat "VA owns campus X" list into a **day-scoped weekly schedule**: Lee assigns a campus to a VA for a specific date. The VA's dashboard then only shows today's campuses. Prefill this week (Tue Jun 9 → Fri Jun 12, 2026) with the 20 campuses we agreed on.

## Schema change (one migration)

`outreach_va_campus_assignments`
- Add `assigned_for_date date` (nullable for back-compat; new rows always set it).
- Add `notes text` (optional per-day note Lee can leave for the VA, e.g. "10 profs, focus on intermediate").
- Drop `UNIQUE (va_account_id, campus_id)`; replace with `UNIQUE (va_account_id, campus_id, assigned_for_date)` so the same campus can be re-assigned on a different week.
- Index on `(va_account_id, assigned_for_date)` for the VA dashboard query.

No RLS change — existing "Lee manages all" + "VAs can view their own" cover it.

## UI: new Schedule tab in `ProfessorOutreach.tsx`

Add a tab next to **Leads / Schools / Send Emails** called **Schedule** (Lee only — King sees the existing single-campus view).

Layout: week picker at top (defaults to current ISO week), then a 4-column grid Tue / Wed / Thu / Fri. Each column = a sortable list of campus cards, header shows `(N campuses · ~N×10 emails)`.

```text
Week of Jun 9, 2026   ◀ Prev   Today   Next ▶     [Add campus] [Clear week]

┌── Tue Jun 9 ──┐ ┌── Wed Jun 10 ─┐ ┌── Thu Jun 11 ─┐ ┌── Fri Jun 12 ─┐
│ VA: King ▾    │ │ VA: King ▾    │ │ VA: King ▾    │ │ VA: King ▾    │
│ • Park Univ × │ │ • UT Arlington│ │ • Hawaii Pac  │ │ • Dallas Bapt │
│ • UCLA      × │ │ • UT Dallas   │ │ • UMN         │ │ • Lone Star   │
│ • Texas A&M   │ │ • UT Austin   │ │ • Penn State  │ │ • Casper      │
│ • USF         │ │ • Texas State │ │ • FAU         │ │ • UMN System  │
│ • Wisconsin   │ │ • Sam Houston │ │ • Stephen F.A.│ │ • + overflow  │
└───────────────┘ └───────────────┘ └───────────────┘ └───────────────┘
```

Interactions:
- Per-column **VA dropdown** (defaults to King; supports future multi-VA).
- Per-column **+ Add campus** opens a searchable campus picker (same `campuses` query as the existing assignment modal).
- Each card has an **×** to unassign, and a small note pencil for the per-day note.
- Drag a card between columns to move it to a different day.
- "Clear week" wipes all rows for the visible week (with confirm).
- "Copy to next week" duplicates the visible week's assignments forward 7 days.

Each card shows: campus name, state badge, tier pill, and `~N leads pending` (count of `outreach_leads` rows where `school_id` resolves to this campus's slug and `sent_at IS NULL`).

## VA dashboard change

Wherever King currently sees her assigned campuses (the existing read in `useOutreachRole` flow), filter to `assigned_for_date = (now() AT TIME ZONE 'America/Chicago')::date`. Show a small "Today's campuses" header. If empty, render: *"No campuses assigned for today. Check back tomorrow or ping Lee on Slack."*

Past-date assignments are kept (history) but hidden from the VA's working view.

## Prefill this week

Run a one-shot insert (Supabase insert tool, not migration — it's data, not schema). Locate King's `va_account_id` and each campus's `id` by slug, then insert 20 rows with `assigned_for_date` and `assigned_by_email='lee@surviveaccounting.com'`.

Week of Jun 9, 2026:

```text
Tue 2026-06-09  park-university, university-of-california-los-angeles, texas-aandm-university, university-of-south-florida, university-of-wisconsinmadison
Wed 2026-06-10  the-university-of-texas-at-arlington, the-university-of-texas-at-dallas, the-university-of-texas-at-austin, texas-state-university, sam-houston-state-university
Thu 2026-06-11  hawaii-pacific-university, university-of-minnesota, pennsylvania-state-university, florida-atlantic-university, stephen-f-austin-state-university
Fri 2026-06-12  dallas-baptist-university, lone-star-college, casper-college, university-of-minnesota-system, [overflow TBD]
```

If any slug isn't in `campuses`, that row is skipped and Lee gets a console warning listing the misses so he can resolve manually.

## Files touched

- New migration: column adds + unique constraint swap + index.
- `src/pages/ProfessorOutreach.tsx`: new Schedule tab, gated by `useOutreachRole().isLee`.
- New `src/components/outreach/ScheduleWeekGrid.tsx` (4-column day grid + card list).
- New `src/components/outreach/ScheduleCampusPicker.tsx` (searchable campus search reused from the assignment modal).
- VA dashboard read site (existing component that lists campuses for King): add today-filter.
- Supabase insert call to prefill the 20 rows.

## Out of scope

- Multi-VA load balancing (UI supports the dropdown, but only King exists today).
- Per-day email cap enforcement (still relies on the existing global 50/day cap in `outreach-send-email`).
- Reporting on completion-vs-assigned by day — surface that in a later iteration once we have data.
