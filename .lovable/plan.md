## Goal

Reframe Stage 1 so reviewing a resource → growing the bank is the core loop. The bank (teaching blocks) is the asset; resources are the input.

## Renames

- Stepper step 1 label: **"1. Teaching Resources" → "1. Resource Bank"**
- Section A header above the three resource accordions: **"Source Resources" → "Teaching Resources"**
- Section B becomes a collapsible toggle titled **"Resource Bank"** (replaces the current always-visible "Teaching Blocks" section)

## New Stage 1 layout

```
[ Stepper: 1. Resource Bank | 2. Build CEQs | 3. Film CEQs ]

── Teaching Resources ───────────────────────────
  ▸ Textbook Problems        (n problems · n core)
  ▸ Upload Tutoring Notes    (n notes)
  ▸ Upload Past Videos       (coming soon)

── Resource Bank ▾ ──────────────────────────────
  (collapsible header; closed by default. Shows
   summary counts in the header even when closed:
   "12 blocks · 3 formulas · 4 concepts · …")

  When open → the existing 6-card teaching-blocks
  grid (Journal Entries, T-Accounts, Formulas,
  Concepts, Real World, Common Mistakes) with
  count badges, list of items, edit/delete.
```

## "Add to Bank" action — the key UX

Each reviewable resource row in **Teaching Resources** gets a primary **+ Add to Bank** button:

- **Textbook Problems** — button appears on each asset row **only when that asset is marked Core**. Non-core rows show the existing Mark Core star only; once toggled core, the "+ Add to Bank" button becomes available.
- **Uploaded Tutoring Notes** — button on each uploaded PDF row (next to View / Delete).
- **Past Videos** — button rendered but disabled with "Coming soon" tooltip (matches existing placeholder treatment).

Clicking **+ Add to Bank** opens a small modal:

```
Add to Bank — [resource label, e.g. IA2_CH13_BE001_A or notes file name]

Block type:  [ Journal Entry ▾ ]   ← dropdown of 6 types
                                     (JE + T-Account disabled w/ "Coming soon")
Title (optional)
Body (required, multiline)

[ Cancel ]   [ Add to Bank ]
```

On save: create a `ceq_teaching_blocks` row with `chapter_id`, `block_type`, `title`, `body`, and `source_asset_id` populated (for textbook problems). For tutoring notes we need a `source_note_id` reference — see Technical details.

After save: toast "Added to bank", modal closes, the Resource Bank header count updates live.

## Resource Bank section (collapsible)

- Header: chevron + "Resource Bank" + summary chip (`{totalBlocks} blocks`). Tiny per-type counts to the right (e.g. `JE 0 · TA 0 · F 3 · C 4 · RW 1 · CM 2`).
- Closed by default; persisted open/closed state in `localStorage` (`ceq-bank-open:${chapterId}`).
- When open: render the existing `<CeqTeachingBlocks/>` grid unchanged (view + tag + edit + delete in place). Tagging here will be expanded in a later round — for now only the existing edit/delete already in the grid.

## Stage 2 / Stage 3

Unchanged. Stage 2 dictation continues to pull all chapter teaching blocks as grounding (already wired).

## Technical details

### DB migration (small additive change)

Add an optional reference from a teaching block back to a tutoring note, so blocks created from notes carry provenance the same way `source_asset_id` does for textbook problems:

```sql
ALTER TABLE public.ceq_teaching_blocks
  ADD COLUMN source_note_id uuid
  REFERENCES public.ceq_tutoring_notes(id) ON DELETE SET NULL;

CREATE INDEX ON public.ceq_teaching_blocks(source_note_id);
```

No grants/policies change — existing table grants and RLS cover the new column.

### Frontend

- `src/ceq/teachingBlocks.ts` — extend `TeachingBlock` type + `useCreateBlock` payload with optional `source_note_id`.
- New component `src/ceq/AddToBankButton.tsx` — button + dialog. Props: `chapterId`, `sourceAssetId?`, `sourceNoteId?`, `resourceLabel`, `disabled?`. Internally uses `useCreateBlock`. Block-type dropdown reuses the same 6 types from `CeqTeachingBlocks` (JE + T-Account options disabled with "Coming soon" suffix). Body required, title optional, identical validation/UX to the inline form already in `CeqTeachingBlocks`.
- `src/pages/ceq/CeqChapter.tsx`
  - Update `STAGE_META.inject.label` to "1. Resource Bank".
  - In `StageInjectResources`: rename Section A header to "Teaching Resources"; replace the always-visible Section B with a collapsible header that toggles `<CeqTeachingBlocks/>` plus a live summary count derived from `useChapterBlocks(chapterId)` (already-fetched hook).
  - `AssetRow` in `TextbookProblemsPanel`: when `isCore && !isStudent`, render `<AddToBankButton sourceAssetId={a.id} resourceLabel={a.source_number ?? a.asset_name} chapterId={chapterId} />` next to the existing actions.
  - `TutoringNotesPanel`: add `<AddToBankButton sourceNoteId={n.id} resourceLabel={n.file_name} chapterId={chapterId} />` to each note row alongside View / Delete.
  - Past Videos placeholder: render a disabled `<AddToBankButton disabled />` for visual consistency.
- `src/ceq/CeqTeachingBlocks.tsx` — no behavioral change, but export a small `useBlockCounts(chapterId)` helper (or compute counts inline in `CeqChapter`) so the Resource Bank header can show per-type counts without duplicating the query.

### Out of scope (this round)

- Tagging UI inside the Resource Bank (mentioned for "later").
- Journal Entry and T-Account structured builders (still placeholders; surfaced as disabled options in the Add-to-Bank dropdown).
- Filtering the bank by source resource.
- Any Stage 2 / Stage 3 changes.

## Files touched

- migration — add `source_note_id` column + index on `ceq_teaching_blocks`
- `src/ceq/teachingBlocks.ts` — type + create payload
- `src/ceq/AddToBankButton.tsx` (new) — button + modal
- `src/ceq/CeqTeachingBlocks.tsx` — minor (optional counts helper)
- `src/pages/ceq/CeqChapter.tsx` — stage label, section rename, collapsible Resource Bank header, wire Add-to-Bank into asset rows + notes rows + videos placeholder

## Result

Stage 1 reads as a clear loop: open a resource → review it → tap **Add to Bank** to grow the chapter's library. The bank itself lives below, collapsed by default, with a live count summary so you always see it growing without it dominating the page.
