## Problem
For assets with no `instruction_list`, no `instruction_1..5`, and no lettered parts inside `survive_problem_text` (e.g. QS 12-6 "Indirect: Computing cash from operations"), `getInstructions()` returns `[]`, so the CEQ Chapter row shows no instruction line and no star at all. That makes those rows feel "blank" while skimming for core.

## Fix
Add a fallback so every asset surfaces at least one starrable instruction line.

### `src/ceq/types.ts`
- Add optional `problem_title?: string | null` to `TeachingAssetLite`.

### `src/ceq/api.ts` (asset fetch)
- Include `problem_title` in the columns selected for the chapter list.

### `src/ceq/instructions.ts`
- In `getInstructions(a)`, if all three existing sources are empty, return a single-element array:
  - `[a.problem_title.trim()]` if `problem_title` is non-empty
  - otherwise `["Full problem"]`
- Keep `partLabel` behavior — for this synthetic single item it will render as `(1)`.

### `src/pages/ceq/CeqChapter.tsx`
- No structural change. The existing per-instruction row + star toggle will now render for fallback assets, so Lee can still star "Full problem" if he wants explicit focus (functionally equivalent to no stars, but visible/consistent).
- `getProblemTextForDisplay` is unaffected — the synthetic instruction isn't inside `survive_problem_text`, so nothing gets stripped.

## Result
- QS 12-6-style assets show one starrable line (the problem title, e.g. "Indirect: Computing cash from operations") instead of nothing.
- Multi-part assets are unchanged.
- CEQ generation behavior is unchanged: if nothing is starred, full problem context is used (as confirmed earlier).