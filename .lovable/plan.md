## Goals
1. Stop AI generation from silently overwriting your human-written teaching notes.
2. Let you turn one well-annotated CEQ (your seed) into multiple new CEQ drafts you can approve or archive.
3. Clarify which existing block is the "catch-all concept notes" so you don't need a new field.

## 1. Protect human notes on "Generate with AI"

In `src/pages/ceq/CeqCreate.tsx`, change the merge behavior so AI never clobbers a non-empty human field.

- Add a small `mergeAi(draft, aiResult)` helper: for every string field returned by the AI, only apply it if the current draft field is empty/whitespace. Always-overwrite is allowed only for fields the user has explicitly cleared.
- Add a "Generate mode" radio above the Generate button with two options:
  - **Fill blanks only (default)** — preserves anything you typed.
  - **Overwrite everything** — current behavior, for when you want a clean redo.
- Show a toast that says which fields were kept vs filled (e.g. "Kept your teaching_script and common_mistake; filled student_prompt, answer, explanation").

Result: you can safely click Generate after typing notes; your work stays.

## 2. "Generate N variants from this CEQ" (the real ask)

This is the multiplier. Once you've drafted one strong CEQ with your teaching script and common mistake notes, you want the AI to riff into more CEQs.

### UI (in `CeqCreate.tsx`, only visible when `activeId` is set and draft has content)
A new card under the form:
- Header: **"Spin off more CEQs from this one"**
- Count selector: 1 / 3 / 5
- Variation style multi-select (default all on):
  - Same concept, different numbers
  - Same concept, different CEQ type (e.g. MC → short answer)
  - Adjacent concept (uses your common mistake / teaching notes to derive a related trap)
  - Harder version
  - Easier version
- Button: **"Generate variants"**

### Backend (`supabase/functions/ceq-generate/index.ts`)
- Add an optional `mode: "single" | "variants"` and `variantSpec: { count, styles[], seedCeq }` to the request body.
- When `mode === "variants"`:
  - Build a prompt that includes the **source problem** (as today) AND the **seed CEQ** (your prompt, answer, explanation, teaching_script, common_mistake, student_explanation, admin_notes) as the primary inspiration.
  - Ask for an array of CEQs (`{ ceqs: [...] }`) matching the requested count and styles.
  - Keep the same JSON schema per item as today.
- Return `{ ceqs: [...] }` so the frontend can persist them as new drafted rows.

### Frontend handling
- For each returned CEQ object, call `createCEQ(teachingAssetId, { ...item, status: "drafted" })`.
- Refresh the CEQ switcher list; new ones show in the chip row at the top of the right column.
- Toast: "Created 5 new CEQ drafts — review in the switcher above."
- Your currently-open CEQ is untouched.

This is the "approve or archive later" workflow you described, with zero risk to the seed.

## 3. Catch-all concept notes — no new field needed

Document the intent inline so future-you isn't guessing:
- Add a tiny helper text under each teaching-block textarea in the form:
  - Teaching Script: *"30-sec verbal explanation you'd say live."*
  - Common Mistake: *"The trap students fall into."*
  - **Student Explanation**: *"Plain-English concept notes and reference lists (e.g. 'current assets include cash, A/R, inventory…'). This is your catch-all student-facing concept block."*
  - Admin Notes: *"Internal only — never shown to students."*

This matches the existing edge-function prompt definitions and avoids schema changes.

## 4. Tiny safety polish
- Add a "Save before generating?" prompt if there are unsaved changes when you click any Generate button.
- Disable "Generate variants" until the seed CEQ has at least a `student_prompt` and one of (`teaching_script`, `common_mistake`, `student_explanation`) — otherwise variants are noise.

## Files touched
- `src/pages/ceq/CeqCreate.tsx` — merge mode, helper text under fields, variants card, calls.
- `src/ceq/api.ts` — `generateCEQVariants(...)` wrapper invoking `ceq-generate` with `mode: "variants"`.
- `supabase/functions/ceq-generate/index.ts` — branch on `mode`, build variants prompt, return `{ ceqs: [] }`.

## Out of scope (intentionally not building)
- No new DB columns. `admin_notes` + `student_explanation` already cover catch-all needs.
- No new page. Variants live inside the existing Create screen.
- No automatic publishing — every variant lands as `drafted` for your review.

## Result for your workflow
1. On QS 12-1, finish your seed CEQ with your teaching script, common mistake, and (in `student_explanation`) your current assets/liabilities reference list. Save.
2. Click "Generate variants → 5, all styles."
3. Five new drafts appear in the switcher chips. Open each, approve or delete. Your seed is never touched.
4. If you tweak the seed and re-click Generate (single mode, Fill blanks only), your notes are safe.
