## Part-level focus stars within core assets

Layered design: asset-level core star stays as-is. Within a core asset, add a per-instruction-part focus star that CEQ generation will use to scope the prompt.

### Data
New table `teaching_asset_ceq_part_focus`:
- `teaching_asset_id` (uuid, FK)
- `part_index` (int, 0-based index into the asset's instruction list)
- `part_label` (text, e.g. "(a)" — snapshot for display robustness)
- unique (`teaching_asset_id`, `part_index`)
- RLS: same access as `teaching_asset_ceq_flags` (admin write, authenticated read)

Why a separate table (not a column on the flags row): focus is independent of "is_core" semantically and lets you focus parts without a single boolean to overload. Also future-proof for student-facing focus suggestions.

### UI (CeqChapter.tsx, `AssetRow`)
Only when asset `isCore && !isStudent && mode === "build_ceqs"`:
- Each instruction `<li>` in the existing numbered list gets a small star toggle on the left.
- Filled amber = focus part. Empty = not focused.
- Hover tooltip: "Focus CEQ generation on this part" / "Remove focus".
- When ≥1 part is focused, header shows a chip: `Focus: (a), (c)`.
- "Create CEQ" / "Open" button enabled regardless; if focus parts exist, they're passed through.

Multi-select via independent toggles (per your answer).

### CEQ generation scoping
`src/ceq/api.ts > generateCEQDraft` and the `ceq-generate` edge function:
- Accept new optional `focusParts: { index: number; label: string; text: string }[]`.
- When present, the prompt sent to OpenAI uses ONLY those parts instead of the full instructions block. Problem text stays (since context is often needed to interpret a part), but the "INSTRUCTIONS" section becomes just the focused parts, and the system prompt gets a line: "Generate CEQs that test ONLY the focused instruction parts listed below. Ignore other parts of the original problem."
- Solution text is included as before so AI sees the worked answer.

### CeqCreate page
Pull focused parts for the asset on load and pre-fill `draftInstruction` with: `Focus on: (a) <text>\n(c) <text>` so Lee can edit before generating. Pass them to `generateCEQDraft` as `focusParts`.

### Store / hooks
- `src/ceq/api.ts`: `fetchPartFocus(chapterId)` returns `Map<assetId, Set<partIndex>>`, `togglePartFocus(assetId, partIndex, label, on)`.
- `src/ceq/store.ts`: `usePartFocus(chapterId)`, `useTogglePartFocus()`.

### Files touched
- New migration: create `teaching_asset_ceq_part_focus` + GRANTs + RLS.
- `src/ceq/api.ts` — fetch/toggle + focusParts in generate call.
- `src/ceq/store.ts` — query/mutation hooks.
- `src/pages/ceq/CeqChapter.tsx` — per-part star UI, focus chip.
- `src/pages/ceq/CeqCreate.tsx` — read focus parts, prefill draft, pass to generate.
- `supabase/functions/ceq-generate/index.ts` — scope prompt when focusParts present.

No changes to existing core-flag behavior.
