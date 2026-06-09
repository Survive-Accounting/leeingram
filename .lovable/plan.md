## Rename "Opened" → "Opens" + verify multi-open tracking; rename "Waitlist Signups" → "Conversions"

### Tracking verification (no change needed)
The Resend webhook (`supabase/functions/outreach-resend-webhook/index.ts`) already increments `outreach_leads.opens_count` by 1 on every `email.opened` event — Resend fires this for every open, so multi-opens are already captured. `first_opened_at` preserves the first open timestamp. No DB schema or function changes required.

### Label changes only — `src/components/outreach/MetricsPanel.tsx`

**Overall Campaign Metrics table:**
- `"Opened"` row label → `"Opens"`. Change the count from "unique professors opened" to **total opens across all professors** (`sum(opens_count)`). Percentage stays as opens ÷ delivered (now reads as "opens per delivered email", e.g. 145%).
- `"Waitlist Signups"` row → `"Conversions"`. Logic unchanged (count of `outreach_waitlist_signups` rows).

**By School table:**
- Column header `"Open Rate"` → `"Opens"` (show total opens count for that school: `sum(opens_count)`), with rate in parentheses or remove rate. Decision: show `"{totalOpens} ({rate}%)"` so King sees both the raw open volume and the unique-open rate.
- Column header `"Waitlist"` → `"Conversions"`.

**By Professor table:**
- Column header `"Opens"` stays — but the value (`l.opens_count`) is already the per-professor total open count, so this is correct. Add a small subtitle/tooltip "Total times opened" so it's clear multiple opens count.

**Per-school drill-down (inside By School):**
- Column header `"Opens"` already shows `l.opens_count` — keep as-is; this is already the multi-open total per professor.

### Out of scope
- No DB migration.
- No webhook changes.
- No changes outside `MetricsPanel.tsx`.
