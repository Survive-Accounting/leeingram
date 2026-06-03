
## Goal

Turn /ceq into a real tool wired to our actual courses / chapters / teaching_assets, with a workflow that mirrors how Lee actually works:

1. Pick a chapter
2. Scroll its real source problems, mark which ones are **core**
3. Open a core problem → see the textbook instruction + solution
4. Draft a CEQ idea: pick **type**, write a **draft instruction**, toggle which **teaching blocks** to include
5. Hit **Generate with AI** → Claude drafts the full CEQ (prompt, answer, explanation, requested teaching blocks)
6. Refine inline, save, status flow (draft → approved → ready to tutor → ready to film → published)

Wipe all mock data. Start empty.

## Scope

- Replace mock COURSES / CHAPTERS / SOURCE_PROBLEMS with live Supabase data
- Replace localStorage CEQ store + core-asset store with real tables
- Simplify the four /ceq pages to match the new workflow
- Add one Anthropic-powered edge function to generate a CEQ draft

Out of scope (keep for later): tutor whiteboard polish, variables, student-facing publishing, analytics, PDF export.

## Database (new tables)

**`ceqs`** — one row per CEQ
- `id uuid pk`
- `teaching_asset_id uuid fk → teaching_assets(id) on delete cascade`
- `title text`
- `ceq_type text` (multiple_choice | short_answer | journal_entry | calculation | t_account | true_false | matching | fill_in_blank)
- `difficulty text` (easy | medium | hard)
- `status text` (drafted | approved | ready_to_tutor | ready_to_film | published) default 'drafted'
- `draft_instruction text` — Lee's seed prompt before AI runs
- `student_prompt text`, `answer text`, `explanation text`
- `mc_choices jsonb` default `'[]'`
- Teaching block content: `formula_block`, `je_block`, `t_account_block`, `teaching_script`, `common_mistake`, `student_explanation`, `admin_notes` (all text)
- Teaching block toggles: `include_formula`, `include_je`, `include_t_accounts`, `include_teaching_script`, `include_common_mistake`, `include_student_explanation`, `progressive_reveal` (all bool)
- `thinking jsonb` default `'{}'` (keep optional journal fields)
- `created_at`, `updated_at` (with trigger)

**`teaching_asset_ceq_flags`** — marks a textbook problem as a CEQ-worthy core asset
- `teaching_asset_id uuid pk fk → teaching_assets(id)`
- `is_core boolean not null default true`
- `marked_by uuid` (nullable), `marked_at timestamptz default now()`

Both tables: GRANT SELECT/INSERT/UPDATE/DELETE to `authenticated`, GRANT ALL to `service_role`, RLS on, allow all for `authenticated` (internal tool, gated by existing /ceq RoleRouteGuard).

## UI changes

### `/ceq` (dashboard) — simplify
- Pull real courses + chapters from Supabase
- Per course: chapter list with counts of `source problems`, `core marked`, `CEQs`, `ready to tutor`, `published`
- "Recent CEQs" list (last 8) — still links to edit/tutor
- Remove all dummy "Continue Building / Core Assets Without CEQs" hero cards until we have real data; show empty states

### `/ceq/course/:courseId/chapter/:chapterId` — Chapter explorer (the main workspace)
Two modes via tabs at top:
- **Mark Core** (default) — fast scrollable list of every `teaching_assets` row in the chapter, grouped by `source_type` (BE / E / P). Each row: `source_number`, truncated `survive_problem_text`, star toggle → writes to `teaching_asset_ceq_flags`. No CEQ noise here.
- **Build CEQs** — only rows flagged core. For each: shows full instruction + solution side-by-side preview, list of existing CEQs, and a "+ New CEQ" button → opens creator.

Filters: All / Needs CEQ / Has CEQ / Ready to Tutor / Published.

### `/ceq/create/:teachingAssetId` — Creator (renamed param)
Two-pane layout:
- **Left (read-only source):** course/chapter header, `survive_problem_text`, `survive_solution_text`, JE block if present
- **Right (CEQ form):**
  1. Type (dropdown), Difficulty, Title
  2. Draft instruction (textarea) — Lee's seed of what the CEQ should ask
  3. Teaching blocks to include (checkboxes: Formula, JE, T-Accounts, Teaching Script, Common Mistake, Student Explanation, Progressive Reveal)
  4. **[ Generate with AI ]** button → calls edge function, fills student_prompt / answer / explanation / requested block contents
  5. Editable fields for everything (so Lee can refine after AI)
  6. Status selector + Save / Save & Tutor / Duplicate

Multiple CEQs per asset supported — list existing ones at top of right pane to switch between.

### `/ceq/tutor/:ceqId`
- Fetch CEQ + parent teaching_asset from Supabase; keep current focus-mode skeleton; no other changes.

## Edge function

**`supabase/functions/ceq-generate/index.ts`**
- Auth: verify_jwt = true (internal tool)
- Input: `{ teachingAssetId, ceqType, difficulty, draftInstruction, includeBlocks: {...} }`
- Loads source problem text + solution from Supabase
- Calls Anthropic directly (`claude-sonnet-4-20250514`, `ANTHROPIC_API_KEY`, per project rules — NOT Lovable AI gateway)
- Returns JSON: `{ title, student_prompt, answer, explanation, mc_choices, formula_block, je_block, t_account_block, teaching_script, common_mistake, student_explanation }` (only fills blocks that were toggled on)
- Frontend merges into the form — Lee refines from there

## Files

New:
- `supabase/migrations/...` create the two tables + grants + RLS + updated_at trigger
- `supabase/functions/ceq-generate/index.ts`
- `src/ceq/api.ts` — Supabase queries (courses, chapters, assets-by-chapter, ceqs, flags, save/duplicate)
- `src/ceq/hooks.ts` — React Query hooks wrapping `api.ts`

Rewrite:
- `src/ceq/types.ts` — align to DB schema, drop mock-specific fields
- `src/pages/ceq/CeqDashboard.tsx`
- `src/pages/ceq/CeqChapter.tsx` (two-tab Mark Core / Build CEQs)
- `src/pages/ceq/CeqCreate.tsx` (two-pane creator + AI button)
- `src/pages/ceq/CeqTutor.tsx` (swap data source to Supabase)

Delete:
- `src/ceq/mockData.ts`
- localStorage logic in `src/ceq/store.ts` (replace with React Query hooks)

## Routing
- Keep current routes; only the `:sourceProblemId` param becomes `:teachingAssetId` (uuid). Update `App.tsx` route + links.

## Non-goals for this pass
- No student-facing rendering
- No tutor whiteboard upgrades
- No variable generation, no validators
- No bulk operations / batch AI
