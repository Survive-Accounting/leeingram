## 1. Pretty, SEO-friendly URLs for /ceq

Switch from UUIDs to readable slugs.

**New routes** (old UUID routes kept as redirects so existing links don't break):
```
/ceq/:courseSlug/ch:chapterNumber           e.g. /ceq/intro2/ch12
/ceq/:courseSlug/ch:chapterNumber/:assetSlug   for the CEQ creator
```

**Course slug map** (hard-coded — only 4 courses ever):
- `11111111…` → `intro1`
- `22222222…` → `intro2`
- `33333333…` → `ia1`
- `44444444…` → `ia2`

**Chapter** = `ch12` (just the number — chapter name in `<h1>` and `<title>` for SEO, not the URL — keeps URLs short and stable if names get renamed).

**Asset** = the source number lower-cased and slugified (`Ex 12-1` → `ex-12-1`).

**Backward compat:** old `/ceq/course/:uuid/chapter/:uuid` and `/ceq/create/:uuid` routes stay mounted and 301-redirect (client-side `<Navigate>`) to the new slug URLs.

### Future student-facing view

When this becomes student-facing, **no URL change needed** — same slug routes work. We add a `?view=student` (or a `/learn/...` mirror) and branch the UI inside the page component:
- `view=student` → hide Mark Core / Build CEQs admin tabs, show only published CEQs in a clean learner layout
- default → current admin workflow

This keeps SEO on one canonical URL and avoids splintering the route tree.

---

## 2. CEQ Mark Core — group toggles + screenshot modal

On `/ceq/:course/ch:chapter` (Mark Core tab):

**Collapsible group sections.** Each of the three groups becomes an accordion-style toggle, defaulting to collapsed except the first non-empty group:
- ▸ Brief Exercises / Quick Studies · 28
- ▸ Exercises · X
- ▸ Problems · X

Click header → expand/collapse. Group header shows count + how many are already marked core. State persisted in `localStorage` per chapter so Lee's last open/closed state sticks.

**Screenshot icon per row.** Add a small image icon (lucide `Image`) next to the star, between Star and source number. Behavior:
- If `teaching_assets.solution_screenshot_url` is set → icon is active (navy), click opens a modal showing the textbook screenshot.
- If empty → icon is muted/disabled with tooltip "No screenshot uploaded".

Modal: shadcn Dialog, just the image fitted into the viewport with the source number as title and a Close button. No editing in V1.

**Note:** only 1 of 2,531 assets currently has `solution_screenshot_url` populated. The icon will work the moment we (or a future uploader flow) populate that column. No new table needed — we reuse the existing field.

---

## 3. Fix source-number sort (12-1, 12-2, … 12-10)

Currently sorted alphabetically as strings → `12-1, 12-10, 12-11, … 12-2`.

Fix by sorting on a derived numeric key client-side in `useChapterAssets`:
- Parse `source_number` (e.g. `Ex 12-10A`) into `(prefix, chapterNum, problemNum, suffix)` and sort by `(prefix-group, chapterNum, problemNum, suffix)`.
- Prefix-group sorts already happen via grouping (BE/QS → EX → P), so the natural sort just needs to handle the trailing `12-N[A]?` segment as a real number.

This same sort is applied wherever source problems are listed.

---

## Files touched (no new tables, no schema changes)

- `src/App.tsx` — add new slug routes, keep UUID routes as redirects
- `src/ceq/slugs.ts` *(new)* — course/chapter/asset slug helpers
- `src/ceq/store.ts` — natural source-number sort in `useChapterAssets`; add lookups by slug
- `src/pages/ceq/CeqChapter.tsx` — read slug params, collapsible group sections, screenshot icon + modal, `view=student` branching stub
- `src/pages/ceq/CeqCreate.tsx` — accept slug param, update back-link to slug URL
- `src/pages/ceq/CeqDashboard.tsx` — emit slug links instead of UUID links

## Out of scope for this pass
- Uploading screenshots (separate flow — bucket already exists, no UI yet)
- Building the full student-facing variant (just the `?view=student` branch hook; visual design comes later)
- Renaming the existing `solution_screenshot_url` field