## Outreach Dashboard Restructure

### 1. Navy banner at very top (replaces gold banner)
At the top of `/outreach` (above the `Professor Outreach Dashboard` header), add a full-width banner card:
- Solid navy `#14213D` background with subtle animated glow/sheen sweep (reuse existing `sheenSweep` keyframe; recolor to white-on-navy gleam).
- Left: Survive Accounting logo (`LOGO_URL` constant already used elsewhere) at ~h-8.
- Center: "The road to 1,000 students is in front of us. Let's do this together, King! 🛣️"
- Right: Discord button → `https://discord.com/channels/1513548854337732750/1513558107597570109` (opens new tab), styled as outline button with Discord icon (lucide `MessageCircle` or inline SVG).
- Hover triggers stronger sheen sweep.

### 2. Dashboard tab order
1. Navy banner (page-level, above tabs — always visible)
2. Today's Work card (unchanged)
3. Quick Actions row (3 cards, relabeled — see below)
4. Overall Campaign Metrics drill-down (see §4)

### 3. Quick Actions relabel
Replace the current 3 QuickAction cards with:
- **Import Professors** — subtitle: `{totalEmailed} emailed` (count of leads with `status != 'not_sent'` or with a `sent_at`). Click → `setTab("import")`.
- **Approve Campus Pages** — subtitle: `{approvedCount} approved` (schools where `approval_status === 'approved'`). Click → `setTab("campus-pages")`.
- **Send Cold Emails** — subtitle: `{readyCount} ready · {todaySent} sent today`. Click → `setTab("ready")`.

### 4. Nested Metrics drill-down (single-open accordion)
Remove the duplicate `<MetricsPanel />` so Overall Campaign Metrics appears only once:
- Keep `MetricsPanel` mounted in the Dashboard tab only (under quick actions).
- The Metrics tab itself can stay as a deep-link view OR be removed; **plan**: keep the Metrics tab but have it render the same drill-down (single source of truth) — no duplication on Dashboard. Decision: **remove the Dashboard's inline `MetricsPanel`**; users use the Metrics tab. This eliminates the "twice" issue cleanly.

Refactor `MetricsPanel` into three collapsible sections using shadcn `Accordion` with `type="single"` `collapsible`:
1. **Overall Campaign Metrics** (default open)
2. **By School**
3. **By Professor**

Only one open at a time (enforced by `type="single"`).

**Breadcrumb / location indicator** at the top of the panel:
- Shows: `Metrics › Overall` or `Metrics › By School` or `Metrics › By Professor` based on the currently open accordion item.
- Sticky, small pill-style breadcrumb so King always knows where he is in the drill-down.
- When drilling into a specific school or professor inside "By School" / "By Professor" (existing row-click behavior, if any), append `› {School Name}` to the breadcrumb.

### Files to edit
- `src/pages/ProfessorOutreach.tsx` — add `<OutreachBanner />` above tabs; relabel QuickActions with new counts; remove inline `<MetricsPanel />` from `DashboardPanel`.
- `src/components/outreach/MetricsPanel.tsx` — wrap three sections in `Accordion type="single" collapsible`; add breadcrumb bar tracking open value.
- `src/components/outreach/OutreachBanner.tsx` — new component (navy + logo + message + Discord button + sheen animation).

### Out of scope
- No DB / RLS / backend changes.
- No changes to other tabs (Ready, All Leads, Schools, Campus Pages, Import, Templates).
