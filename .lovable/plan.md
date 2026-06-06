## Goal
Re-skin `/ceq/:course/:chapter` around three sequential stages, and turn today's "Mark Core" tab into a richer **Inject Resources** stage with three collapsible sources: textbook problems, uploaded tutoring notes (with OCR + zoom-pan PDF viewer), and past videos (placeholder). Build CEQs and Film CEQs become the next two stages.

## New stage structure (replaces current Mode tabs)

Stepper at top of `CeqChapter.tsx`:

```text
[ 1. Inject Resources ] → [ 2. Build CEQs ] → [ 3. Film CEQs ]
```

- All three are clickable tabs (no hard gating). Show counts on each: `12 core · 3 notes`, `5 drafted · 2 ready`, `0 filmed`.
- Default to **Inject Resources** when chapter has zero core flags and zero notes; otherwise default to last-used (localStorage per chapter).
- Student view (`?view=student`) keeps today's behavior — stages hidden, just the asset list.

## Stage 1 — Inject Resources

Three collapsed-by-default accordions inside Stage 1, each with a count badge:

### A. Textbook Problems (existing Mark Core UI, moved in)
- Star problems, focus parts (a)(b)(c). Exactly today's behavior, just nested under this accordion.
- Header badge: `N core` across the chapter.

### B. Upload Tutoring Notes (new)
- Drag-and-drop or file picker for **1+ PDFs** (multi-file).
- Each upload row shows: filename, page count, status pill (`Uploading → OCR running → Ready`), trash button.
- Clicking a Ready row opens the **PDF Viewer Modal** (see below).
- Stored in Supabase Storage bucket `ceq-tutoring-notes/{chapter_id}/{uuid}.pdf`, metadata row in new table `ceq_tutoring_notes` (chapter_id, file_name, storage_path, page_count, ocr_text, ocr_status, created_at).
- OCR runs in a new edge function `ceq-ocr-notes` using `unpdf` (same lib already used in `parse-solutions-pdf`). Text is saved to `ocr_text` but **never displayed** in the UI — it's only fed to the dictation prompt as a resource.
- Header badge: `N notes`.

### C. Upload Past Videos (placeholder)
- Disabled accordion with a "Coming soon" pill. Empty body says "Transcripts will be wired up later — for now, dictate off textbook problems and tutoring notes."

### PDF Viewer Modal (zoom + pan, for dictation)
- Full-screen modal (`max-w-[95vw] h-[90vh]`).
- Renders PDF via `react-pdf` (pdfjs-dist) one page at a time with:
  - Zoom in/out buttons + Ctrl/Cmd-scroll zoom
  - Click-and-drag pan
  - Page nav (prev/next, jump to page)
  - Keyboard: arrow keys for pages, +/- for zoom
- No OCR text shown. Just the visual PDF for Lee to reference while dictating.
- The existing dictation card from `CeqCreate.tsx` is **not** moved here — Stage 1 is just resource injection. Dictation still lives inside Stage 2 (Build CEQs) on each CEQ create page.

## Stage 2 — Build CEQs

- Same as today's "Build CEQs" mode: shows only core-marked assets, with Create CEQ / Open buttons.
- New: when opening a CEQ, the chapter's tutoring-note OCR text is passed to `ceq-generate` (dictation mode) as an additional grounding resource so dictation can reference notes ("the example I showed in the second PDF…"). Pass as `chapterNotes: string[]` in the body; edge function appends them under a `TUTORING NOTES (Lee's prior session notes — use as supporting reference):` block.
- Quick "Open notes" button on the Build CEQs toolbar that re-opens the PDF Viewer Modal without leaving Stage 2.

## Stage 3 — Film CEQs (scaffold only)

- Lists CEQs with `status = 'ready'` (or similar) grouped by core asset.
- Each row has placeholder buttons: `Mark filmed`, `Upload take`. No backend wiring this round — just the empty UI shell so the three-stage IA is real.
- Empty state: "Approve CEQs in Stage 2 to queue them for filming."

## Technical details

### New table
```sql
create table public.ceq_tutoring_notes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  page_count int,
  ocr_text text,
  ocr_status text not null default 'pending', -- pending | running | ready | error
  ocr_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- + GRANTs (authenticated CRUD, service_role all), RLS (authenticated full access — admin-only area), updated_at trigger.
```

### New storage bucket
- `ceq-tutoring-notes` (private). RLS: authenticated read/write/delete.

### New edge function `ceq-ocr-notes`
- Body: `{ noteId }`. Downloads PDF from storage, runs `unpdf` extractText, writes `ocr_text` + `page_count` + `ocr_status='ready'`. Uses service role.

### Frontend additions
- `src/ceq/notes.ts` — hooks: `useChapterNotes(chapterId)`, `useUploadNote`, `useDeleteNote`.
- `src/ceq/CeqPdfViewer.tsx` — modal with `react-pdf` + zoom/pan.
- `src/ceq/CeqChapter.tsx` — refactor: top-level stepper, three stage components (`StageInjectResources`, `StageBuildCEQs`, `StageFilmCEQs`).
- `src/ceq/CeqCreate.tsx` — pass chapter notes' `ocr_text` into dictation calls.
- `src/ceq/api.ts` — add `generateCEQFromDictation` `chapterNotes` field.
- `supabase/functions/ceq-generate/index.ts` — accept and embed `chapterNotes`.

### Dependencies
- `react-pdf` + `pdfjs-dist` (new). Worker loaded from same package.

## Files touched
- `src/pages/ceq/CeqChapter.tsx` (major refactor)
- `src/ceq/CeqPdfViewer.tsx` (new)
- `src/ceq/notes.ts` (new)
- `src/ceq/api.ts`
- `src/pages/ceq/CeqCreate.tsx`
- `supabase/functions/ceq-ocr-notes/index.ts` (new)
- `supabase/functions/ceq-generate/index.ts`
- migration + storage bucket

## Out of scope (this round)
- Video transcript upload/processing (Stage 1 placeholder only)
- Filming workflow logic (Stage 3 shell only)
- Showing OCR text in the UI — strictly background fuel for AI
- Per-note "focus" toggles — all Ready notes feed the prompt by default; we can add toggles later

## Result
- Pick chapter → Stage 1 → expand Textbook Problems, star QS 12-1 → expand Upload Tutoring Notes, drop in `ch12-session-notes.pdf` → it OCRs in the background → click filename to zoom around the PDF while you talk → flip to Stage 2 → open QS 12-1 → dictate ("see page 3 of my notes for the bonds example") → AI uses textbook problem + your notes as grounding → draft CEQ.
