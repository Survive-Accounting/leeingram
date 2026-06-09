## 1. Per-professor referral tracking on email links

**Email side — `supabase/functions/outreach-send-email/index.ts`**
- When building `surviveLinkUrl`, append `?ref=<lead.id>&utm_source=cold_email&utm_medium=email&utm_campaign=professor_outreach` to both the campus landing URL and the fallback `https://surviveaccounting.com`.
- Token replacement still swaps `[SurviveAccounting.com]` → anchor, but anchor `href` now uses the tagged URL.

**Landing side — `src/pages/CampusLandingPage.tsx`**
- On mount, read `ref` from `useSearchParams`. If present:
  - Persist `outreach_ref_lead_id` to `sessionStorage` (so downstream checkout/event tracking can attribute).
  - Fire-and-forget insert into `outreach_email_events` with `lead_id = ref`, `event_type = 'landing_visit'`, `payload = { campus_slug, course_slug, path }`.
- Also stash on `localStorage` for 30 days so a later purchase can be attributed.

**Schema** — no migration required; reuses `outreach_email_events`. Add a new `event_type` value `'landing_visit'` (free-form text column).

## 2. Quick Action cards → "Step #1 / #2 / #3"

In `QuickActionsRow` (ProfessorOutreach.tsx ~line 367):
- Each card becomes a vertical layout: tiny eyebrow label "Step #1" / "#2" / "#3" (uppercase, muted, ~11px), then the action title in normal size, then the subtitle metric.
- Update copy:
  - Step #1 — **Import Professors** — "For assigned campuses only" + `{totalEmailed} emailed`
  - Step #2 — **Approve Campus Pages** — "Required before email sends" + `{approvedCount} approved`
  - Step #3 — **Send Cold Emails** — "Fingers crossed 🤞" + `{readyCount} ready · {todaySent} sent today`
- `onClick` for Step #1 currently routes to `setTab("import")` but the Import tab was removed; route to `setTab("schools")` instead (where the Import Professors button now lives).

## 3. Activity leaderboard feed (below Quick Actions, above MetricsPanel)

New component `OutreachActivityFeed` in `src/components/outreach/OutreachActivityFeed.tsx`.

- Query: latest 25 rows from `outreach_email_events` where `event_type IN ('opened','clicked','replied','complained','landing_visit')`, joined to `outreach_leads` (first/last name) and `outreach_schools` (name) via two follow-up `.in()` queries.
- Render as a small italic list, one line per event:
  - `opened` → "{First Last} at {School} opened a cold email."
  - `clicked` → "{First Last} at {School} clicked the campus link."
  - `landing_visit` → "{First Last} at {School} sent a student to the campus page."
  - `replied` → "{First Last} at {School} replied to cold email."
  - `complained` → "{First Last} at {School} marked cold email spam."
- Right column: formatted timestamp `"Tuesday, June 9 at 2:14 PM"` via `date-fns` `format(date, "EEEE, MMMM d 'at' h:mm a")`.
- Styling: `text-xs italic text-muted-foreground`, two-column flex per row, subtle divider, header "Live activity".
- Realtime: subscribe to `outreach_email_events` inserts via `supabase.channel(...).on('postgres_changes', ...)` to prepend new rows.

Mount it inside `HomePanel` between `<QuickActionsRow />` and `<MetricsPanel />`.

## Technical notes

- `outreach_email_events` already allows `authenticated` SELECT, so the feed works for any logged-in outreach user.
- Need to confirm an INSERT policy exists for unauthenticated visitors on `outreach_email_events` so `landing_visit` writes succeed from the public landing page. If not, add a policy allowing anon inserts limited to `event_type = 'landing_visit'` (and only the columns we set) — will include in the same change.
- No edge function changes required for the activity feed; reads are pure client-side.

## Files touched

- `supabase/functions/outreach-send-email/index.ts` — append ref/UTM to outbound links.
- `src/pages/CampusLandingPage.tsx` — capture `ref`, log `landing_visit`, persist for attribution.
- `src/pages/ProfessorOutreach.tsx` — restyle `QuickActionsRow`, fix Step #1 tab target, mount feed.
- `src/components/outreach/OutreachActivityFeed.tsx` — new component.
- Possible migration: RLS policy for anon insert on `outreach_email_events` (landing_visit only).
