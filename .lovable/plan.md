## Goal

Three follow-ups at +7 / +14 / +21 days after the initial send. Stop the sequence the moment a reply (or bounce/complaint) is recorded. Each follow-up gets its own editable template, surfaced in the Send Emails tab next to the existing initial template.

## Cadence

| Step | When | Stop conditions |
|---|---|---|
| Initial | Manual send from Send Emails tab | — |
| Follow-up 1 | initial `sent_at + 7d` | replied / bounced / complained / unsubscribed |
| Follow-up 2 | follow-up 1 `sent_at + 7d` (i.e. +14d from initial) | same |
| Follow-up 3 (final) | follow-up 2 `sent_at + 7d` (+21d) | same |

After follow-up 3, the lead is "exhausted" — no more sends. We surface this as a `sequence_status` label in the UI (`active` / `replied` / `exhausted` / `stopped`).

## Schema changes (one migration)

1. `outreach_email_templates`
   - Add `kind text not null default 'initial'` with check constraint `kind in ('initial','follow_up_1','follow_up_2','follow_up_3')`.
   - Replace the partial unique index `outreach_one_active_template` with a per-kind variant: `unique (kind) where is_active = true`.
   - Seed three follow-up rows (active=true, locked=false) with sensible default subject/body that reference `[First Name]`, `[School]`, `[Course]` placeholders identical to the initial template.

2. `outreach_leads`
   - Add `follow_up_3_sent_at timestamptz`.
   - Add `sequence_stopped_at timestamptz` (set when reply/bounce/complaint arrives, used as the master stop flag).

3. Trigger: when `replied_at`, `bounced_at`, or `complained_at` transitions from NULL → not null, set `sequence_stopped_at = now()`.

## Edge functions

1. **`outreach-send-email`** — accept `follow_up: 0 | 1 | 2 | 3` and select the template by `kind` (`initial`, `follow_up_1/2/3`) instead of "the one active template". Write to `follow_up_3_sent_at` when step is 3. No behavior change for manual sends.

2. **New: `outreach-process-followups`** — scheduled (pg_cron, daily 14:00 UTC ≈ 9am Central). For each step 1→2→3, query leads where:
   - `sequence_stopped_at IS NULL`
   - previous-step `sent_at` is older than 7 days
   - current-step `sent_at IS NULL`
   - lead `status` not in (`replied`,`bounced`,`complained`)
   
   Batch-invoke `outreach-send-email` in chunks of 25 with a small delay so the runtime budget holds (same pattern we just used for course-codes). Cap per run (e.g. 200) to avoid Resend rate spikes.

## UI (Send Emails tab in `ProfessorOutreach.tsx`)

Replace the single Template card with a 2×2 grid:

```text
┌─ Initial ────────┐ ┌─ Follow-up 1 (+7d)─┐
│ subject / body   │ │ subject / body     │
│ edit · activate  │ │ edit · activate    │
└──────────────────┘ └────────────────────┘
┌─ Follow-up 2 (+14d)┐ ┌─ Follow-up 3 final┐
│ subject / body   │ │ subject / body     │
│ edit · activate  │ │ edit · activate    │
└──────────────────┘ └────────────────────┘
```

Same edit dialog as today, just scoped to one `kind` at a time. Preview pane reuses the existing renderer.

In the leaderboard / lead row, show a small sequence pill: `Initial sent` → `+7d sent` → `+14d sent` → `+21d sent` → `Replied`/`Exhausted`.

## Notes / decisions to confirm

- 7/14/21 days from the **previous step's send**, not from the initial — this preserves spacing if a step runs late. Confirm OK.
- Reply detection currently comes from `outreach-resend-webhook` setting `replied_at`. Make sure that path is exercised; if not, we'll need an inbound parser later (out of scope for this plan).
- Defaults for the three new templates: simple "bumping this" / "last note from me" copy in the same voice as the initial — Lee will edit before activating.

## Files touched

- New migration (templates kind column, lead columns, trigger, seed rows).
- `supabase/functions/outreach-send-email/index.ts` — template lookup by `kind`, support step 3.
- `supabase/functions/outreach-process-followups/index.ts` — new scheduler.
- `pg_cron` job (added via insert tool with the Cloud function URL + anon key).
- `src/pages/ProfessorOutreach.tsx` (+ existing template editor component) — 4-card layout, kind-aware editor.
