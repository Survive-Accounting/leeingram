## Why it's broken

The "Generate Missing Course Codes" button on the Schools tab calls `campus-ai-enrichment` in batches of 10 campuses, and each campus does a ~90s Anthropic call **inside the request**. A single batch easily exceeds the edge function timeout (and any browser tab close kills it), so most runs return errors or partial results and the UI shows a misleading "Generated…" toast.

## Fix

Turn enrichment into a true background job and add a nightly auto-runner.

### 1. Make `campus-ai-enrichment` fire-and-forget

- On request, immediately mark every requested campus as `ai_enrichment_status = 'processing'`.
- Hand the actual loop to `EdgeRuntime.waitUntil(...)` and return `202 Accepted` with the queued ids.
- Inside the background task, process campuses one at a time (sequential, with the existing 300ms gap and 90s Anthropic timeout). On each one, update the row to `enriched` / `needs_review` / `failed` exactly like today.
- Errors per campus stay scoped to that row — never crash the whole batch.

### 2. Schools tab UI ("Generate Missing Course Codes")

- Call the function once with all missing ids (no client-side batching loop).
- Show a toast like "Queued N schools — they'll fill in over the next few minutes" and start polling `campuses` for `ai_enrichment_status` every ~5s, updating progress until none are `processing`.
- The per-row "Generate" button uses the same flow for a single id.
- Button stays disabled while any school is `processing`.

### 3. Overnight auto-run

- Add a new edge function `enqueue-missing-course-codes` that:
  - Finds all campuses where `course_codes_json` is null/empty (or `ai_enrichment_status` in `('failed','needs_review',null)`), excluding ones already `processing`.
  - Caps the run (e.g. 200 campuses/night) to stay within Anthropic + edge limits.
  - Invokes `campus-ai-enrichment` with those ids (which now returns immediately).
- Schedule it via `pg_cron` + `pg_net` to run nightly at **02:00 America/Chicago (07:00 UTC)**:

  ```sql
  select cron.schedule(
    'nightly-course-code-enrichment',
    '0 7 * * *',
    $$ select net.http_post(
         url := 'https://<project>.supabase.co/functions/v1/enqueue-missing-course-codes',
         headers := '{"Content-Type":"application/json","apikey":"<anon>"}'::jsonb,
         body := '{}'::jsonb
       ); $$
  );
  ```

  (Inserted via the data-insert tool, not a migration, since it contains project-specific URL + anon key.)

### 4. Light schema/observability touches

- Make sure `campuses.ai_enrichment_status` allows `'processing'` (it's already free-form text in current rows, but verify and add an index on it for the polling query).
- Optional: small "Last nightly run" line on the Schools toolbar showing how many ran / failed in the last 24h, sourced from `ai_enrichment_raw_json.generated_at`.

## Files touched

- `supabase/functions/campus-ai-enrichment/index.ts` — wrap loop in `EdgeRuntime.waitUntil`, return 202, mark `processing` up front.
- `supabase/functions/enqueue-missing-course-codes/index.ts` — new, queries missing campuses and invokes the enrichment function.
- `src/pages/ProfessorOutreach.tsx` (`SchoolsPanel`) — remove batching loop, switch to dispatch + poll, update toasts/button state.
- pg_cron schedule via data-insert tool.

## Open questions before I build

1. Nightly cap — is **200 campuses/night** OK, or do you want unlimited?
2. Run window — **02:00 Central** good, or another time?
3. Should the nightly job also re-try campuses currently marked `failed` / `needs_review`, or only ones with truly empty `course_codes_json`?