## Problem

Both numbers shown for FGCU are AI guesses with no grounding:

- **"1490 students/yr"** = AI's `tam_total_base`: a guess that 600 + 600 + 150 + 140 students take Intro1/Intro2/Inter1/Inter2 accounting per year. Derived from textbook adoption counts × assumed percentages. Confidence flagged `low`.
- **"$75,302 tuition"** = AI's out-of-state estimate. Real number per College Scorecard / FGCU site is $25,162. AI also overstated in-state at $67,253 vs real $6,118. The `campus-tuition-estimate` edge function asks GPT-4o with zero grounding.

Both flow into sortable columns Lee uses for outreach prioritization, so accuracy matters.

## Fix: Ground in College Scorecard (free, official IPEDS data)

US Dept of Education ships the College Scorecard API — same dataset Google/Wikipedia use. Free, no rate limit issues for our volume, requires an `api.data.gov` key.

It returns, per institution:
- `latest.student.size` — total enrollment
- `latest.student.enrollment.undergrad_12_month` — annual undergrad headcount
- `latest.cost.tuition.in_state` / `.out_of_state` — published annual tuition
- `latest.academics.program_percentage.business_marketing` — % of degrees in business
- Plus IPEDS `UNITID` we can store for future lookups

### Step 1: New columns on `campuses`
- `ipeds_unitid` (int) — stable identifier
- `total_enrollment` (int) — official
- `undergrad_enrollment` (int) — official
- `enrollment_source` (text) — `college_scorecard` | `manual` | `ai_estimate`
- `enrollment_source_year` (text)
- `enrollment_updated_at` (timestamptz)

Keep `annual_tuition_*_cents` but add `tuition_source` (`college_scorecard` | `manual` | `ai_estimate`).

### Step 2: New edge function `campus-scorecard-sync`
- Accepts `campus_id` or `campus_ids[]`
- For each campus: searches Scorecard by name + state, picks best match (with confidence threshold), pulls enrollment + tuition + UNITID
- Writes to `campuses` with `enrollment_source='college_scorecard'`, `tuition_source='college_scorecard'`
- Returns matches that were ambiguous so Lee can confirm

### Step 3: Rework `campus-tuition-estimate` and TAM logic
- **Tuition:** stop using AI. Only Scorecard or manual override. Remove the "estimate tuition" batch button or repurpose it to "Sync from College Scorecard".
- **TAM students/yr:** keep AI for accounting-specific split (Scorecard doesn't break out accounting courses), but feed it the *real* undergrad enrollment from Scorecard as the anchor instead of having it guess. Re-label the column "Accounting students/yr (est.)" with a tooltip stating it's an AI estimate based on official enrollment.
- Add a separate display column / tooltip showing official **total enrollment** so Lee can sanity-check.

### Step 4: UI in `ProfessorOutreach.tsx`
- Tuition column: show value + small source badge (`Scorecard` / `AI` / `Manual`). Sort still works.
- New "Enrollment" column (or merge into existing) showing real total enrollment from Scorecard.
- Toolbar: "Sync from College Scorecard" (Lee only) — batch syncs all visible campuses.
- Per-row: hover tooltip shows source, last updated date, IPEDS link.

### Step 5: Backfill
- Run `campus-scorecard-sync` against all existing US campuses once.
- Overwrite the bad AI tuition values where Scorecard returns a match.
- Flag international campuses (no Scorecard data) — keep AI estimate with clear "low confidence" badge.

## Secret needed

`DATA_GOV_API_KEY` — free, instant signup at api.data.gov. I'll add it via the secrets tool when we move to build.

## Out of scope (ask if you want it)
- Replacing the accounting-specific TAM split entirely (would require scraping schedule of classes per school — much bigger lift).
- International campuses (no equivalent free dataset; would stay AI-estimated).

## Open question
Want me to **keep** the AI accounting TAM column at all, or hide it until we have a more reliable methodology? Right now it's driving sorting but is essentially a guess.
