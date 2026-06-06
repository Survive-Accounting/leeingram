## Goal

Restructure `/ceq/:course/:chapter` so Stage 1 owns both **source resources** and a growing chapter-wide **Teaching Blocks library**. Stage 2 becomes dictation-only (fed by both resources and blocks). Stage 3 unchanged scaffold.

## Renames

- "Inject Resources" → **Teaching Resources**
- Stepper: `[ 1. Teaching Resources ] → [ 2. Build CEQs ] → [ 3. Film CEQs ]`

## Stage 1 — Teaching Resources

Two top-level sections inside Stage 1:

### Section A — Source Resources (existing, collapsed by default)
Three accordions, unchanged behavior:
1. **Textbook Problems** (existing Mark Core UI)
2. **Upload Tutoring Notes** (existing PDF upload + viewer + OCR)
3. **Upload Past Videos** (placeholder)

### Section B — Teaching Blocks (NEW, chapter-scoped, accumulating)

Header explains: *"These accumulate across the whole chapter. As you review each textbook problem or tutoring note, add to this growing library. Blocks here feed CEQ dictation in Stage 2."*

Grid of 6 block-type cards (each shows count badge + "Add" button + expandable list of existing blocks):

| Card | Implementation now |
|---|---|
| **Journal Entries** | Placeholder card — "Coming soon" pill, disabled Add. Empty body explains pre-fill logic will come later. |
| **T Accounts** | Placeholder card — "Coming soon, auto-derived from Journal Entries." Disabled. |
| **Formulas to Memorize** | Full CRUD. Multiline textarea (preserves line breaks — `whitespace-pre-wrap` on display). One textarea per block (top-down formula). Optional title field. |
| **Concepts to Discuss** | Full CRUD. Title + multiline body. |
| **Real World Examples** | Full CRUD. Title + multiline body. |
| **Common Mistakes** | Full CRUD. Title + multiline body. |

For each functional card:
- Inline "+ Add" opens a small form (title optional, body required, Save / Cancel).
- List shows each block with title (or first line), preview snippet, edit (pencil) and delete (trash) icons.
- All blocks scoped by `chapter_id` only — they accumulate across every textbook problem and note in the chapter.
- No per-asset linking required. Optional: capture `source_asset_id` (nullable) when the user adds a block while viewing a specific asset, purely for later traceability — not surfaced in UI this round.

## Stage 2 — Build CEQs (dictation-only)

- Remove the manual "type/difficulty/draft instruction" generate path from the CEQ create page. Only the **Dictation card** remains as the generator.
- Remove the per-CEQ "include blocks" toggle UI (Teaching Script / Common Mistake / Student Explanation) since those move to Stage 1 as chapter-level blocks. The CEQ record keeps those columns (no schema removal) but they're populated by AI from the chapter's teaching blocks during dictation rather than authored per-CEQ.
- Dictation request now also passes the chapter's teaching blocks (grouped by type) as an additional grounding block in the prompt, alongside `chapterNotes`:
  ```
  CHAPTER TEACHING BLOCKS (Lee's accumulated notes for this chapter — use as grounding):
  Formulas to Memorize: ...
  Concepts to Discuss: ...
  Real World Examples: ...
  Common Mistakes: ...
  ```
- Stage 2 toolbar gets a "View teaching blocks" button that pops a read-only summary modal (so Lee can glance while dictating without leaving the CEQ).

## Stage 3 — Film CEQs

Unchanged scaffold.

## Technical details

### New table
```sql
create table public.ceq_teaching_blocks (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  block_type text not null check (block_type in (
    'journal_entry','t_account','formula','concept','real_world','common_mistake'
  )),
  title text,
  body text not null,
  source_asset_id uuid references public.teaching_assets(id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- GRANTs (authenticated CRUD, service_role all), RLS (authenticated full access — admin area), updated_at trigger.
create index on public.ceq_teaching_blocks(chapter_id, block_type);
```

Journal-entry and t-account block types are reserved now but unused in UI; full structured schema for those will be added in a future round.

### Frontend additions
- `src/ceq/teachingBlocks.ts` — hooks: `useChapterBlocks(chapterId)`, `useCreateBlock`, `useUpdateBlock`, `useDeleteBlock`.
- `src/ceq/CeqTeachingBlocks.tsx` — grid of 6 cards, inline add/edit forms for the 4 functional types, "Coming soon" placeholders for JE + T Accounts.
- `src/pages/ceq/CeqChapter.tsx` — rename label, render `<CeqTeachingBlocks/>` under Stage 1 as Section B.
- `src/pages/ceq/CeqCreate.tsx` — strip the manual generator UI, keep only the Dictation card; add "View teaching blocks" button.
- `src/ceq/api.ts` + `supabase/functions/ceq-generate/index.ts` — accept `teachingBlocks: { type: string; title?: string; body: string }[]` and embed in the dictation prompt.

## Files touched
- migration (new table + GRANTs + RLS + trigger)
- `src/ceq/teachingBlocks.ts` (new)
- `src/ceq/CeqTeachingBlocks.tsx` (new)
- `src/pages/ceq/CeqChapter.tsx`
- `src/pages/ceq/CeqCreate.tsx`
- `src/ceq/api.ts`
- `supabase/functions/ceq-generate/index.ts`

## Out of scope (this round)
- Journal Entry and T Account block builders (placeholders only).
- Auto-derivation of T Accounts from JE blocks.
- Per-asset filtering or linking UI for blocks.
- Removing unused columns from `ceqs` table — left in place.

## Result
Stage 1 becomes a working chapter knowledge base: source PDFs/textbook problems on top, a growing library of Formulas / Concepts / Real World / Common Mistakes underneath. Stage 2 is pure dictation, grounded in both. JE + T Account blocks shipped as visible placeholders, ready to be built out next round.
