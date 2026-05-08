/**
 * Campus Intelligence — deterministic scoring utility.
 *
 * Mirrors the recompute_campus_intelligence_score Postgres function so we can
 * preview scores in the UI without a round-trip. Keep both in sync.
 *
 * This is foundational. Weights will evolve. Do not over-tune.
 */

export type PriorityTier = "tier_1" | "tier_2" | "tier_3" | "tier_4";
export type MarketPriority = "low" | "medium" | "high" | "strategic";
export type InstitutionType =
  | "university" | "community_college" | "college"
  | "polytechnic" | "technical" | "system" | "unknown";

export interface CampusIntelligenceRow {
  adoption_count_intro?: number | null;
  adoption_count_intermediate?: number | null;
  international?: boolean | null;
  country_code?: string | null;
  institution_type?: InstitutionType | string | null;
  reddit_mentions?: number | null;
  reddit_accounting_mentions?: number | null;
  existing_signup_count?: number | null;
  existing_paid_signup_count?: number | null;
  bap_presence_score?: number | null;
  greek_presence_score?: number | null;
  professor_signal_score?: number | null;
  social_signal_score?: number | null;
  conversion_signal_score?: number | null;
  outreach_readiness_score?: number | null;
  is_high_value_market?: boolean | null;
}

const n = (v: number | null | undefined) => Math.max(0, Math.floor(v ?? 0));

const INSTITUTION_WEIGHT: Record<string, number> = {
  university: 60,
  polytechnic: 50,
  college: 40,
  system: 30,
  community_college: 25,
  technical: 20,
  unknown: 0,
};

export function computeCampusIntelligenceScore(r: CampusIntelligenceRow): {
  score: number;
  tier: PriorityTier;
  market: MarketPriority;
  breakdown: Record<string, number>;
} {
  const intro = n(r.adoption_count_intro);
  const inter = n(r.adoption_count_intermediate);

  const breakdown: Record<string, number> = {};
  breakdown.intro_adoption = Math.min(intro, 50) * 4;
  breakdown.intermediate_adoption = Math.min(inter, 50) * 6;
  breakdown.both_tracks_bonus = intro > 0 && inter > 0 ? 100 : 0;
  breakdown.us_bonus = r.international ? 0 : 50;
  breakdown.north_america_bonus =
    (r.country_code === "US" || r.country_code === "CA") ? 30 : 0;
  breakdown.institution = INSTITUTION_WEIGHT[String(r.institution_type ?? "unknown")] ?? 0;
  breakdown.reddit_accounting = Math.min(n(r.reddit_accounting_mentions), 50) * 2;
  breakdown.reddit_general = Math.min(n(r.reddit_mentions), 100);
  breakdown.signups = Math.min(n(r.existing_signup_count) * 5, 200);
  breakdown.paid_signups = Math.min(n(r.existing_paid_signup_count) * 10, 300);
  breakdown.bap = Math.min(n(r.bap_presence_score), 50);
  breakdown.greek = Math.min(n(r.greek_presence_score), 30);
  breakdown.professor_signal = Math.min(n(r.professor_signal_score), 50);
  breakdown.social_signal = Math.min(n(r.social_signal_score), 50);
  breakdown.conversion_signal = Math.min(n(r.conversion_signal_score), 100);
  breakdown.outreach_readiness = Math.min(n(r.outreach_readiness_score), 50);

  const score = Object.values(breakdown).reduce((a, b) => a + b, 0);

  const tier: PriorityTier =
    score >= 600 ? "tier_1" :
    score >= 400 ? "tier_2" :
    score >= 200 ? "tier_3" : "tier_4";

  const market: MarketPriority =
    score >= 700 || r.is_high_value_market ? "strategic" :
    score >= 450 ? "high" :
    score >= 250 ? "medium" : "low";

  return { score, tier, market, breakdown };
}
