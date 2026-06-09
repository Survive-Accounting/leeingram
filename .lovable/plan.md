## Reorganize row actions on Campuses table

### Toolbar
- Remove the red **Import Leads** button next to the status dropdown.
- Remove the outline **Import** button.
- Keep `importOpen` state + `ImportLeadsDialog` mounted (triggered from row now).
- Toolbar ends with **Export CSV** + **Sync** dropdown (Lee only).

### Row Actions cell — vertical stack
Right-aligned, stacked top-to-bottom:
1. **Review** / **✓ Approved** — primary (existing behavior).
2. **⬇ Import Leads** — red `bg-[#CE1126]`. Disabled until approved, with tooltip "Approve the campus first". When enabled, opens `ImportLeadsDialog` pre-targeted to this campus.
3. **📊 View Metrics** — always disabled, ghost/outline, tooltip "Coming soon".
4. **↗** landing-page link — only rendered when approved.

### Breathing room
- Bump `<td>` vertical padding from `py-2` → `py-3.5`.
- Set a min-width on the Actions column so stacked buttons don't wrap.
- Header row stays compact.

### Wiring Import Leads to a single campus
- Add `focusCampusForImport(campusId)` helper that sets `lastFocusedCampusId` + opens `importOpen`.
- `ImportLeadsDialog` already reads `lastFocusedCampusId` — no dialog changes needed.

### Files
- `src/pages/ProfessorOutreach.tsx` (SchoolsPanel only)

### Out of scope
- Wiring View Metrics.
- Changing the import dialog internals.
- Moving Archive/Sync into the row.
