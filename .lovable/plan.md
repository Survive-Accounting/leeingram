# Add Leads Modal — Polish + Research Tool

Scope: `src/pages/ProfessorOutreach.tsx` only. No DB or schema changes.

## 1. Strong banner at top of modal

Inside `ImportLeadsDialog` `<DialogContent>`, immediately under `<DialogHeader>`, add a high-contrast amber callout:

> **Accounting only** — professors, lecturers, instructors, or TAs. Quality over quantity. Other lead types come later.

Style: `border-amber-500/50 bg-amber-50 text-amber-900` (dark-mode aware), `GraduationCap` icon on the left, semibold lead-in.

## 2. Research tool (faculty directory quick-links)

Inside `ManualEntryPanel`, directly under the campus selector row (line ~2715), render a compact "Research" strip that updates when `selectedCampusId` changes. Uses the resolved campus name (and `.edu` domain when available on the campus row).

Three outline buttons, each opens `https://www.google.com/search?q=...` in a new tab:

- **Faculty directory** — `"{Campus}" accounting faculty directory`
- **Department page** — `"{Campus}" accounting department professors site:.edu`
- **LinkedIn** — `site:linkedin.com/in "{Campus}" accounting professor`

Buttons are disabled until a campus is selected. Small helper text: `Open the school's faculty list, then paste names + emails below.`

## 3. Label cleanup

Change `Campus (all rows added under this campus)` → `Campus` on line 2700.

## Technical notes

- Reuse existing `Button`, `ExternalLink` (lucide) — both already imported elsewhere in the file.
- Campus name lookup: `assignedCampuses.find(c => c.id === selectedCampusId)?.name`.
- `encodeURIComponent` every query string; `target="_blank" rel="noopener noreferrer"`.
- No new components or files; all edits localized to `ImportLeadsDialog` + `ManualEntryPanel`.
