## Diagnosis

- 348 campuses are stuck with `ai_enrichment_status = 'processing'` but no `course_codes_json`. The nightly run dispatched all of them in one `campus-ai-enrichment` call; `EdgeRuntime.waitUntil` was killed long before finishing the sequential Anthropic loop.
- Another 38 campuses are still `NULL`/`needs_review` with empty codes — never dispatched.
- The enqueuer (`enqueue-missing-course-codes`) excludes `processing`, so stuck rows will never be retried until reset.

## Fix — three steps

### 1. Reset stuck rows
One-shot SQL update (run via insert tool, not a migration — it's data, not schema):
```sql
UPDATE campuses
   SET ai_enrichment_status = NULL
 WHERE ai_enrichment_status = 'processing'
   AND (course_codes_json IS NULL
        OR course_codes_json::text IN ('null','[]','{}'));
```
This frees ~348 rows so they re-enter the candidate pool.

### 2. Make the enrichment dispatcher chunk-safe
Edit `supabase/functions/campus-ai-enrichment/index.ts`:
- Cap each invocation at **MAX_PER_INVOCATION = 25** campus IDs. Process the first 25 in `waitUntil`; if more were supplied, re-POST the remainder back to itself (fire-and-forget) so each Edge instance only owns a 25-row batch and finishes well within the runtime budget.
- Keeps existing single-id and sync (`wait`) paths unchanged.

### 3. Make the enqueuer fan out in chunks
Edit `supabase/functions/enqueue-missing-course-codes/index.ts`:
- After computing the `missing` list (still capped at 200/night), split into chunks of 25 and POST each chunk as a separate `campus-ai-enrichment` call with a small `await new Promise(r => setTimeout(r, 250))` between dispatches.
- Return `{ queued, batches }` for visibility.

### 4. Resume now
Manually invoke `enqueue-missing-course-codes` with `{"limit": 500}` to drain everything currently missing (~386 rows). Each batch of 25 runs in its own Edge invocation, so none should be killed mid-flight. Poll `campuses` to confirm `processing` count drops to ~0 over ~10–15 min.

## Files touched

- `supabase/functions/campus-ai-enrichment/index.ts` — add chunk-and-relay logic at the top of the request handler.
- `supabase/functions/enqueue-missing-course-codes/index.ts` — chunked dispatch loop.
- DB data fix via insert tool (no migration).
- Manual function call to kick off the resume.

## Notes

- The nightly cron at 07:00 UTC is unchanged and will keep itself topped up using the new chunked flow.
- No schema changes. No new secrets.
