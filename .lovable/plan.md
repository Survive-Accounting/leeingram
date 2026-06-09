## SEC Conference Tagging for Outreach Campuses

### Audit: SEC schools (16 members)

Currently in DB (6):
- University of Alabama
- University of Florida
- University of Georgia
- Louisiana State University (LSU)
- University of Mississippi (Ole Miss)
- Texas A&M University

Missing — will be inserted (10):
- University of Arkansas (AR)
- Auburn University (AL)
- University of Kentucky (KY)
- Mississippi State University (MS)
- University of Missouri (MO)
- University of Oklahoma (OK) — joined 2024
- University of South Carolina (SC) — main Columbia campus
- University of Tennessee, Knoxville (TN)
- University of Texas at Austin (TX) — joined 2024
- Vanderbilt University (TN)

### Schema change

Add a boolean column `is_sec` to `public.campuses` (default `false`). Simple, indexable, and easy to extend later if we add other conferences (Big Ten, ACC, etc.) the same way.

### Data updates

1. Set `is_sec = true` on the 6 existing SEC campuses.
2. Insert the 10 missing SEC campuses with minimum required fields (`name`, `slug`, `state`, `country`, `is_sec = true`). They will appear in the Campuses table immediately with no course codes — King can then research them inline using the editor you already added.

### UI changes — `src/pages/ProfessorOutreach.tsx` Campuses tab

1. Extend the `School` type and the `useSchools` query to include `is_sec`.
2. Add a 🏈 badge next to the campus name in the Campuses table for any row where `is_sec` is true (small inline emoji + `SEC` text tooltip, keeps the column compact).
3. Add a new filter control in the toolbar row (next to "Assigned only"):
   - Checkbox labeled **"SEC only"**.
   - When checked, filter list to `is_sec === true`.
4. Update the counter so "X of Y" reflects the SEC-only filter when active.

### Out of scope

- No changes to the approval modal, course codes flow, or any other tab.
- Not adding other conferences yet — easy follow-up by adding more boolean flags or a `conferences text[]` column later.

### Final state

King will see a 🏈 badge next to all 16 SEC schools, can toggle "SEC only" to focus on them, and will have 10 newly-added rows ready to research course codes inline.
