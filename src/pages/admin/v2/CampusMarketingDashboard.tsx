import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Building2, Globe, Sparkles, ShieldCheck, EyeOff, Radio,
  AlertTriangle, DollarSign, ExternalLink, Search, RefreshCw, X,
  Loader2, CheckCircle2, AlertCircle, Zap, Monitor, Smartphone, Copy,
  Download, Calculator, Eye, ChevronDown, Rocket, ListChecks, Circle, Upload,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

// ── Types ─────────────────────────────────────────────────────────────
type CampusStatus =
  | "draft_imported"
  | "hipolabs_found"
  | "ai_enriched"
  | "needs_review"
  | "approved"
  | "live"
  | "hidden"
  | "rejected";

interface HipolabsMatch {
  name: string;
  country?: string;
  "state-province"?: string | null;
  domains?: string[];
  web_pages?: string[];
  alpha_two_code?: string;
}

interface Campus {
  id: string;
  name: string;
  short_name: string | null;
  auto_name: string | null;
  slug: string;
  domains: string[];
  email_domain: string | null;
  website_url: string | null;
  mascot: string | null;
  cheer: string | null;
  mascot_cheer: string | null;
  color_primary: string | null;
  color_secondary: string | null;
  color_tertiary: string | null;
  course_codes_json: any;
  status: string;
  is_active: boolean;
  confidence_score: number | null;
  enriched_at: string | null;
  hipolabs_status: string | null;
  hipolabs_raw_json: any;
  ai_enrichment_status: string | null;
  ai_enrichment_raw_json: any;
  generated_theme_json: any;
  enrichment_confidence_notes: string | null;
  city: string | null;
  state: string | null;
  school_type: string | null;
  business_school_name: string | null;
  accounting_department_name: string | null;
  landing_page_status: string | null;
  landing_page_approved_at: string | null;
  semester_start: string | null;
  semester_end: string | null;
  outreach_status?: string | null;
  best_contact_type?: string | null;
  warm_connection_notes?: string | null;
  outreach_notes?: string | null;
  last_outreach_at?: string | null;
  next_action?: string | null;
  priority?: string | null;
  // Campus Intelligence
  adoption_tracks?: string[] | null;
  adoption_sources?: any;
  adoption_count_total?: number | null;
  adoption_count_intro?: number | null;
  adoption_count_intermediate?: number | null;
  adoption_rank_intro?: number | null;
  adoption_rank_intermediate?: number | null;
  market_priority?: string | null;
  priority_score?: number | null;
  priority_tier?: string | null;
  institution_type?: string | null;
  institution_name?: string | null;
  canonical_name?: string | null;
  preview_slug?: string | null;
  international?: boolean | null;
  country_code?: string | null;
  country?: string | null;
  region?: string | null;
  // RMP resolution
  rmp_school_id?: string | null;
  rmp_school_url?: string | null;
  rmp_school_name?: string | null;
  rmp_match_status?: string | null;
  rmp_match_confidence?: number | null;
  rmp_match_notes?: string | null;
  rmp_raw_matches_json?: any;
  rmp_last_checked_at?: string | null;
  updated_at: string;
  created_at: string;
}

interface CampusSignal {
  id: string;
  campus_id: string;
  signal_type: string;
  signal_source: string | null;
  signal_value: number | null;
  confidence_score: number | null;
  metadata: any;
  created_at: string;
}

const INSTITUTION_TYPES = [
  "university", "community_college", "college", "polytechnic",
  "technical", "system", "unknown",
] as const;

const SIGNAL_TYPES = [
  "opensyllabus_intro", "opensyllabus_intermediate", "mcgrawhill_adoption",
  "reddit_mentions", "reddit_accounting_mentions", "existing_signups",
  "greek_presence", "bap_presence",
] as const;

const TIER_TONE: Record<string, string> = {
  tier_1: "bg-emerald-600 text-white border-emerald-600",
  tier_2: "bg-blue-600 text-white border-blue-600",
  tier_3: "bg-amber-100 text-amber-900 border-amber-300",
  tier_4: "bg-slate-100 text-slate-600 border-slate-200",
};

const OUTREACH_STATUSES = [
  "not_started", "research_needed", "professor_lead_found", "bap_lead_found",
  "greek_leads_needed", "ready_for_manual_outreach", "in_campaign", "paused",
] as const;

const OUTREACH_LABEL: Record<string, string> = {
  not_started: "Not started",
  research_needed: "Research needed",
  professor_lead_found: "Professor lead found",
  bap_lead_found: "BAP lead found",
  greek_leads_needed: "Greek leads needed",
  ready_for_manual_outreach: "Ready for outreach",
  in_campaign: "In campaign",
  paused: "Paused",
};

const CONTACT_TYPES = [
  "BAP advisor", "accounting professor", "department chair",
  "Greek org", "student ambassador", "unknown",
] as const;

interface CampusCourseRow {
  id: string;
  campus_id: string;
  course_id: string;
  local_course_code: string | null;
  local_course_name: string | null;
  is_active: boolean;
}

interface PricingRow {
  id: string;
  campus_id: string | null;
  product_type: string;
  price_cents: number;
  anchor_price_cents: number | null;
  label: string | null;
  is_active: boolean;
  valid_from: string | null;
  valid_until: string | null;
  discount_percent: number | null;
  discount_label: string | null;
  pricing_tier: string | null;
  access_period_key: string | null;
  checkout_label: string | null;
  internal_notes: string | null;
}

interface AccessPeriod {
  id: string;
  access_period_key: string;
  label: string;
  short_label: string | null;
  valid_from: string;
  valid_until: string;
  default_price_cents: number | null;
  sort_order: number;
  is_active: boolean;
}

const PRICING_TIERS = ["beta_free", "founding_student", "standard", "discounted", "custom"] as const;
type PricingTier = typeof PRICING_TIERS[number];

interface CourseRow { id: string; code: string; course_name: string }

const STATUS_LABEL: Record<string, string> = {
  draft_imported: "Draft (imported)",
  hipolabs_found: "HIPOLABS found",
  ai_enriched: "AI enriched",
  needs_review: "Needs review",
  approved: "Approved",
  live: "Live",
  hidden: "Hidden",
  rejected: "Rejected",
  active: "Live", // legacy
};

const STATUS_TONE: Record<string, string> = {
  draft_imported: "bg-slate-100 text-slate-700 border-slate-200",
  hipolabs_found: "bg-blue-50 text-blue-700 border-blue-200",
  ai_enriched: "bg-violet-50 text-violet-700 border-violet-200",
  needs_review: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  live: "bg-emerald-600 text-white border-emerald-600",
  hidden: "bg-slate-200 text-slate-700 border-slate-300",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  active: "bg-emerald-600 text-white border-emerald-600",
};

// ── HIPOLABS helpers ──────────────────────────────────────────────────
const HIPOLABS_LABEL: Record<string, string> = {
  not_started: "Not started",
  found_single_match: "Single match",
  needs_manual_match: "Needs manual match",
  no_match: "No match",
  error: "Error",
};
const HIPOLABS_TONE: Record<string, string> = {
  not_started: "bg-slate-100 text-slate-600",
  found_single_match: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  needs_manual_match: "bg-amber-50 text-amber-800 border border-amber-200",
  no_match: "bg-rose-50 text-rose-700 border border-rose-200",
  error: "bg-rose-100 text-rose-800 border border-rose-300",
};

function HipolabsBadge({ status }: { status: string | null | undefined }) {
  const s = status || "not_started";
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${HIPOLABS_TONE[s] || HIPOLABS_TONE.not_started}`}>
      {HIPOLABS_LABEL[s] || s}
    </span>
  );
}

function isSuspiciousDomain(domain: string | null | undefined): boolean {
  if (!domain) return false;
  const d = domain.toLowerCase();
  if (!d.includes(".")) return true;
  if (/(bit\.ly|tinyurl|goo\.gl)/.test(d)) return true;
  return false;
}

function isMissingEdu(c: Campus): boolean {
  if (!c.email_domain && !(c.domains?.length)) return false;
  const all = [c.email_domain, ...(c.domains || [])].filter(Boolean) as string[];
  return !all.some(d => d.toLowerCase().endsWith(".edu"));
}

async function invokeHipolabs(payload: {
  campus_id?: string;
  campus_ids?: string[];
  selected_match?: HipolabsMatch;
}) {
  const { data, error } = await supabase.functions.invoke("hipolabs-lookup", {
    body: payload,
  });
  if (error) throw error;
  return data;
}

async function invokeAIEnrich(payload: { campus_id?: string; campus_ids?: string[] }) {
  const { data, error } = await supabase.functions.invoke("campus-ai-enrichment", { body: payload });
  if (error) throw error;
  return data;
}

const AI_LABEL: Record<string, string> = {
  not_started: "Not started",
  enriched: "Enriched",
  needs_review: "Needs review",
  failed: "Failed",
};
const AI_TONE: Record<string, string> = {
  not_started: "bg-slate-100 text-slate-600",
  enriched: "bg-violet-50 text-violet-700 border border-violet-200",
  needs_review: "bg-amber-50 text-amber-800 border border-amber-200",
  failed: "bg-rose-100 text-rose-800 border border-rose-300",
};
function AIBadge({ status }: { status: string | null | undefined }) {
  const s = status || "not_started";
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${AI_TONE[s] || AI_TONE.not_started}`}>
      {AI_LABEL[s] || s}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABEL[status] || status;
  const tone = STATUS_TONE[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${tone}`}>
      {label}
    </span>
  );
}

function ColorSwatches({ c }: { c: Campus }) {
  const colors = [c.color_primary, c.color_secondary, c.color_tertiary].filter(Boolean) as string[];
  if (!colors.length) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex gap-1">
      {colors.map((col, i) => (
        <span
          key={i}
          className="w-5 h-5 rounded-sm border border-slate-200 shadow-sm"
          style={{ background: col }}
          title={col}
        />
      ))}
    </div>
  );
}

// ── Data Hooks ────────────────────────────────────────────────────────
function useCampusData() {
  const campusesQ = useQuery({
    queryKey: ["v2-campus-marketing-campuses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campuses")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Campus[];
    },
  });

  const coursesQ = useQuery({
    queryKey: ["v2-campus-marketing-courses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("courses").select("id, code, course_name");
      if (error) throw error;
      return (data ?? []) as CourseRow[];
    },
  });

  const campusCoursesQ = useQuery({
    queryKey: ["v2-campus-marketing-campus-courses"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("campus_courses")
        .select("*");
      if (error) throw error;
      return (data ?? []) as CampusCourseRow[];
    },
  });

  const pricingQ = useQuery({
    queryKey: ["v2-campus-marketing-pricing"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("campus_pricing")
        .select("*");
      if (error) throw error;
      return (data ?? []) as PricingRow[];
    },
  });

  const accessPeriodsQ = useQuery({
    queryKey: ["v2-campus-marketing-access-periods"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("access_periods")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as AccessPeriod[];
    },
  });

  const signalsQ = useQuery({
    queryKey: ["v2-campus-marketing-signals"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("campus_signals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as CampusSignal[];
    },
  });

  return { campusesQ, coursesQ, campusCoursesQ, pricingQ, accessPeriodsQ, signalsQ };
}

// ── Overview Cards ────────────────────────────────────────────────────
function OverviewCards({
  campuses, campusCourses, pricing, onPick,
}: {
  campuses: Campus[];
  campusCourses: CampusCourseRow[];
  pricing: PricingRow[];
  onPick?: (view: string) => void;
}) {
  const [showMore, setShowMore] = useState(false);
  const { primary, more } = useMemo(() => {
    const ccByCampus = new Map<string, CampusCourseRow[]>();
    campusCourses.forEach(cc => {
      const arr = ccByCampus.get(cc.campus_id) || [];
      arr.push(cc); ccByCampus.set(cc.campus_id, arr);
    });
    const priceByCampus = new Map<string, PricingRow[]>();
    pricing.forEach(p => {
      if (!p.campus_id) return;
      const arr = priceByCampus.get(p.campus_id) || [];
      arr.push(p); priceByCampus.set(p.campus_id, arr);
    });

    const total = campuses.length;
    const missingDomain = campuses.filter(c =>
      !c.domains?.length && !c.email_domain && c.status !== "rejected"
    ).length;
    const hipolabsNotRun = campuses.filter(c =>
      (!c.hipolabs_status || c.hipolabs_status === "not_started") && c.status !== "rejected"
    ).length;
    const needsEnrichment = campuses.filter(c =>
      !c.enriched_at && c.status !== "rejected"
    ).length;
    const needsReview = campuses.filter(c => c.status === "needs_review").length;
    const approvedHidden = campuses.filter(c =>
      c.status === "approved" && !c.is_active
    ).length;
    const live = campuses.filter(c =>
      c.status === "live" || (c.status === "active" && c.is_active)
    ).length;
    const missingCourses = campuses.filter(c => {
      const list = ccByCampus.get(c.id) || [];
      return list.length === 0 || list.some(x => !x.local_course_code);
    }).length;
    const missingPricing = campuses.filter(c => {
      const list = priceByCampus.get(c.id) || [];
      return list.filter(x => x.is_active).length === 0;
    }).length;

    return {
      primary: [
        { key: "all", label: "Total campuses", value: total, icon: Building2, tone: "text-slate-700" },
        { key: "hipolabs_not_run", label: "HIPOLABS not run", value: hipolabsNotRun, icon: Globe, tone: "text-blue-600" },
        { key: "missing_domain", label: "Missing domain", value: missingDomain, icon: AlertTriangle, tone: "text-amber-600" },
        { key: "needs_ai", label: "Needs AI", value: needsEnrichment, icon: Sparkles, tone: "text-violet-600" },
        { key: "missing_courses", label: "Missing courses", value: missingCourses, icon: ShieldCheck, tone: "text-rose-600" },
        { key: "missing_pricing", label: "Missing pricing", value: missingPricing, icon: DollarSign, tone: "text-rose-600" },
        { key: "approved_hidden", label: "Ready to publish", value: approvedHidden, icon: EyeOff, tone: "text-emerald-600" },
      ],
      more: [
        { key: "ready_for_review", label: "Needs review", value: needsReview, icon: AlertTriangle, tone: "text-amber-600" },
        { key: "live", label: "Live campuses", value: live, icon: Radio, tone: "text-emerald-600" },
      ],
    };
  }, [campuses, campusCourses, pricing]);

  const renderCard = (s: { key: string; label: string; value: number; icon: any; tone: string }) => (
    <button
      key={s.key}
      onClick={() => onPick?.(s.key)}
      className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-400 hover:shadow-sm transition-all"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{s.label}</p>
          <p className="text-2xl font-semibold mt-1">{s.value}</p>
        </div>
        <s.icon className={`w-4 h-4 ${s.tone}`} />
      </div>
    </button>
  );

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
        {primary.map(renderCard)}
      </div>
      <div>
        <button
          onClick={() => setShowMore(v => !v)}
          className="text-xs text-muted-foreground hover:text-slate-900 transition-colors"
        >
          {showMore ? "− Hide more metrics" : "+ More metrics"}
        </button>
        {showMore && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
            {more.map(renderCard)}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Saved view pills ──────────────────────────────────────────────────
const SAVED_VIEWS: Array<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "hipolabs_not_run", label: "HIPOLABS Not Run" },
  { key: "missing_domain", label: "Missing Domain" },
  { key: "needs_ai", label: "Needs AI" },
  { key: "missing_courses", label: "Missing Courses" },
  { key: "missing_pricing", label: "Missing Pricing" },
  { key: "ready_for_review", label: "Ready for Review" },
  { key: "approved_hidden", label: "Approved Hidden" },
  { key: "live", label: "Live" },
  { key: "tier_1", label: "Tier 1" },
  { key: "international", label: "International" },
];

function applySavedView(view: string): Filters {
  const base = { ...DEFAULT_FILTERS };
  switch (view) {
    case "hipolabs_not_run": base.missing = "hipolabs_not_run"; break;
    case "missing_domain": base.missing = "missing_domain"; break;
    case "needs_ai": base.enrichment = "not_enriched"; break;
    case "missing_courses": base.missing = "missing_courses"; break;
    case "missing_pricing": base.missing = "missing_pricing"; break;
    case "ready_for_review": base.status = "needs_review"; break;
    case "approved_hidden": base.approved = "approved"; base.visibility = "hidden"; break;
    case "live": base.visibility = "live"; break;
    case "tier_1": base.priorityTier = "tier_1"; break;
    case "international": base.intl = "international"; break;
  }
  return base;
}

function detectActiveView(f: Filters): string {
  // Only treat as a saved view if it matches that preset exactly (ignoring search/sort).
  for (const v of SAVED_VIEWS) {
    const preset = applySavedView(v.key);
    const keys: (keyof Filters)[] = [
      "status", "enrichment", "pricingTier", "missing", "approved", "visibility",
      "courseCode", "outreach", "priorityTier", "adoptionTrack", "intl", "institutionType",
    ];
    if (keys.every(k => preset[k] === f[k])) return v.key;
  }
  return "";
}

function SavedViewPills({
  filters, setFilters, onAdvancedToggle, advancedOpen, resultCount,
}: {
  filters: Filters;
  setFilters: (f: Filters) => void;
  onAdvancedToggle: () => void;
  advancedOpen: boolean;
  resultCount: number;
}) {
  const active = detectActiveView(filters);
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, slug, domain, mascot…"
            className="pl-8 h-9"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">{resultCount} results</span>
        <Button variant="outline" size="sm" onClick={onAdvancedToggle}>
          {advancedOpen ? "Hide" : "Advanced"} filters
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SAVED_VIEWS.map(v => {
          const isActive = active === v.key || (v.key === "all" && !active && !filters.search);
          return (
            <button
              key={v.key}
              onClick={() => setFilters({ ...applySavedView(v.key), search: filters.search, sortBy: filters.sortBy })}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                isActive
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
              }`}
            >
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Filters ────────────────────────────────────────────────────────────
interface Filters {
  search: string;
  status: string;
  enrichment: string;
  pricingTier: string;
  missing: string;
  approved: string;
  visibility: string;
  courseCode: string;
  outreach: string;
  priorityTier: string;
  adoptionTrack: string;
  intl: string;
  institutionType: string;
  sortBy: string;
}

const DEFAULT_FILTERS: Filters = {
  search: "", status: "all", enrichment: "all", pricingTier: "all",
  missing: "all", approved: "all", visibility: "all", courseCode: "all",
  outreach: "all", priorityTier: "all", adoptionTrack: "all",
  intl: "all", institutionType: "all", sortBy: "updated",
};

function FiltersBar({
  filters, setFilters, courseCodes,
}: {
  filters: Filters;
  setFilters: (f: Filters) => void;
  courseCodes: string[];
}) {
  const update = (key: keyof Filters, value: string) =>
    setFilters({ ...filters, [key]: value });

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, slug, domain, mascot…"
            className="pl-8 h-9"
            value={filters.search}
            onChange={(e) => update("search", e.target.value)}
          />
        </div>
        <Button variant="ghost" size="sm" onClick={() => setFilters(DEFAULT_FILTERS)}>
          <X className="w-3.5 h-3.5 mr-1" /> Reset
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
        <FilterSelect label="Status" value={filters.status} onChange={(v) => update("status", v)}
          options={[
            { value: "all", label: "All statuses" },
            ...Object.entries(STATUS_LABEL).filter(([k]) => k !== "active")
              .map(([k, l]) => ({ value: k, label: l })),
          ]} />
        <FilterSelect label="Enrichment" value={filters.enrichment} onChange={(v) => update("enrichment", v)}
          options={[
            { value: "all", label: "Any" },
            { value: "enriched", label: "Enriched" },
            { value: "not_enriched", label: "Not enriched" },
          ]} />
        <FilterSelect label="Pricing tier" value={filters.pricingTier} onChange={(v) => update("pricingTier", v)}
          options={[
            { value: "all", label: "Any tier" },
            { value: "beta", label: "Beta" },
            { value: "fall", label: "Fall" },
            { value: "spring", label: "Spring" },
            { value: "summer", label: "Summer" },
            { value: "none", label: "No pricing" },
          ]} />
        <FilterSelect label="Course code" value={filters.courseCode} onChange={(v) => update("courseCode", v)}
          options={[
            { value: "all", label: "Any course" },
            ...courseCodes.map(c => ({ value: c, label: c })),
          ]} />
        <FilterSelect label="Missing data" value={filters.missing} onChange={(v) => update("missing", v)}
          options={[
            { value: "all", label: "Any" },
            { value: "missing_courses", label: "Missing course codes" },
            { value: "missing_pricing", label: "Missing pricing" },
            { value: "missing_brand", label: "Missing brand" },
            { value: "missing_domain", label: "Missing domain" },
            { value: "hipolabs_not_run", label: "HIPOLABS not run" },
          ]} />
        <FilterSelect label="Approval" value={filters.approved} onChange={(v) => update("approved", v)}
          options={[
            { value: "all", label: "Any" },
            { value: "approved", label: "Approved" },
            { value: "not_approved", label: "Not approved" },
          ]} />
        <FilterSelect label="Visibility" value={filters.visibility} onChange={(v) => update("visibility", v)}
          options={[
            { value: "all", label: "Any" },
            { value: "live", label: "Live" },
            { value: "hidden", label: "Hidden" },
          ]} />
        <FilterSelect label="Outreach" value={filters.outreach} onChange={(v) => update("outreach", v)}
          options={[
            { value: "all", label: "Any" },
            { value: "ready_for_manual_outreach", label: "Ready for outreach" },
            { value: "needs_professor_lead", label: "Needs professor lead" },
            { value: "needs_bap_lead", label: "Needs BAP lead" },
            { value: "greek_leads_needed", label: "Needs Greek research" },
            { value: "high_priority", label: "High priority" },
            { value: "in_campaign", label: "In campaign" },
            { value: "paused", label: "Paused" },
            { value: "not_started", label: "Not started" },
          ]} />
        <FilterSelect label="Priority tier" value={filters.priorityTier} onChange={(v) => update("priorityTier", v)}
          options={[
            { value: "all", label: "Any tier" },
            { value: "tier_1", label: "Tier 1" },
            { value: "tier_2", label: "Tier 2" },
            { value: "tier_3", label: "Tier 3" },
            { value: "tier_4", label: "Tier 4" },
          ]} />
        <FilterSelect label="Adoption track" value={filters.adoptionTrack} onChange={(v) => update("adoptionTrack", v)}
          options={[
            { value: "all", label: "Any" },
            { value: "intro", label: "Intro only" },
            { value: "intermediate", label: "Intermediate only" },
            { value: "both", label: "Both tracks" },
            { value: "none", label: "No tracks" },
          ]} />
        <FilterSelect label="Region" value={filters.intl} onChange={(v) => update("intl", v)}
          options={[
            { value: "all", label: "Any" },
            { value: "us", label: "US only" },
            { value: "international", label: "International" },
          ]} />
        <FilterSelect label="Institution" value={filters.institutionType} onChange={(v) => update("institutionType", v)}
          options={[
            { value: "all", label: "Any" },
            ...INSTITUTION_TYPES.map(t => ({ value: t, label: t.replace("_", " ") })),
          ]} />
        <FilterSelect label="Sort by" value={filters.sortBy} onChange={(v) => update("sortBy", v)}
          options={[
            { value: "updated", label: "Updated (newest)" },
            { value: "priority", label: "Priority score" },
            { value: "name", label: "Name (A→Z)" },
            { value: "adoption_total", label: "Adoption total" },
          ]} />
      </div>
    </div>
  );
}

function FilterSelect({
  label, value, onChange, options,
}: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">{label}</label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

// ── AI Enrichment Tab ────────────────────────────────────────────────
function AIEnrichmentTab({ campus, onChanged }: { campus: Campus; onChanged: () => void }) {
  const { toast } = useToast();
  const [running, setRunning] = useState(false);
  const status = campus.ai_enrichment_status || "not_started";
  const raw = (campus.ai_enrichment_raw_json || {}) as {
    raw?: any;
    theme_validation?: { ok: boolean; warnings: string[] };
    generated_at?: string;
  };
  const theme = (campus.generated_theme_json || {}) as any;
  const warnings = raw.theme_validation?.warnings || [];

  const run = async () => {
    setRunning(true);
    try {
      const res: any = await invokeAIEnrich({ campus_id: campus.id });
      const r = res?.results?.[0];
      if (r?.status === "failed") {
        toast({ title: "Enrichment failed", description: r.error, variant: "destructive" });
      } else {
        toast({
          title: "AI enrichment complete",
          description: `${r?.course_count ?? 0} course mappings · ${r?.theme_warnings?.length ? "needs review" : "clean theme"}`,
        });
      }
      onChanged();
    } catch (e: any) {
      toast({ title: "Enrichment failed", description: e.message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  };

  return (
    <TabsContent value="ai" className="space-y-4 mt-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Status</p>
          <AIBadge status={status} />
          {raw.generated_at && (
            <p className="text-[10px] text-muted-foreground mt-1">
              Last run: {new Date(raw.generated_at).toLocaleString()}
            </p>
          )}
        </div>
        <Button size="sm" onClick={run} disabled={running}>
          {running ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1.5" />}
          {status === "not_started" ? "Run AI Enrichment" : "Re-run AI Enrichment"}
        </Button>
      </div>

      {warnings.length > 0 && (
        <div className="p-3 rounded border border-amber-200 bg-amber-50 text-xs text-amber-900">
          <div className="flex items-center gap-1.5 font-semibold mb-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Theme review needed
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}

      {campus.enrichment_confidence_notes && (
        <div className="p-3 rounded border border-slate-200 bg-slate-50 text-xs text-slate-700">
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">AI confidence notes</div>
          {campus.enrichment_confidence_notes}
        </div>
      )}

      {theme?.ui && (
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-2">Generated theme preview</p>
          <div className="rounded-lg overflow-hidden border border-slate-200">
            <div className="p-5" style={{ background: theme.ui.background, color: theme.ui.text_primary }}>
              <div className="text-[10px] opacity-70 uppercase tracking-wider">{campus.short_name || campus.name}</div>
              <div className="text-xl font-semibold mt-1">Survive Accounting</div>
              <div className="text-xs mt-1" style={{ color: theme.ui.text_secondary }}>
                Pass the exam. Keep your sanity.
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  className="px-3 py-1.5 text-xs font-semibold rounded"
                  style={{ background: theme.ui.cta, color: theme.ui.cta_text }}
                >
                  Get the pass
                </button>
                <span
                  className="px-2 py-1 text-[10px] rounded border"
                  style={{ borderColor: theme.ui.border, background: theme.ui.surface, color: theme.ui.text_primary }}
                >
                  Go {campus.mascot || "Team"}!
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 p-3 bg-white">
              {(["primary", "secondary", "tertiary"] as const).map((k) => (
                <div key={k} className="text-[10px]">
                  <div className="h-7 rounded border border-slate-200" style={{ background: theme.brand?.[k] }} />
                  <div className="mt-1 text-muted-foreground">{k}: {theme.brand?.[k] || "—"}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground">
            mode: <strong>{theme.theme_mode}</strong> · safe_to_use: <strong>{String(theme.safe_to_use)}</strong>
            {theme.contrast_notes && <> · {theme.contrast_notes}</>}
          </div>
        </div>
      )}

      {raw.raw && (
        <details className="border border-slate-200 rounded">
          <summary className="px-3 py-2 text-xs cursor-pointer bg-slate-50">Raw AI response</summary>
          <pre className="p-3 text-[10px] overflow-auto max-h-80">{JSON.stringify(raw.raw, null, 2)}</pre>
        </details>
      )}
    </TabsContent>
  );
}

// ── HIPOLABS Tab ─────────────────────────────────────────────────────
function HipolabsTab({ campus, onChanged }: { campus: Campus; onChanged: () => void }) {
  const { toast } = useToast();
  const [running, setRunning] = useState(false);
  const [selecting, setSelecting] = useState<string | null>(null);

  const raw = (campus.hipolabs_raw_json || {}) as {
    matches?: HipolabsMatch[]; query_name?: string; fetched_at?: string; match_count?: number;
  };
  const matches = raw.matches || [];
  const status = campus.hipolabs_status || "not_started";

  const runLookup = async () => {
    setRunning(true);
    try {
      await invokeHipolabs({ campus_id: campus.id });
      toast({ title: "HIPOLABS lookup complete" });
      onChanged();
    } catch (e: any) {
      toast({ title: "Lookup failed", description: e.message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  };

  const selectMatch = async (m: HipolabsMatch) => {
    setSelecting(m.name);
    try {
      await invokeHipolabs({ campus_id: campus.id, selected_match: m });
      toast({ title: "Match saved", description: m.name });
      onChanged();
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally {
      setSelecting(null);
    }
  };

  return (
    <TabsContent value="hipolabs" className="space-y-4 mt-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Status</p>
          <HipolabsBadge status={status} />
          {raw.fetched_at && (
            <p className="text-[10px] text-muted-foreground mt-1">
              Last run: {new Date(raw.fetched_at).toLocaleString()}
              {raw.match_count != null && ` · ${raw.match_count} match${raw.match_count === 1 ? "" : "es"}`}
            </p>
          )}
        </div>
        <Button size="sm" onClick={runLookup} disabled={running}>
          {running ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 mr-1.5" />}
          {raw.matches ? "Re-run lookup" : "Run HIPOLABS lookup"}
        </Button>
      </div>

      {status === "no_match" && (
        <div className="p-3 rounded border border-rose-200 bg-rose-50 text-xs text-rose-800 flex gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            No HIPOLABS results for <strong>{raw.query_name || campus.name}</strong>.
            Try editing the short name in Identity, then re-run.
          </div>
        </div>
      )}

      {status === "needs_manual_match" && (
        <div className="p-3 rounded border border-amber-200 bg-amber-50 text-xs text-amber-900 flex gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>Multiple matches found. Pick the correct university below.</div>
        </div>
      )}

      {matches.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
            Matches ({matches.length})
          </p>
          {matches.map((m, i) => {
            const eduDomain = (m.domains || []).find(d => d.toLowerCase().endsWith(".edu"));
            const isSelected = !!campus.email_domain && (m.domains || []).includes(campus.email_domain);
            return (
              <div key={i}
                className={`border rounded p-3 text-xs ${isSelected ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="font-semibold text-sm flex items-center gap-2">
                      {m.name}
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {m["state-province"] || "—"} · {m.country || "—"}
                    </div>
                    {(m.domains?.length ?? 0) > 0 && (
                      <div className="mt-1.5 space-x-1">
                        {m.domains!.map(d => (
                          <span key={d}
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] border ${
                              d.toLowerCase().endsWith(".edu")
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            }`}>
                            {d}
                          </span>
                        ))}
                        {!eduDomain && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-700">
                            <AlertTriangle className="w-3 h-3" /> no .edu
                          </span>
                        )}
                      </div>
                    )}
                    {(m.web_pages?.length ?? 0) > 0 && (
                      <div className="mt-1 text-[11px] text-blue-600">{m.web_pages![0]}</div>
                    )}
                  </div>
                  {matches.length > 1 && (
                    <Button size="sm" variant={isSelected ? "secondary" : "outline"}
                      disabled={!!selecting} onClick={() => selectMatch(m)}>
                      {selecting === m.name ? <Loader2 className="w-3 h-3 animate-spin" /> : "Use this"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {status === "not_started" && !matches.length && (
        <p className="text-xs text-muted-foreground">
          Run a lookup to fetch domains and website from HIPOLABS using the campus name
          {campus.short_name ? ` ("${campus.short_name}")` : ""}.
        </p>
      )}
    </TabsContent>
  );
}

// ── Publishing Panel (preview + approve/hide for landing page) ───────
const LANDING_LABEL: Record<string, string> = {
  hidden: "Hidden",
  needs_review: "Needs review",
  approved: "Approved (not live)",
  live: "Live",
};
const LANDING_TONE: Record<string, string> = {
  hidden: "bg-slate-200 text-slate-700 border-slate-300",
  needs_review: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-blue-50 text-blue-700 border-blue-200",
  live: "bg-emerald-600 text-white border-emerald-600",
};

function checkLandingRequirements(
  campus: Campus,
  priceRows: PricingRow[],
  courseRows: CampusCourseRow[],
): { ok: boolean; warnings: string[] } {
  const warnings: string[] = [];
  if (!campus.email_domain && !(campus.domains?.length)) warnings.push("No email domain");
  if (!courseRows.length || courseRows.every(c => !c.local_course_code)) warnings.push("No local course codes mapped");
  const theme = campus.generated_theme_json as any;
  if (!theme?.ui?.background) warnings.push("No generated theme JSON");
  if (!priceRows.some(p => p.is_active)) warnings.push("No active pricing");
  if ((campus.confidence_score ?? 0) < 60) warnings.push(`Low confidence score (${campus.confidence_score ?? 0}/100)`);
  if (campus.ai_enrichment_status !== "enriched") warnings.push(`AI enrichment not reviewed (status: ${campus.ai_enrichment_status || "not_started"})`);
  return { ok: warnings.length === 0, warnings };
}

function PublishingPanel({
  campus, priceRows, courseRows, previewUrl, publicUrl, onSetLandingStatus, saving,
}: {
  campus: Campus;
  priceRows: PricingRow[];
  courseRows: CampusCourseRow[];
  previewUrl: string;
  publicUrl: string;
  onSetLandingStatus: (s: "hidden" | "needs_review" | "approved" | "live") => Promise<void>;
  saving: boolean;
}) {
  const { toast } = useToast();
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [override, setOverride] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const landing = campus.landing_page_status || "hidden";
  const req = useMemo(
    () => checkLandingRequirements(campus, priceRows, courseRows),
    [campus, priceRows, courseRows],
  );

  const copy = async (url: string, label: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: `${label} copied` });
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const goLive = async () => {
    if (!req.ok && !override) {
      toast({
        title: "Cannot go live",
        description: "Required fields missing — check the override box if you really want to publish.",
        variant: "destructive",
      });
      return;
    }
    if (!req.ok && override) {
      const sure = window.confirm(
        `Publishing with ${req.warnings.length} unresolved warning(s):\n\n• ${req.warnings.join("\n• ")}\n\nProceed?`,
      );
      if (!sure) return;
    }
    await onSetLandingStatus("live");
    setOverride(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">Landing</span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${LANDING_TONE[landing] || LANDING_TONE.hidden}`}>
            {LANDING_LABEL[landing] || landing}
          </span>
        </div>
        <div className="inline-flex items-center rounded border border-slate-200 overflow-hidden">
          <button
            className={`px-2 py-1 text-[11px] flex items-center gap-1 ${device === "desktop" ? "bg-slate-900 text-white" : "bg-white text-slate-700"}`}
            onClick={() => setDevice("desktop")}>
            <Monitor className="w-3 h-3" /> Desktop
          </button>
          <button
            className={`px-2 py-1 text-[11px] flex items-center gap-1 ${device === "mobile" ? "bg-slate-900 text-white" : "bg-white text-slate-700"}`}
            onClick={() => setDevice("mobile")}>
            <Smartphone className="w-3 h-3" /> Mobile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <button onClick={() => copy(previewUrl, "Preview URL")}
          className="border border-slate-200 rounded px-2 py-1.5 flex items-center gap-1.5 hover:bg-slate-50 truncate">
          <Copy className="w-3 h-3 shrink-0" /> Copy preview URL
        </button>
        <button onClick={() => copy(publicUrl, "Public URL")}
          className="border border-slate-200 rounded px-2 py-1.5 flex items-center gap-1.5 hover:bg-slate-50 truncate">
          <Copy className="w-3 h-3 shrink-0" /> Copy public URL
        </button>
        <a href={previewUrl} target="_blank" rel="noopener noreferrer"
          className="border border-slate-200 rounded px-2 py-1.5 flex items-center gap-1.5 hover:bg-slate-50 truncate">
          <ExternalLink className="w-3 h-3 shrink-0" /> Open preview
        </a>
        <a href={publicUrl} target="_blank" rel="noopener noreferrer"
          className="border border-slate-200 rounded px-2 py-1.5 flex items-center gap-1.5 hover:bg-slate-50 truncate">
          <ExternalLink className="w-3 h-3 shrink-0" /> Open public
        </a>
      </div>

      <div className="bg-slate-100 rounded border border-slate-200 p-2 flex justify-center">
        <div
          className="bg-white shadow-sm overflow-hidden rounded border border-slate-200"
          style={{
            width: device === "desktop" ? "100%" : 390,
            maxWidth: "100%",
            height: device === "desktop" ? 520 : 640,
          }}>
          <iframe
            key={iframeKey}
            src={previewUrl}
            title="Landing preview"
            className="w-full h-full"
            sandbox="allow-same-origin allow-scripts"
          />
        </div>
      </div>
      <div className="flex justify-end">
        <button onClick={() => setIframeKey(k => k + 1)}
          className="text-[11px] text-blue-600 hover:underline inline-flex items-center gap-1">
          <RefreshCw className="w-3 h-3" /> Reload preview
        </button>
      </div>

      {!req.ok && (
        <div className="rounded border border-amber-200 bg-amber-50 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 mb-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Not ready to publish ({req.warnings.length})
          </div>
          <ul className="list-disc pl-5 text-xs text-amber-900 space-y-0.5">
            {req.warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
          <label className="flex items-center gap-2 mt-3 text-xs text-amber-900">
            <input type="checkbox" checked={override} onChange={e => setOverride(e.target.checked)} />
            Override and publish anyway (I'll confirm)
          </label>
        </div>
      )}
      {req.ok && (
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2 text-xs text-emerald-800 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> All requirements met. Safe to publish.
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <Button variant="outline" size="sm" disabled={saving}
          onClick={() => onSetLandingStatus("hidden")}>
          <EyeOff className="w-3.5 h-3.5 mr-1.5" /> Hide / Unpublish
        </Button>
        <Button variant="outline" size="sm" disabled={saving}
          onClick={() => onSetLandingStatus("approved")}>
          <ShieldCheck className="w-3.5 h-3.5 mr-1.5" /> Approve (not live)
        </Button>
        <Button size="sm" disabled={saving || (!req.ok && !override)}
          onClick={goLive}
          className="bg-emerald-700 hover:bg-emerald-800">
          <Radio className="w-3.5 h-3.5 mr-1.5" /> Approve for live
        </Button>
      </div>
    </div>
  );
}


// ── Pricing Editor (drawer) ───────────────────────────────────────────
const EMPTY_PRICE = {
  pricing_tier: "standard" as PricingTier,
  product_type: "semester_pass",
  access_period_key: "",
  price_dollars: "",
  anchor_dollars: "",
  discount_label: "",
  checkout_label: "",
  internal_notes: "",
  is_active: true,
};

function PricingEditor({
  campusId, priceRows, accessPeriods, onChanged,
}: {
  campusId: string;
  priceRows: PricingRow[];
  accessPeriods: AccessPeriod[];
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [draft, setDraft] = useState(EMPTY_PRICE);
  const [saving, setSaving] = useState(false);

  const periodByKey = useMemo(
    () => new Map(accessPeriods.map(p => [p.access_period_key, p])),
    [accessPeriods],
  );

  const onPickPeriod = (key: string) => {
    const p = periodByKey.get(key);
    setDraft(d => ({
      ...d,
      access_period_key: key,
      price_dollars: p?.default_price_cents != null
        ? (p.default_price_cents / 100).toString()
        : d.price_dollars,
    }));
  };

  const addPricing = async () => {
    if (!draft.access_period_key) {
      toast({ title: "Pick an access period", variant: "destructive" });
      return;
    }
    const period = periodByKey.get(draft.access_period_key);
    if (!period) return;
    const priceCents = Math.round(parseFloat(draft.price_dollars || "0") * 100);
    const anchorCents = draft.anchor_dollars
      ? Math.round(parseFloat(draft.anchor_dollars) * 100)
      : null;
    setSaving(true);
    const { error } = await (supabase as any).from("campus_pricing").insert({
      campus_id: campusId,
      product_type: draft.product_type,
      pricing_tier: draft.pricing_tier,
      access_period_key: draft.access_period_key,
      price_cents: priceCents,
      anchor_price_cents: anchorCents,
      discount_label: draft.discount_label || null,
      checkout_label: draft.checkout_label || null,
      label: period.label,
      internal_notes: draft.internal_notes || null,
      valid_from: period.valid_from,
      valid_until: period.valid_until,
      is_active: draft.is_active,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Failed to save", description: error.message, variant: "destructive" });
      return;
    }
    setDraft(EMPTY_PRICE);
    onChanged();
    toast({ title: "Pricing added" });
  };

  const togglePriceActive = async (id: string, next: boolean) => {
    const { error } = await (supabase as any)
      .from("campus_pricing").update({ is_active: next }).eq("id", id);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
      return;
    }
    onChanged();
  };

  const deletePrice = async (id: string) => {
    if (!confirm("Delete this pricing row?")) return;
    const { error } = await (supabase as any).from("campus_pricing").delete().eq("id", id);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
      return;
    }
    onChanged();
  };

  return (
    <div className="space-y-4">
      {priceRows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No campus-specific pricing yet.</p>
      ) : (
        <div className="border border-slate-200 rounded">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tier</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Anchor</TableHead>
                <TableHead>Discount label</TableHead>
                <TableHead>Window</TableHead>
                <TableHead className="text-center">Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {priceRows.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="text-xs">{p.pricing_tier || "—"}</TableCell>
                  <TableCell className="text-xs">{p.access_period_key || "—"}</TableCell>
                  <TableCell className="text-xs">${(p.price_cents / 100).toFixed(0)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {p.anchor_price_cents != null ? `$${(p.anchor_price_cents / 100).toFixed(0)}` : "—"}
                  </TableCell>
                  <TableCell className="text-xs">{p.discount_label || "—"}</TableCell>
                  <TableCell className="text-[11px] text-muted-foreground">
                    {p.valid_from ? new Date(p.valid_from).toLocaleDateString() : "—"} →{" "}
                    {p.valid_until ? new Date(p.valid_until).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch checked={p.is_active}
                      onCheckedChange={(v) => togglePriceActive(p.id, v)} />
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-rose-600"
                      onClick={() => deletePrice(p.id)}>Delete</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="border border-dashed border-slate-300 rounded p-3 space-y-3 bg-slate-50">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Add pricing</p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-[11px]">Access period</Label>
            <Select value={draft.access_period_key} onValueChange={onPickPeriod}>
              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Pick period" /></SelectTrigger>
              <SelectContent>
                {accessPeriods.map(p => (
                  <SelectItem key={p.access_period_key} value={p.access_period_key}>
                    {p.short_label || p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[11px]">Pricing tier</Label>
            <Select value={draft.pricing_tier}
              onValueChange={(v) => setDraft(d => ({ ...d, pricing_tier: v as PricingTier }))}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PRICING_TIERS.map(t => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[11px]">Price ($)</Label>
            <Input className="h-8 text-xs" type="number" min="0" step="1"
              value={draft.price_dollars}
              onChange={(e) => setDraft(d => ({ ...d, price_dollars: e.target.value }))} />
          </div>
          <div>
            <Label className="text-[11px]">Anchor price ($, optional)</Label>
            <Input className="h-8 text-xs" type="number" min="0" step="1"
              value={draft.anchor_dollars}
              onChange={(e) => setDraft(d => ({ ...d, anchor_dollars: e.target.value }))} />
          </div>
          <div>
            <Label className="text-[11px]">Discount label</Label>
            <Input className="h-8 text-xs" placeholder="50% off"
              value={draft.discount_label}
              onChange={(e) => setDraft(d => ({ ...d, discount_label: e.target.value }))} />
          </div>
          <div>
            <Label className="text-[11px]">Checkout label</Label>
            <Input className="h-8 text-xs" placeholder="Fall 2026 Pass"
              value={draft.checkout_label}
              onChange={(e) => setDraft(d => ({ ...d, checkout_label: e.target.value }))} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={draft.is_active}
            onCheckedChange={(v) => setDraft(d => ({ ...d, is_active: v }))} />
          <span className="text-xs">Active</span>
          <div className="ml-auto">
            <Button size="sm" disabled={saving} onClick={addPricing}>
              {saving ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : null}
              Add pricing
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CampusDetailDrawer({
  campus, courses, campusCourses, pricing, accessPeriods, signals, onClose, onChanged,
}: {
  campus: Campus | null;
  courses: CourseRow[];
  campusCourses: CampusCourseRow[];
  pricing: PricingRow[];
  accessPeriods: AccessPeriod[];
  signals: CampusSignal[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [quickRunning, setQuickRunning] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("summary");

  if (!campus) return null;

  const courseRows = campusCourses.filter(cc => cc.campus_id === campus.id);
  const priceRows = pricing.filter(p => p.campus_id === campus.id);
  const courseById = new Map(courses.map(c => [c.id, c]));

  const publicUrl = `${window.location.origin}/campus/${campus.slug}`;
  const previewUrl = `${window.location.origin}/admin/v2/campus-marketing/preview/${campus.slug}`;

  const setStatus = async (status: CampusStatus, extra: Partial<Campus> = {}) => {
    setSaving(true);
    const { error } = await (supabase as any)
      .from("campuses")
      .update({ status, ...extra })
      .eq("id", campus.id);
    setSaving(false);
    if (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return;
    }
    if (notes.trim()) {
      await (supabase as any).from("admin_notes").insert({
        entity_type: "campus", entity_id: campus.id, note: notes.trim(),
      });
      setNotes("");
    }
    toast({ title: "Updated", description: `Status set to ${STATUS_LABEL[status] || status}` });
    onChanged();
  };

  const setLandingStatus = async (
    landing_page_status: "hidden" | "needs_review" | "approved" | "live",
    extra: Partial<Campus> = {},
  ) => {
    setSaving(true);
    const update: any = {
      landing_page_status,
      ...extra,
    };
    if (landing_page_status === "live") {
      update.is_active = true;
      update.status = "live";
      update.landing_page_approved_at = new Date().toISOString();
    } else if (landing_page_status === "hidden") {
      update.is_active = false;
    }
    const { error } = await (supabase as any).from("campuses").update(update).eq("id", campus.id);
    setSaving(false);
    if (error) {
      toast({ title: "Update failed", description: error.message, variant: "destructive" });
      return;
    }
    if (notes.trim()) {
      await (supabase as any).from("admin_notes").insert({
        entity_type: "campus", entity_id: campus.id, note: `[landing:${landing_page_status}] ${notes.trim()}`,
      });
      setNotes("");
    }
    toast({ title: "Landing page updated", description: `Status set to ${landing_page_status}` });
    onChanged();
  };

  // ── Quick action runners (used by Launch Summary + action rail) ─────

  const runHipolabs = async () => {
    setQuickRunning("hipo");
    try { await invokeHipolabs({ campus_id: campus.id }); toast({ title: "HIPOLABS complete" }); onChanged(); }
    catch (e: any) { toast({ title: "HIPOLABS failed", description: e.message, variant: "destructive" }); }
    finally { setQuickRunning(null); }
  };
  const runAI = async () => {
    setQuickRunning("ai");
    try { await invokeAIEnrich({ campus_id: campus.id }); toast({ title: "AI enrichment complete" }); onChanged(); }
    catch (e: any) { toast({ title: "AI failed", description: e.message, variant: "destructive" }); }
    finally { setQuickRunning(null); }
  };
  const runRecompute = async () => {
    setQuickRunning("score");
    const { error } = await (supabase as any).rpc("recompute_campus_priority", { p_campus_id: campus.id });
    setQuickRunning(null);
    if (error) toast({ title: "Recompute failed", description: error.message, variant: "destructive" });
    else { toast({ title: "Score recomputed" }); onChanged(); }
  };

  // ── Launch checklist computation ────────────────────────────────────
  const courseRowsForCheck = campusCourses.filter(cc => cc.campus_id === campus.id);
  const priceRowsForCheck = pricing.filter(p => p.campus_id === campus.id && p.is_active);
  const checklist = [
    {
      key: "domain", label: "Domain found",
      state: (campus.email_domain || (campus.domains?.length ?? 0) > 0)
        ? (isSuspiciousDomain(campus.email_domain) || isMissingEdu(campus) ? "warning" : "complete")
        : "missing",
      hint: campus.email_domain || campus.domains?.[0] || "No domain on file",
    },
    {
      key: "hipolabs", label: "HIPOLABS complete",
      state: campus.hipolabs_status === "found_single_match" ? "complete"
        : campus.hipolabs_status === "needs_manual_match" ? "warning" : "missing",
      hint: HIPOLABS_LABEL[campus.hipolabs_status || "not_started"] || "Not started",
    },
    {
      key: "ai", label: "AI enrichment complete",
      state: campus.ai_enrichment_status === "enriched" ? "complete"
        : campus.ai_enrichment_status === "needs_review" ? "warning"
        : campus.enriched_at ? "complete" : "missing",
      hint: AI_LABEL[campus.ai_enrichment_status || "not_started"] || "Not started",
    },
    {
      key: "courses", label: "Course codes mapped",
      state: courseRowsForCheck.length === 0 ? "missing"
        : courseRowsForCheck.some(cc => !cc.local_course_code) ? "warning" : "complete",
      hint: `${courseRowsForCheck.length} mapping(s)`,
    },
    {
      key: "pricing", label: "Pricing active",
      state: priceRowsForCheck.length > 0 ? "complete" : "missing",
      hint: priceRowsForCheck.length > 0 ? `${priceRowsForCheck.length} active tier(s)` : "No active pricing",
    },
    {
      key: "landing_preview", label: "Landing preview generated",
      state: (campus.color_primary || campus.mascot) ? "complete" : "missing",
      hint: campus.color_primary ? "Theme ready" : "Needs branding",
    },
    {
      key: "landing_approved", label: "Landing approved",
      state: campus.status === "approved" || campus.status === "live" ? "complete"
        : campus.status === "needs_review" ? "warning" : "missing",
      hint: STATUS_LABEL[campus.status] || campus.status,
    },
    {
      key: "outreach", label: "Outreach notes started",
      state: (campus.outreach_notes || campus.outreach_status && campus.outreach_status !== "not_started")
        ? "complete" : "missing",
      hint: campus.outreach_status ? campus.outreach_status.replace(/_/g, " ") : "Not started",
    },
  ] as const;

  const nextAction = (() => {
    const m = checklist.find(c => c.state === "missing");
    if (!m) return { label: "Publish campus", action: "publish" };
    switch (m.key) {
      case "domain":
      case "hipolabs": return { label: "Run HIPOLABS lookup", action: "hipo" };
      case "ai": return { label: "Run AI enrichment", action: "ai" };
      case "courses": return { label: "Review course codes", action: "courses" };
      case "pricing": return { label: "Add pricing", action: "pricing" };
      case "landing_preview": return { label: "Preview landing page", action: "preview" };
      case "landing_approved": return { label: "Approve landing page", action: "approve" };
      case "outreach": return { label: "Start outreach notes", action: "outreach" };
      default: return { label: "Publish campus", action: "publish" };
    }
  })();

  const missingFields: string[] = [];
  if (!campus.institution_name && !campus.name) missingFields.push("institution_name");
  if (!campus.short_name) missingFields.push("short_name");
  if (!campus.country_code) missingFields.push("country_code");
  if (!campus.city) missingFields.push("city");
  if (!campus.state) missingFields.push("state");
  if (!campus.email_domain) missingFields.push("email_domain");
  if (!campus.color_primary) missingFields.push("color_primary");
  if (!campus.mascot) missingFields.push("mascot");
  if (!campus.priority_score) missingFields.push("priority_score");
  if (!campus.institution_type) missingFields.push("institution_type");



  // Action rail items
  const railActions: Array<{ key: string; label: string; icon: any; tone: string; onClick: () => void; running?: boolean; disabled?: boolean }> = [
    { key: "hipo", label: "HIPOLABS", icon: Zap, tone: "text-emerald-600", onClick: runHipolabs, running: quickRunning === "hipo" },
    { key: "ai", label: "AI Enrich", icon: Sparkles, tone: "text-violet-600", onClick: runAI, running: quickRunning === "ai" },
    { key: "score", label: "Recompute", icon: Calculator, tone: "text-sky-600", onClick: runRecompute, running: quickRunning === "score" },
    { key: "preview", label: "Preview", icon: Eye, tone: "text-slate-700", onClick: () => window.open(previewUrl, "_blank") },
    { key: "approve", label: "Approve", icon: ShieldCheck, tone: "text-indigo-600", onClick: () => setLandingStatus("approved"), disabled: saving || campus.status === "approved" || campus.status === "live" },
    { key: "publish", label: "Publish", icon: Rocket, tone: "text-rose-600", onClick: () => setLandingStatus("live"), disabled: saving || campus.status === "live" },
  ];

  return (
    <Sheet open={!!campus} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-4xl overflow-y-auto p-0">
        <div className="flex flex-col md:flex-row min-h-full">
          {/* Main content */}
          <div className="flex-1 p-6 min-w-0">
            <SheetHeader className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <SheetTitle className="text-lg">{campus.institution_name || campus.name}</SheetTitle>
                <StatusBadge status={campus.status} />
                <Badge variant="outline" className={`text-[10px] ${TIER_TONE[campus.priority_tier || "tier_4"]}`}>
                  {(campus.priority_tier || "tier_4").replace("tier_", "T")}
                </Badge>

                {/* Mobile action dropdown */}
                <div className="md:hidden ml-auto">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="outline" className="h-8">
                        Actions <ChevronDown className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {railActions.map(a => (
                        <DropdownMenuItem key={a.key} onClick={a.onClick} disabled={a.disabled || a.running}>
                          <a.icon className={`w-3.5 h-3.5 mr-2 ${a.tone}`} />{a.label}
                          {a.running && <Loader2 className="w-3 h-3 ml-2 animate-spin" />}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <SheetDescription className="text-xs">
                {campus.short_name ? `${campus.short_name} · ` : ""}slug: {campus.slug}
                {campus.country_code ? ` · ${campus.country_code}` : ""}
              </SheetDescription>
            </SheetHeader>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-5">
              <TabsList className="grid grid-cols-3 md:grid-cols-9 w-full h-auto">
                <TabsTrigger value="summary" className="text-xs">
                  <Rocket className="w-3 h-3 mr-1" />Launch
                </TabsTrigger>
                <TabsTrigger value="identity" className="text-xs">Identity</TabsTrigger>
                <TabsTrigger value="hipolabs" className="text-xs">HIPOLABS</TabsTrigger>
                <TabsTrigger value="ai" className="text-xs">AI Enrich</TabsTrigger>
                <TabsTrigger value="courses" className="text-xs">Courses</TabsTrigger>
                <TabsTrigger value="pricing" className="text-xs">Pricing</TabsTrigger>
                <TabsTrigger value="intel" className="text-xs">Intel</TabsTrigger>
                <TabsTrigger value="outreach" className="text-xs">Outreach</TabsTrigger>
                <TabsTrigger value="approval" className="text-xs">Approval</TabsTrigger>
              </TabsList>

              <HipolabsTab campus={campus} onChanged={onChanged} />
              <AIEnrichmentTab campus={campus} onChanged={onChanged} />

              {/* Launch Summary */}
              <TabsContent value="summary" className="space-y-4 mt-4">
                {/* Identity card */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2 text-sm">
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">Institution</div>
                      <div className="font-medium">{campus.institution_name || campus.name}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">Short name</div>
                      <div>{campus.short_name || <span className="text-rose-600">—</span>}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">Slug</div>
                      <div className="font-mono text-xs">{campus.slug}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">Country</div>
                      <div>{campus.country_code || <span className="text-rose-600">—</span>}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">Priority tier</div>
                      <Badge variant="outline" className={`text-[10px] ${TIER_TONE[campus.priority_tier || "tier_4"]}`}>
                        {(campus.priority_tier || "tier_4").replace("tier_", "Tier ")}
                      </Badge>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-muted-foreground">Priority score</div>
                      <div className="font-semibold">{campus.priority_score ?? 0}</div>
                    </div>
                  </div>
                </div>

                {/* Next action banner */}
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
                  <Rocket className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] uppercase tracking-wide text-amber-700">Next recommended action</div>
                    <div className="text-sm font-semibold text-slate-900">{nextAction.label}</div>
                  </div>
                  <Button size="sm" variant="default" className="bg-amber-600 hover:bg-amber-700"
                    onClick={() => {
                      switch (nextAction.action) {
                        case "hipo": runHipolabs(); break;
                        case "ai": runAI(); break;
                        case "courses": setActiveTab("courses"); break;
                        case "pricing": setActiveTab("pricing"); break;
                        case "preview": window.open(previewUrl, "_blank"); break;
                        case "approve": setLandingStatus("approved"); break;
                        case "publish": setLandingStatus("live"); break;
                        case "outreach": setActiveTab("outreach"); break;
                      }
                    }}
                  >
                    Do it
                  </Button>
                </div>

                {/* Launch checklist */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <ListChecks className="w-4 h-4 text-slate-700" />
                    <h3 className="text-sm font-semibold">Launch checklist</h3>
                  </div>
                  <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
                    {checklist.map(item => {
                      const tone =
                        item.state === "complete" ? "text-emerald-600" :
                        item.state === "warning" ? "text-amber-600" : "text-slate-300";
                      const Icon =
                        item.state === "complete" ? CheckCircle2 :
                        item.state === "warning" ? AlertCircle : Circle;
                      return (
                        <div key={item.key} className="flex items-center gap-3 px-3 py-2">
                          <Icon className={`w-4 h-4 shrink-0 ${tone}`} />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-slate-900">{item.label}</div>
                            <div className="text-[11px] text-muted-foreground">{item.hint}</div>
                          </div>
                          <Badge variant="outline" className={`text-[10px] ${
                            item.state === "complete" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                            item.state === "warning" ? "bg-amber-50 text-amber-800 border-amber-200" :
                            "bg-slate-50 text-slate-500"
                          }`}>
                            {item.state}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quick actions */}
                <div>
                  <h3 className="text-sm font-semibold mb-2">Quick actions</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    <Button variant="outline" size="sm" onClick={runHipolabs} disabled={quickRunning === "hipo"}>
                      {quickRunning === "hipo" ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />}
                      Run HIPOLABS
                    </Button>
                    <Button variant="outline" size="sm" onClick={runAI} disabled={quickRunning === "ai"}>
                      {quickRunning === "ai" ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 mr-1.5 text-violet-600" />}
                      Run AI Enrichment
                    </Button>
                    <Button variant="outline" size="sm" onClick={runRecompute} disabled={quickRunning === "score"}>
                      {quickRunning === "score" ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Calculator className="w-3.5 h-3.5 mr-1.5 text-sky-600" />}
                      Recompute Score
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setActiveTab("pricing")}>
                      <DollarSign className="w-3.5 h-3.5 mr-1.5 text-amber-600" />Add Pricing
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => window.open(previewUrl, "_blank")}>
                      <Eye className="w-3.5 h-3.5 mr-1.5" />Preview Landing
                    </Button>
                    <Button variant="outline" size="sm" disabled={saving || campus.status === "approved" || campus.status === "live"}
                      onClick={() => setLandingStatus("approved")}>
                      <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />Approve Landing
                    </Button>
                    <Button variant="default" size="sm" className="col-span-2 md:col-span-3 bg-rose-600 hover:bg-rose-700"
                      disabled={saving || campus.status === "live"} onClick={() => setLandingStatus("live")}>
                      <Rocket className="w-3.5 h-3.5 mr-1.5" />Publish Campus
                    </Button>
                  </div>
                </div>

                {/* Missing data */}
                {missingFields.length > 0 && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <h3 className="text-sm font-semibold text-rose-900">Missing data ({missingFields.length})</h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {missingFields.map(f => (
                        <Badge key={f} variant="outline" className="text-[10px] bg-white text-rose-700 border-rose-200">
                          {f}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="identity" className="space-y-4 mt-4">
                <p className="text-xs text-muted-foreground bg-slate-50 border border-slate-200 rounded p-2">
                  Stable identity and branding. Used on the campus landing page and in student-facing copy.
                </p>
                <DetailField label="Email domain" value={campus.email_domain} />
                <DetailField label="Domains" value={campus.domains?.join(", ") || null} />
                <DetailField label="Mascot" value={campus.mascot} />
                <DetailField label="Cheer" value={campus.cheer || campus.mascot_cheer} />
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Brand colors</p>
                  <ColorSwatches c={campus} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-2">Theme preview</p>
                  <div className="rounded-lg overflow-hidden border border-slate-200">
                    <div className="p-4 text-white" style={{ background: campus.color_primary || "#14213D" }}>
                      <div className="text-xs opacity-80">{campus.auto_name || campus.name}</div>
                      <div className="text-lg font-semibold">Survive Accounting</div>
                    </div>
                    <div className="p-3 flex items-center gap-2" style={{ background: campus.color_secondary || "#fff" }}>
                      <button className="px-3 py-1.5 text-xs font-semibold rounded text-white"
                        style={{ background: campus.color_primary || "#14213D" }}>
                        Get the pass
                      </button>
                      <span className="text-xs"
                        style={{ color: campus.color_tertiary || campus.color_primary || "#14213D" }}>
                        Go {campus.mascot || "Team"}!
                      </span>
                    </div>
                  </div>
                </div>
                <DetailField label="Confidence score"
                  value={campus.confidence_score != null ? `${campus.confidence_score}/100` : null} />
                <DetailField label="Enriched at"
                  value={campus.enriched_at ? new Date(campus.enriched_at).toLocaleString() : null} />
              </TabsContent>

              <TabsContent value="courses" className="space-y-3 mt-4">
                <p className="text-xs text-muted-foreground bg-slate-50 border border-slate-200 rounded p-2">
                  Map this campus's local course codes (e.g. ACCY 201) to Survive Accounting's courses. Required before students can be routed.
                </p>
                {courseRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No course mappings yet. Run AI Enrichment to suggest mappings.</p>
                ) : (
                  <div className="border border-slate-200 rounded">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Course</TableHead>
                          <TableHead>Local code</TableHead>
                          <TableHead>Local name</TableHead>
                          <TableHead>Active</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {courseRows.map(cc => {
                          const c = courseById.get(cc.course_id);
                          return (
                            <TableRow key={cc.id}>
                              <TableCell className="text-xs">{c?.code || "—"}</TableCell>
                              <TableCell className="text-xs">{cc.local_course_code || <span className="text-rose-600">missing</span>}</TableCell>
                              <TableCell className="text-xs">{cc.local_course_name || "—"}</TableCell>
                              <TableCell className="text-xs">{cc.is_active ? "Yes" : "No"}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
                {campus.course_codes_json && (
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">AI-suggested codes</p>
                    <pre className="bg-slate-50 border border-slate-200 rounded p-2 text-[11px] overflow-auto">
                      {JSON.stringify(campus.course_codes_json, null, 2)}
                    </pre>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="pricing" className="space-y-3 mt-4">
                <p className="text-xs text-muted-foreground bg-slate-50 border border-slate-200 rounded p-2">
                  Set semester or term-specific pricing for this campus. At least one active tier is required before publishing.
                </p>
                <PricingEditor
                  campusId={campus.id}
                  priceRows={priceRows}
                  accessPeriods={accessPeriods}
                  onChanged={onChanged}
                />
              </TabsContent>

              <TabsContent value="intel" className="mt-4 space-y-4">
                <p className="text-xs text-muted-foreground bg-slate-50 border border-slate-200 rounded p-2">
                  Adoption signals, social signals, and computed priority. Use these to decide where to focus outreach effort.
                </p>
                <IntelligenceCard campus={campus} signals={signals.filter(s => s.campus_id === campus.id)} onChanged={onChanged} />
                <RmpSignalPanel campus={campus} onChanged={onChanged} />
              </TabsContent>

              <TabsContent value="outreach" className="mt-4 space-y-3">
                <p className="text-xs text-muted-foreground bg-slate-50 border border-slate-200 rounded p-2">
                  Track outreach progress to professors, BAP chapters, and Greek organizations on this campus.
                </p>
                <OutreachPanel campus={campus} onChanged={onChanged} />
              </TabsContent>

              <TabsContent value="approval" className="space-y-5 mt-4">
                <p className="text-xs text-muted-foreground bg-slate-50 border border-slate-200 rounded p-2">
                  Final review and publish controls. Approve makes the landing internally signed-off; Publish makes it live.
                </p>
                <PublishingPanel
                  campus={campus}
                  priceRows={priceRows}
                  courseRows={courseRows}
                  previewUrl={previewUrl}
                  publicUrl={publicUrl}
                  onSetLandingStatus={setLandingStatus}
                  saving={saving}
                />

                <div>
                  <label className="text-[11px] uppercase tracking-wide text-muted-foreground block mb-1">
                    Admin note (saved with status change)
                  </label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                    placeholder="Why are you approving / hiding / rejecting?" rows={3} />
                </div>

                <div>
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-2">
                    Pipeline status (separate from landing publish state)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <Button variant="outline" size="sm" disabled={saving}
                      onClick={() => setStatus("needs_review")}>Needs review</Button>
                    <Button variant="outline" size="sm" disabled={saving}
                      onClick={() => setStatus("ai_enriched")}>AI enriched</Button>
                    <Button variant="outline" size="sm" disabled={saving}
                      onClick={() => setStatus("rejected", { is_active: false })}
                      className="text-rose-600 border-rose-200 hover:bg-rose-50">Reject</Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Desktop action rail */}
          <div className="hidden md:flex flex-col w-44 border-l border-slate-200 bg-slate-50 p-3 gap-1.5 shrink-0">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground px-1 mb-1">Quick actions</div>
            {railActions.map(a => (
              <Button
                key={a.key}
                variant="outline"
                size="sm"
                className="justify-start h-8 bg-white"
                onClick={a.onClick}
                disabled={a.disabled || a.running}
              >
                {a.running
                  ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                  : <a.icon className={`w-3.5 h-3.5 mr-2 ${a.tone}`} />}
                {a.label}
              </Button>
            ))}
            <div className="mt-3 pt-3 border-t border-slate-200 space-y-1">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground px-1">Links</div>
              <Button variant="ghost" size="sm" className="justify-start h-7 text-xs w-full"
                onClick={() => window.open(publicUrl, "_blank")}>
                <ExternalLink className="w-3 h-3 mr-1.5" />Public URL
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function DetailField({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm mt-0.5">{value || <span className="text-muted-foreground">—</span>}</p>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────
export default function CampusMarketingDashboard() {
  const qc = useQueryClient();
  const { campusesQ, coursesQ, campusCoursesQ, pricingQ, accessPeriodsQ, signalsQ } = useCampusData();
  const [batchPriceOpen, setBatchPriceOpen] = useState(false);
  const [preseedOpen, setPreseedOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [selected, setSelected] = useState<Campus | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchRunning, setBatchRunning] = useState(false);
  const [rowRunning, setRowRunning] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState<Map<string, "queued" | "running" | "completed" | "failed" | "skipped">>(new Map());
  const [confirmAction, setConfirmAction] = useState<null | {
    title: string;
    description: string;
    confirmLabel: string;
    rerunOptionLabel?: string;
    onConfirm: (rerun: boolean) => Promise<void> | void;
    tone?: "default" | "danger";
  }>(null);
  const [confirmRerun, setConfirmRerun] = useState(false);
  const { toast } = useToast();

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const runRowLookup = async (id: string) => {
    setRowRunning(id);
    try {
      await invokeHipolabs({ campus_id: id });
      toast({ title: "HIPOLABS lookup complete" });
    } catch (e: any) {
      toast({ title: "Lookup failed", description: e.message, variant: "destructive" });
    } finally {
      setRowRunning(null);
      qc.invalidateQueries({ queryKey: ["v2-campus-marketing-campuses"] });
    }
  };

  const runRowAI = async (id: string) => {
    setRowRunning(`ai-${id}`);
    try {
      const res: any = await invokeAIEnrich({ campus_id: id });
      const r = res?.results?.[0];
      if (r?.status === "failed") {
        toast({ title: "Enrichment failed", description: r.error, variant: "destructive" });
      } else {
        toast({ title: "AI enrichment complete", description: `${r?.course_count ?? 0} course mappings` });
      }
    } catch (e: any) {
      toast({ title: "Enrichment failed", description: e.message, variant: "destructive" });
    } finally {
      setRowRunning(null);
      qc.invalidateQueries({ queryKey: ["v2-campus-marketing-campuses"] });
      qc.invalidateQueries({ queryKey: ["v2-campus-marketing-campus-courses"] });
    }
  };

  // ── Generic per-campus runner with progress tracking ────────────────
  const runWithProgress = async (
    ids: string[],
    label: string,
    fn: (id: string) => Promise<"completed" | "failed" | "skipped">,
    refetchKeys: string[] = ["v2-campus-marketing-campuses"],
  ) => {
    if (!ids.length) return;
    setBatchRunning(true);
    const progress = new Map<string, "queued" | "running" | "completed" | "failed" | "skipped">();
    ids.forEach(id => progress.set(id, "queued"));
    setBatchProgress(new Map(progress));

    let completed = 0, failed = 0, skipped = 0;
    for (const id of ids) {
      progress.set(id, "running");
      setBatchProgress(new Map(progress));
      try {
        const result = await fn(id);
        progress.set(id, result);
        if (result === "completed") completed++;
        else if (result === "skipped") skipped++;
        else failed++;
      } catch {
        progress.set(id, "failed");
        failed++;
      }
      setBatchProgress(new Map(progress));
    }

    setBatchRunning(false);
    refetchKeys.forEach(k => qc.invalidateQueries({ queryKey: [k] }));
    toast({
      title: `${label}: ${ids.length} processed`,
      description: `${completed} updated · ${skipped} skipped · ${failed} failed`,
    });
    // Auto-clear progress after a short delay so user sees it
    setTimeout(() => setBatchProgress(new Map()), 4000);
  };

  // ── HIPOLABS batch (skip completed unless rerun) ────────────────────
  const runBatchLookup = async (rerun: boolean) => {
    const ids = Array.from(selectedIds);
    const targets = ids.filter(id => {
      const c = campuses.find(cc => cc.id === id);
      if (!c) return false;
      const done = c.hipolabs_status === "found_single_match" || c.hipolabs_status === "completed";
      return rerun || !done;
    });
    if (!targets.length) {
      toast({ title: "Nothing to run", description: "All selected campuses are already matched." });
      return;
    }
    await runWithProgress(targets, "HIPOLABS batch", async (id) => {
      try {
        const res: any = await invokeHipolabs({ campus_id: id });
        const r = res?.results?.[0];
        if (!r || r.status === "error") return "failed";
        return "completed";
      } catch { return "failed"; }
    });
  };

  // ── AI Enrichment batch (skip live unless rerun, skip insufficient data) ────
  const runBatchAI = async (rerun: boolean) => {
    const ids = Array.from(selectedIds);
    const targets: string[] = [];
    let skippedLive = 0, skippedInsufficient = 0;
    ids.forEach(id => {
      const c = campuses.find(cc => cc.id === id);
      if (!c) return;
      const isLive = c.status === "live" || (c.status === "active" && c.is_active);
      if (isLive && !rerun) { skippedLive++; return; }
      const hasDomain = !!c.email_domain || (c.domains?.length ?? 0) > 0;
      const hasNameLoc = !!(c.name || c.institution_name) && !!(c.city || c.state || c.country_code);
      if (!hasDomain && !hasNameLoc) { skippedInsufficient++; return; }
      targets.push(id);
    });
    if (!targets.length) {
      toast({
        title: "Nothing to run",
        description: `Skipped ${skippedLive} live · ${skippedInsufficient} missing data`,
      });
      return;
    }
    await runWithProgress(targets, "AI Enrichment", async (id) => {
      try {
        const res: any = await invokeAIEnrich({ campus_id: id });
        const r = res?.results?.[0];
        if (!r || r.status === "failed") return "failed";
        return "completed";
      } catch { return "failed"; }
    }, ["v2-campus-marketing-campuses", "v2-campus-marketing-campus-courses"]);
  };

  // ── Recompute scores ────────────────────────────────────────────────
  const runBatchRecompute = async () => {
    const ids = Array.from(selectedIds);
    await runWithProgress(ids, "Recompute scores", async (id) => {
      const { error } = await (supabase as any).rpc("recompute_campus_priority", { p_campus_id: id });
      return error ? "failed" : "completed";
    });
  };

  // ── TAM Estimation batch ────────────────────────────────────────────
  const runBatchTAM = async (rerun: boolean) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    await runWithProgress(ids, "Estimate TAM", async (id) => {
      try {
        const { data, error } = await (supabase as any).functions.invoke("campus-tam-estimate", {
          body: { campus_id: id, force: rerun },
        });
        if (error) return "failed";
        const r = data?.results?.[0];
        if (!r) return "failed";
        if (r.status === "skipped") return "skipped";
        if (r.status === "failed") return "failed";
        return "completed";
      } catch { return "failed"; }
    });
  };
  const runBatchRmpResolve = async () => {
    const ids = Array.from(selectedIds);
    await runWithProgress(ids, "Find RMP School IDs", async (id) => {
      try {
        const { data, error } = await (supabase as any).functions.invoke("rmp-resolve-school", {
          body: { campus_id: id },
        });
        if (error) return "failed";
        if (data?.status === "unavailable" || data?.status === "error") return "failed";
        return "completed";
      } catch { return "failed"; }
    }, ["v2-campus-marketing-campuses"]);
  };
  const runBatchHide = async () => {
    const ids = Array.from(selectedIds);
    await runWithProgress(ids, "Set landing hidden", async (id) => {
      const { error } = await (supabase as any)
        .from("campuses")
        .update({ status: "hidden", is_active: false })
        .eq("id", id);
      return error ? "failed" : "completed";
    });
  };

  // ── Mark Ready for Review ───────────────────────────────────────────
  const runBatchReady = async () => {
    const ids = Array.from(selectedIds);
    await runWithProgress(ids, "Mark ready for review", async (id) => {
      const { error } = await (supabase as any)
        .from("campuses")
        .update({ status: "needs_review" })
        .eq("id", id);
      return error ? "failed" : "completed";
    });
  };

  // ── Export Selected CSV ─────────────────────────────────────────────
  const exportSelectedCSV = () => {
    const ids = new Set(Array.from(selectedIds));
    const rows = campuses.filter(c => ids.has(c.id));
    if (!rows.length) { toast({ title: "Nothing to export" }); return; }
    const cols: Array<[string, (c: Campus) => string | number | null | undefined]> = [
      ["id", c => c.id],
      ["slug", c => c.slug],
      ["institution_name", c => c.institution_name || c.name],
      ["short_name", c => c.short_name],
      ["city", c => c.city],
      ["state", c => c.state],
      ["country_code", c => c.country_code],
      ["international", c => c.international ? "yes" : "no"],
      ["institution_type", c => c.institution_type],
      ["status", c => c.status],
      ["is_active", c => c.is_active ? "yes" : "no"],
      ["priority_tier", c => c.priority_tier],
      ["priority_score", c => c.priority_score],
      ["market_priority", c => c.market_priority],
      ["adoption_count_total", c => c.adoption_count_total],
      ["adoption_count_intro", c => c.adoption_count_intro],
      ["adoption_count_intermediate", c => c.adoption_count_intermediate],
      ["hipolabs_status", c => c.hipolabs_status],
      ["ai_enrichment_status", c => c.ai_enrichment_status],
      ["outreach_status", c => c.outreach_status],
      ["email_domain", c => c.email_domain],
      ["website_url", c => c.website_url],
    ];
    const esc = (v: any) => {
      if (v == null) return "";
      const s = String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = cols.map(([k]) => k).join(",");
    const body = rows.map(c => cols.map(([, fn]) => esc(fn(c))).join(",")).join("\n");
    const blob = new Blob([header + "\n" + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `campuses_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: `Exported ${rows.length} campuses` });
  };

  // ── Confirmation helper ─────────────────────────────────────────────
  const confirm = (cfg: NonNullable<typeof confirmAction>) => {
    setConfirmRerun(false);
    setConfirmAction(cfg);
  };

  const campuses = campusesQ.data ?? [];
  const courses = coursesQ.data ?? [];
  const campusCourses = campusCoursesQ.data ?? [];
  const pricing = pricingQ.data ?? [];
  const accessPeriods = accessPeriodsQ.data ?? [];
  const signals = signalsQ.data ?? [];

  const signalCountByCampus = useMemo(() => {
    const m = new Map<string, number>();
    signals.forEach(s => m.set(s.campus_id, (m.get(s.campus_id) || 0) + 1));
    return m;
  }, [signals]);

  const signalsByCampus = useMemo(() => {
    const m = new Map<string, CampusSignal[]>();
    signals.forEach(s => {
      const arr = m.get(s.campus_id) || [];
      arr.push(s); m.set(s.campus_id, arr);
    });
    return m;
  }, [signals]);

  const courseCodes = useMemo(
    () => Array.from(new Set(courses.map(c => c.code).filter(Boolean))).sort(),
    [courses]
  );

  const ccByCampus = useMemo(() => {
    const m = new Map<string, CampusCourseRow[]>();
    campusCourses.forEach(cc => {
      const arr = m.get(cc.campus_id) || [];
      arr.push(cc); m.set(cc.campus_id, arr);
    });
    return m;
  }, [campusCourses]);

  const priceByCampus = useMemo(() => {
    const m = new Map<string, PricingRow[]>();
    pricing.forEach(p => {
      if (!p.campus_id) return;
      const arr = m.get(p.campus_id) || [];
      arr.push(p); m.set(p.campus_id, arr);
    });
    return m;
  }, [pricing]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const result = campuses.filter(c => {
      if (q) {
        const hay = [
          c.name, c.auto_name, c.slug, c.email_domain,
          c.mascot, ...(c.domains || []),
        ].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.status !== "all" && c.status !== filters.status) return false;
      if (filters.enrichment === "enriched" && !c.enriched_at) return false;
      if (filters.enrichment === "not_enriched" && c.enriched_at) return false;
      if (filters.approved === "approved" &&
        !(c.status === "approved" || c.status === "live")) return false;
      if (filters.approved === "not_approved" &&
        (c.status === "approved" || c.status === "live")) return false;
      if (filters.visibility === "live" &&
        !(c.status === "live" || (c.status === "active" && c.is_active))) return false;
      if (filters.visibility === "hidden" &&
        !(c.status === "hidden" || !c.is_active)) return false;

      const ccList = ccByCampus.get(c.id) || [];
      const priceList = priceByCampus.get(c.id) || [];

      if (filters.courseCode !== "all") {
        const has = ccList.some(cc => {
          const course = courses.find(co => co.id === cc.course_id);
          return course?.code === filters.courseCode;
        });
        if (!has) return false;
      }

      if (filters.pricingTier !== "all") {
        if (filters.pricingTier === "none" && priceList.length > 0) return false;
        if (filters.pricingTier !== "none") {
          const has = priceList.some(p =>
            (p.label || "").toLowerCase().includes(filters.pricingTier) ||
            p.product_type.toLowerCase().includes(filters.pricingTier)
          );
          if (!has) return false;
        }
      }

      if (filters.missing === "missing_courses") {
        if (ccList.length > 0 && ccList.every(x => x.local_course_code)) return false;
      }
      if (filters.missing === "missing_pricing") {
        if (priceList.filter(x => x.is_active).length > 0) return false;
      }
      if (filters.missing === "missing_brand") {
        if (c.color_primary && c.mascot) return false;
      }
      if (filters.missing === "missing_domain") {
        if (c.email_domain || (c.domains && c.domains.length > 0)) return false;
      }
      if (filters.missing === "hipolabs_not_run") {
        if (c.hipolabs_status && c.hipolabs_status !== "not_started") return false;
      }

      if (filters.outreach !== "all") {
        const o = c.outreach_status || "not_started";
        if (filters.outreach === "needs_professor_lead") {
          if (o !== "research_needed" && o !== "not_started") return false;
        } else if (filters.outreach === "needs_bap_lead") {
          if (o !== "research_needed" && o !== "not_started") return false;
        } else if (filters.outreach === "high_priority") {
          if ((c.priority || "").toLowerCase() !== "high") return false;
        } else if (o !== filters.outreach) {
          return false;
        }
      }

      // Campus intelligence filters
      if (filters.priorityTier !== "all" && (c.priority_tier || "tier_4") !== filters.priorityTier) return false;
      if (filters.intl === "us" && c.international) return false;
      if (filters.intl === "international" && !c.international) return false;
      if (filters.institutionType !== "all" && (c.institution_type || "unknown") !== filters.institutionType) return false;
      if (filters.adoptionTrack !== "all") {
        const intro = (c.adoption_count_intro || 0) > 0;
        const inter = (c.adoption_count_intermediate || 0) > 0;
        if (filters.adoptionTrack === "intro" && !(intro && !inter)) return false;
        if (filters.adoptionTrack === "intermediate" && !(inter && !intro)) return false;
        if (filters.adoptionTrack === "both" && !(intro && inter)) return false;
        if (filters.adoptionTrack === "none" && (intro || inter)) return false;
      }

      return true;
    });
    // Sort
    const sorted = [...result];
    if (filters.sortBy === "priority") {
      sorted.sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0));
    } else if (filters.sortBy === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else if (filters.sortBy === "adoption_total") {
      sorted.sort((a, b) => (b.adoption_count_total || 0) - (a.adoption_count_total || 0));
    } else {
      sorted.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    }
    return sorted;
  }, [campuses, filters, ccByCampus, priceByCampus, courses]);

  const refetchAll = () => {
    qc.invalidateQueries({ queryKey: ["v2-campus-marketing-campuses"] });
    qc.invalidateQueries({ queryKey: ["v2-campus-marketing-campus-courses"] });
    qc.invalidateQueries({ queryKey: ["v2-campus-marketing-pricing"] });
    qc.invalidateQueries({ queryKey: ["v2-campus-marketing-signals"] });
  };

  const loading = campusesQ.isLoading || coursesQ.isLoading;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-[1500px] mx-auto p-6 space-y-5">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">Campus Marketing</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Preseed universities, enrich with AI, preview landings, manage seasonal pricing.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="/admin/v2/campus-marketing/reddit"><Radio className="w-3.5 h-3.5 mr-1.5" /> Reddit Engine</a>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPreseedOpen(true)}>
              <Upload className="w-3.5 h-3.5 mr-1.5" /> Preseed Campuses
            </Button>
            <Button variant="outline" size="sm" onClick={refetchAll}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
            </Button>
          </div>
        </header>

        <OverviewCards
          campuses={campuses}
          campusCourses={campusCourses}
          pricing={pricing}
          onPick={(view) => setFilters({ ...applySavedView(view), search: filters.search, sortBy: filters.sortBy })}
        />

        <SavedViewPills
          filters={filters}
          setFilters={setFilters}
          onAdvancedToggle={() => setAdvancedOpen(v => !v)}
          advancedOpen={advancedOpen}
          resultCount={filtered.length}
        />

        {advancedOpen && (
          <FiltersBar filters={filters} setFilters={setFilters} courseCodes={courseCodes} />
        )}

        {selectedIds.size > 0 && (
          <div className="sticky top-2 z-30 bg-slate-900 text-white rounded-lg p-3 shadow-lg space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-sm font-medium">
                {selectedIds.size} campus{selectedIds.size === 1 ? "" : "es"} selected
                {batchRunning && (
                  <span className="ml-2 text-xs text-slate-300 inline-flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> running…
                  </span>
                )}
              </div>
              <div className="flex gap-1.5 flex-wrap justify-end">
                <Button size="sm" variant="ghost" className="text-white hover:bg-slate-800 h-8"
                  onClick={() => setSelectedIds(new Set())} disabled={batchRunning}>Clear</Button>
                <Button size="sm" disabled={batchRunning} className="bg-emerald-600 hover:bg-emerald-700 h-8"
                  onClick={() => confirm({
                    title: "Run HIPOLABS lookup",
                    description: `This will look up ${selectedIds.size} selected campus(es) on HIPOLABS. Already-matched campuses will be skipped unless you choose to rerun.`,
                    confirmLabel: "Run HIPOLABS",
                    rerunOptionLabel: "Rerun already-matched campuses",
                    onConfirm: (rerun) => runBatchLookup(rerun),
                  })}>
                  <Zap className="w-3.5 h-3.5 mr-1" /> HIPOLABS
                </Button>
                <Button size="sm" disabled={batchRunning} className="bg-violet-600 hover:bg-violet-700 h-8"
                  onClick={() => confirm({
                    title: "Run AI Enrichment",
                    description: `Enrich ${selectedIds.size} campus(es) with AI. Live campuses and campuses with insufficient data are skipped unless you opt in.`,
                    confirmLabel: "Run AI",
                    rerunOptionLabel: "Include live campuses (rerun)",
                    onConfirm: (rerun) => runBatchAI(rerun),
                  })}>
                  <Sparkles className="w-3.5 h-3.5 mr-1" /> AI Enrich
                </Button>
                <Button size="sm" disabled={batchRunning} className="bg-sky-600 hover:bg-sky-700 h-8"
                  onClick={() => confirm({
                    title: "Recompute scores",
                    description: `Recalculate priority_score and priority_tier for ${selectedIds.size} campus(es).`,
                    confirmLabel: "Recompute",
                    onConfirm: () => runBatchRecompute(),
                  })}>
                  <Calculator className="w-3.5 h-3.5 mr-1" /> Recompute
                </Button>
                <Button size="sm" disabled={batchRunning} className="bg-rose-600 hover:bg-rose-700 h-8"
                  onClick={() => confirm({
                    title: "Find RMP School IDs",
                    description: `Look up ${selectedIds.size} campus(es) on Rate My Professor and store candidate matches. Internal-only.`,
                    confirmLabel: "Find RMP IDs",
                    onConfirm: () => runBatchRmpResolve(),
                  })}>
                  <Search className="w-3.5 h-3.5 mr-1" /> Find RMP IDs
                </Button>
                <Button size="sm" disabled={batchRunning} className="bg-teal-600 hover:bg-teal-700 h-8"
                  onClick={() => confirm({
                    title: "Estimate TAM",
                    description: `Estimate annual student volume (Intro 1/2, Intermediate 1/2) for ${selectedIds.size} campus(es). Existing estimates are skipped unless you choose to rerun.`,
                    confirmLabel: "Estimate TAM",
                    rerunOptionLabel: "Rerun campuses with existing estimates",
                    onConfirm: (rerun) => runBatchTAM(rerun),
                  })}>
                  <Calculator className="w-3.5 h-3.5 mr-1" /> Estimate TAM
                </Button>
                <Button size="sm" disabled={batchRunning} className="bg-slate-700 hover:bg-slate-600 h-8"
                  onClick={() => confirm({
                    title: "Set landing pages hidden",
                    description: `Hide landing pages for ${selectedIds.size} campus(es). They will not be publicly visible.`,
                    confirmLabel: "Hide",
                    tone: "danger",
                    onConfirm: () => runBatchHide(),
                  })}>
                  <EyeOff className="w-3.5 h-3.5 mr-1" /> Hide
                </Button>
                <Button size="sm" disabled={batchRunning} className="bg-indigo-600 hover:bg-indigo-700 h-8"
                  onClick={() => confirm({
                    title: "Mark ready for review",
                    description: `Set ${selectedIds.size} campus(es) status to "needs_review".`,
                    confirmLabel: "Mark ready",
                    onConfirm: () => runBatchReady(),
                  })}>
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Ready for Review
                </Button>
                <Button size="sm" variant="outline" className="bg-white text-slate-900 hover:bg-slate-100 h-8"
                  onClick={exportSelectedCSV}>
                  <Download className="w-3.5 h-3.5 mr-1" /> Export CSV
                </Button>
              </div>
            </div>

            {batchProgress.size > 0 && (() => {
              const counts = { queued: 0, running: 0, completed: 0, failed: 0, skipped: 0 };
              batchProgress.forEach(s => { counts[s]++; });
              return (
                <div className="flex items-center gap-2 text-[11px] text-slate-200 pt-1 border-t border-slate-700">
                  <span className="px-2 py-0.5 rounded bg-slate-700">queued {counts.queued}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-600">running {counts.running}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-600">completed {counts.completed}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-500">skipped {counts.skipped}</span>
                  <span className="px-2 py-0.5 rounded bg-rose-600">failed {counts.failed}</span>
                </div>
              );
            })()}
          </div>
        )}

        {/* Confirmation dialog */}
        <Dialog open={!!confirmAction} onOpenChange={(o) => { if (!o) setConfirmAction(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{confirmAction?.title}</DialogTitle>
              <DialogDescription>{confirmAction?.description}</DialogDescription>
            </DialogHeader>
            {confirmAction?.rerunOptionLabel && (
              <div className="flex items-center gap-2 py-2">
                <Checkbox id="rerun" checked={confirmRerun}
                  onCheckedChange={(v) => setConfirmRerun(!!v)} />
                <Label htmlFor="rerun" className="text-sm">{confirmAction.rerunOptionLabel}</Label>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button
                className={confirmAction?.tone === "danger" ? "bg-rose-600 hover:bg-rose-700" : ""}
                onClick={async () => {
                  const a = confirmAction;
                  setConfirmAction(null);
                  if (a) await a.onConfirm(confirmRerun);
                }}
              >
                {confirmAction?.confirmLabel || "Confirm"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Card className="border-slate-200">
          <CardContent className="p-0">
            {loading ? (
              <p className="p-6 text-sm text-muted-foreground">Loading campuses…</p>
            ) : filtered.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">No campuses match these filters.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                       <TableHead className="w-8">
                         <Checkbox
                           aria-label="Select all filtered"
                           checked={filtered.length > 0 && filtered.every(c => selectedIds.has(c.id))}
                           onCheckedChange={(v) => {
                             setSelectedIds(prev => {
                               const next = new Set(prev);
                               if (v) filtered.forEach(c => next.add(c.id));
                               else filtered.forEach(c => next.delete(c.id));
                               return next;
                             });
                           }}
                         />
                       </TableHead>
                      <TableHead>Campus</TableHead>
                      <TableHead>Market</TableHead>
                      <TableHead>Signals</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead className="text-center">Courses</TableHead>
                      <TableHead>Pricing</TableHead>
                      <TableHead>Landing</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(c => {
                      const ccList = ccByCampus.get(c.id) || [];
                      const priceList = (priceByCampus.get(c.id) || []).filter(p => p.is_active);
                      const tier = priceList.find(p => p.label)?.label
                        || (priceList[0]?.product_type ?? "—");
                      const noDomain = !c.email_domain && !(c.domains?.length);
                      const suspicious = isSuspiciousDomain(c.email_domain);
                      const noEdu = isMissingEdu(c);
                      const isChecked = selectedIds.has(c.id);
                      const sigList = signalsByCampus.get(c.id) || [];
                      const sigSources = Array.from(new Set(sigList.map(s => s.signal_source).filter(Boolean))) as string[];
                      const introCount = c.adoption_count_intro ?? 0;
                      const interCount = c.adoption_count_intermediate ?? 0;
                      const totalAdoption = c.adoption_count_total ?? (introCount + interCount);
                      const tracks = (c.adoption_tracks || []) as string[];
                      const open = () => setSelected(c);
                      return (
                        <TableRow key={c.id} className="hover:bg-slate-50 align-top">
                          <TableCell onClick={(e) => e.stopPropagation()} className="pt-3">
                            <Checkbox checked={isChecked} onCheckedChange={() => toggleSelect(c.id)} />
                          </TableCell>

                          {/* Campus */}
                          <TableCell className="cursor-pointer min-w-[220px]" onClick={open}>
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-medium text-slate-900">{c.institution_name || c.name}</span>
                                {suspicious && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" aria-label="Suspicious domain" />}
                                {noEdu && !suspicious && <AlertCircle className="w-3.5 h-3.5 text-amber-600" aria-label="No .edu domain" />}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {c.short_name || c.canonical_name || c.auto_name || c.slug}
                              </div>
                              <div className="flex items-center gap-1 flex-wrap">
                                <Badge variant="outline" className={`text-[10px] ${TIER_TONE[c.priority_tier || "tier_4"]}`}>
                                  {(c.priority_tier || "tier_4").replace("tier_", "T")}
                                </Badge>
                                {c.country_code && (
                                  <Badge variant="outline" className="text-[10px] bg-slate-50">
                                    {c.country_code}
                                  </Badge>
                                )}
                                {c.international && (
                                  <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-800 border-amber-200">
                                    Intl
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </TableCell>

                          {/* Market */}
                          <TableCell className="cursor-pointer text-xs min-w-[150px]" onClick={open}>
                            <div className="space-y-1">
                              <div className="text-slate-700">
                                {[c.city, c.state, c.country_code].filter(Boolean).join(", ") || <span className="text-muted-foreground">—</span>}
                              </div>
                              {tracks.length > 0 && (
                                <div className="flex gap-1 flex-wrap">
                                  {tracks.map(t => (
                                    <Badge key={t} variant="outline" className="text-[10px] bg-sky-50 text-sky-700 border-sky-200">
                                      {t}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                              {c.market_priority && (
                                <div className="text-[10px] text-muted-foreground uppercase tracking-wide">
                                  {c.market_priority.replace(/_/g, " ")}
                                </div>
                              )}
                            </div>
                          </TableCell>

                          {/* Signals */}
                          <TableCell className="cursor-pointer text-xs min-w-[160px]" onClick={open}>
                            <div className="space-y-1">
                              <div className="font-medium text-slate-900">
                                {totalAdoption} adoption{totalAdoption === 1 ? "" : "s"}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                Intro {introCount} · Inter {interCount}
                              </div>
                              {sigSources.length > 0 && (
                                <div className="flex gap-1 flex-wrap">
                                  {sigSources.slice(0, 3).map(s => (
                                    <Badge key={s} variant="outline" className="text-[10px] bg-slate-50">
                                      {s}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                              <div className="text-[10px] text-muted-foreground">
                                Score {c.priority_score ?? 0}
                              </div>
                            </div>
                          </TableCell>

                          {/* Progress */}
                          <TableCell className="cursor-pointer min-w-[180px]" onClick={open}>
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-muted-foreground w-10">HIPO</span>
                                <HipolabsBadge status={c.hipolabs_status} />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-muted-foreground w-10">AI</span>
                                <AIBadge status={c.ai_enrichment_status} />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-muted-foreground w-10">Intel</span>
                                <Badge variant="outline" className="text-[10px]">
                                  {c.enriched_at ? "ready" : "pending"}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-muted-foreground w-10">Reach</span>
                                <Badge variant="outline" className="text-[10px]">
                                  {(c.outreach_status || "not_started").replace(/_/g, " ")}
                                </Badge>
                              </div>
                            </div>
                          </TableCell>

                          {/* Courses */}
                          <TableCell className="text-center cursor-pointer" onClick={open}>
                            {ccList.length > 0 ? (
                              <Badge variant="outline" className="text-[10px]">{ccList.length}</Badge>
                            ) : <span className="text-rose-600 text-xs">0</span>}
                          </TableCell>

                          {/* Pricing */}
                          <TableCell className="cursor-pointer text-xs" onClick={open}>
                            {priceList.length > 0
                              ? <span className="text-slate-700">{tier}</span>
                              : <span className="text-rose-600">none</span>}
                          </TableCell>

                          {/* Landing */}
                          <TableCell className="cursor-pointer" onClick={open}>
                            <StatusBadge status={c.status} />
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-right">
                            <div className="flex items-center gap-1 justify-end">
                              {noDomain && (
                                <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]"
                                  disabled={rowRunning === c.id}
                                  onClick={(e) => { e.stopPropagation(); runRowLookup(c.id); }}>
                                  {rowRunning === c.id
                                    ? <Loader2 className="w-3 h-3 animate-spin" />
                                    : <><Zap className="w-3 h-3 mr-1" />HIPO</>}
                                </Button>
                              )}
                              <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]"
                                disabled={rowRunning === `ai-${c.id}`}
                                onClick={(e) => { e.stopPropagation(); runRowAI(c.id); }}>
                                {rowRunning === `ai-${c.id}`
                                  ? <Loader2 className="w-3 h-3 animate-spin" />
                                  : <><Sparkles className="w-3 h-3 mr-1" />AI</>}
                              </Button>
                              <Button variant="ghost" size="sm" className="h-7 px-2"
                                onClick={(e) => { e.stopPropagation(); open(); }}>
                                Open
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <CampusIntelligenceSection campuses={campuses} signals={signals} onPick={(c) => setSelected(c)} onChanged={refetchAll} />

        <p className="text-[11px] text-muted-foreground text-center pt-2">
          {filtered.length} of {campuses.length} campuses shown · V2 dashboard
        </p>
      </div>

      <CampusDetailDrawer
        campus={selected}
        courses={courses}
        campusCourses={campusCourses}
        pricing={pricing}
        accessPeriods={accessPeriods}
        signals={signals}
        onClose={() => setSelected(null)}
        onChanged={refetchAll}
      />

      <BatchPricingDialog
        open={batchPriceOpen}
        onOpenChange={setBatchPriceOpen}
        campusIds={Array.from(selectedIds)}
        accessPeriods={accessPeriods}
        onApplied={() => { setBatchPriceOpen(false); refetchAll(); }}
      />

      <PreseedCampusesDialog
        open={preseedOpen}
        onOpenChange={setPreseedOpen}
        existingCampuses={campuses}
        onImported={() => { refetchAll(); }}
        onPickSavedView={(view) => {
          setPreseedOpen(false);
          setFilters({ ...applySavedView(view), search: filters.search, sortBy: filters.sortBy });
        }}
      />
    </div>
  );
}

// ── Batch Pricing Dialog ─────────────────────────────────────────────
function BatchPricingDialog({
  open, onOpenChange, campusIds, accessPeriods, onApplied,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  campusIds: string[];
  accessPeriods: AccessPeriod[];
  onApplied: () => void;
}) {
  const { toast } = useToast();
  const [periodKey, setPeriodKey] = useState("");
  const [tier, setTier] = useState<PricingTier>("standard");
  const [productType, setProductType] = useState("semester_pass");
  const [priceDollars, setPriceDollars] = useState("");
  const [anchorDollars, setAnchorDollars] = useState("");
  const [discountLabel, setDiscountLabel] = useState("");
  const [checkoutLabel, setCheckoutLabel] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [saving, setSaving] = useState(false);

  const periodByKey = useMemo(
    () => new Map(accessPeriods.map(p => [p.access_period_key, p])),
    [accessPeriods],
  );

  const onPickPeriod = (key: string) => {
    setPeriodKey(key);
    const p = periodByKey.get(key);
    if (p?.default_price_cents != null && !priceDollars) {
      setPriceDollars((p.default_price_cents / 100).toString());
    }
  };

  const apply = async () => {
    if (!periodKey || campusIds.length === 0) {
      toast({ title: "Pick a period", variant: "destructive" });
      return;
    }
    const period = periodByKey.get(periodKey);
    if (!period) return;
    setSaving(true);

    if (replaceExisting) {
      await (supabase as any).from("campus_pricing")
        .delete()
        .in("campus_id", campusIds)
        .eq("access_period_key", periodKey);
    }

    const priceCents = Math.round(parseFloat(priceDollars || "0") * 100);
    const anchorCents = anchorDollars ? Math.round(parseFloat(anchorDollars) * 100) : null;
    const rows = campusIds.map(id => ({
      campus_id: id,
      product_type: productType,
      pricing_tier: tier,
      access_period_key: periodKey,
      price_cents: priceCents,
      anchor_price_cents: anchorCents,
      discount_label: discountLabel || null,
      checkout_label: checkoutLabel || null,
      label: period.label,
      valid_from: period.valid_from,
      valid_until: period.valid_until,
      is_active: isActive,
    }));
    const { error } = await (supabase as any).from("campus_pricing").insert(rows);
    setSaving(false);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: `Applied to ${campusIds.length} campus${campusIds.length === 1 ? "" : "es"}` });
    onApplied();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Apply pricing to {campusIds.length} campus{campusIds.length === 1 ? "" : "es"}</DialogTitle>
          <DialogDescription>
            Inserts a new pricing row for the selected access period on each selected campus.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label className="text-xs">Access period</Label>
            <Select value={periodKey} onValueChange={onPickPeriod}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Pick a period" /></SelectTrigger>
              <SelectContent>
                {accessPeriods.map(p => (
                  <SelectItem key={p.access_period_key} value={p.access_period_key}>
                    {p.label} ({new Date(p.valid_from).toLocaleDateString()} → {new Date(p.valid_until).toLocaleDateString()})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Pricing tier</Label>
            <Select value={tier} onValueChange={(v) => setTier(v as PricingTier)}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PRICING_TIERS.map(t => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Product type</Label>
            <Input className="h-9" value={productType} onChange={(e) => setProductType(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Price ($)</Label>
            <Input className="h-9" type="number" value={priceDollars}
              onChange={(e) => setPriceDollars(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Anchor price ($)</Label>
            <Input className="h-9" type="number" value={anchorDollars}
              onChange={(e) => setAnchorDollars(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Discount label</Label>
            <Input className="h-9" value={discountLabel}
              onChange={(e) => setDiscountLabel(e.target.value)} placeholder="50% off" />
          </div>
          <div>
            <Label className="text-xs">Checkout label</Label>
            <Input className="h-9" value={checkoutLabel}
              onChange={(e) => setCheckoutLabel(e.target.value)} />
          </div>
          <div className="col-span-2 flex items-center gap-4 pt-1">
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <span className="text-xs">Active</span>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={replaceExisting} onCheckedChange={setReplaceExisting} />
              <span className="text-xs">Replace existing rows for this period</span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={apply} disabled={saving}>
            {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
            Apply pricing
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Outreach Panel ───────────────────────────────────────────────────
function OutreachPanel({ campus, onChanged }: { campus: Campus; onChanged: () => void }) {
  const { toast } = useToast();
  const [draft, setDraft] = useState({
    outreach_status: campus.outreach_status || "not_started",
    best_contact_type: campus.best_contact_type || "unknown",
    warm_connection_notes: campus.warm_connection_notes || "",
    outreach_notes: campus.outreach_notes || "",
    next_action: campus.next_action || "",
  });
  const [saving, setSaving] = useState(false);
  const [logging, setLogging] = useState(false);

  const save = async () => {
    setSaving(true);
    const { error } = await (supabase as any).from("campuses").update({
      outreach_status: draft.outreach_status,
      best_contact_type: draft.best_contact_type,
      warm_connection_notes: draft.warm_connection_notes || null,
      outreach_notes: draft.outreach_notes || null,
      next_action: draft.next_action || null,
    }).eq("id", campus.id);
    setSaving(false);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
      return;
    }
    onChanged();
    toast({ title: "Outreach saved" });
  };

  const logOutreach = async () => {
    setLogging(true);
    const { error } = await (supabase as any).from("campuses")
      .update({ last_outreach_at: new Date().toISOString() })
      .eq("id", campus.id);
    setLogging(false);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
      return;
    }
    onChanged();
    toast({ title: "Logged outreach as today" });
  };

  return (
    <Card className="border-slate-200">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Outreach Readiness</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Tracking only — full outreach automation lives elsewhere.
            </p>
          </div>
          <div className="text-right text-[11px] text-muted-foreground">
            <div>Last outreach</div>
            <div className="text-slate-700 font-medium">
              {campus.last_outreach_at
                ? new Date(campus.last_outreach_at).toLocaleDateString()
                : "Never"}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-[11px]">Outreach status</Label>
            <Select value={draft.outreach_status}
              onValueChange={(v) => setDraft(d => ({ ...d, outreach_status: v }))}>
              <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {OUTREACH_STATUSES.map(s => (
                  <SelectItem key={s} value={s}>{OUTREACH_LABEL[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[11px]">Best contact type</Label>
            <Select value={draft.best_contact_type}
              onValueChange={(v) => setDraft(d => ({ ...d, best_contact_type: v }))}>
              <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {CONTACT_TYPES.map(s => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label className="text-[11px]">Warm connection notes</Label>
          <Textarea rows={2} value={draft.warm_connection_notes}
            placeholder="Who do we know on campus? Mutuals, referrals, prior students…"
            onChange={(e) => setDraft(d => ({ ...d, warm_connection_notes: e.target.value }))} />
        </div>

        <div>
          <Label className="text-[11px]">Outreach notes</Label>
          <Textarea rows={3} value={draft.outreach_notes}
            placeholder="What's been tried, what worked, what didn't…"
            onChange={(e) => setDraft(d => ({ ...d, outreach_notes: e.target.value }))} />
        </div>

        <div>
          <Label className="text-[11px]">Next action</Label>
          <Input className="h-9 text-xs" value={draft.next_action}
            placeholder="e.g. Email Prof Smith re: ACCY 303 syllabus"
            onChange={(e) => setDraft(d => ({ ...d, next_action: e.target.value }))} />
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
            Save outreach
          </Button>
          <Button size="sm" variant="outline" onClick={logOutreach} disabled={logging}>
            {logging ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
            Log outreach today
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Intelligence Badges (table row) ──────────────────────────────────
function IntelligenceBadges({ c }: { c: Campus }) {
  const intro = (c.adoption_count_intro || 0) > 0;
  const inter = (c.adoption_count_intermediate || 0) > 0;
  const both = intro && inter;
  const badges: Array<{ label: string; tone: string }> = [];

  if (both) badges.push({ label: "Both Tracks", tone: "bg-violet-100 text-violet-800 border-violet-200" });
  else if (intro) badges.push({ label: "Intro Heavy", tone: "bg-sky-100 text-sky-800 border-sky-200" });
  else if (inter) badges.push({ label: "Intermediate Heavy", tone: "bg-indigo-100 text-indigo-800 border-indigo-200" });

  if (c.international) badges.push({ label: "International", tone: "bg-amber-50 text-amber-800 border-amber-200" });
  if (c.institution_type === "community_college") {
    badges.push({ label: "Community College", tone: "bg-teal-50 text-teal-800 border-teal-200" });
  }
  if ((c.priority_tier || "") === "tier_1") {
    badges.push({ label: "High Priority", tone: "bg-rose-600 text-white border-rose-600" });
  }

  if (badges.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {badges.map(b => (
        <Badge key={b.label} variant="outline" className={`text-[10px] ${b.tone}`}>{b.label}</Badge>
      ))}
    </div>
  );
}

// ── Intelligence Card (detail drawer) ────────────────────────────────
function IntelligenceCard({
  campus, signals, onChanged,
}: {
  campus: Campus;
  signals: CampusSignal[];
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [recomputing, setRecomputing] = useState(false);

  const recompute = async () => {
    setRecomputing(true);
    const { error } = await (supabase as any).rpc("recompute_campus_priority", { p_campus_id: campus.id });
    setRecomputing(false);
    if (error) {
      toast({ title: "Recompute failed", description: error.message, variant: "destructive" });
      return;
    }
    onChanged();
    toast({ title: "Priority recomputed" });
  };

  const tier = campus.priority_tier || "tier_4";
  const score = campus.priority_score ?? 0;
  const tracks = (campus.adoption_tracks || []) as string[];

  const signalsByType = useMemo(() => {
    const m = new Map<string, CampusSignal>();
    signals.forEach(s => {
      const cur = m.get(s.signal_type);
      if (!cur || new Date(s.created_at) > new Date(cur.created_at)) m.set(s.signal_type, s);
    });
    return m;
  }, [signals]);

  return (
    <div className="space-y-4">
      <Card className="border-slate-200">
        <CardContent className="p-4 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Campus Intelligence</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Foundational scoring for outreach prioritization.
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={recompute} disabled={recomputing}>
              {recomputing ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
              Recompute
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-md border border-slate-200 p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Priority score</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">{score}</p>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Tier</p>
              <Badge variant="outline" className={`mt-1 text-xs ${TIER_TONE[tier]}`}>
                {tier.replace("tier_", "Tier ")}
              </Badge>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Institution</p>
              <p className="text-sm font-medium text-slate-900 mt-1 capitalize">
                {(campus.institution_type || "unknown").replace(/_/g, " ")}
              </p>
              {campus.international && (
                <Badge variant="outline" className="mt-1 text-[10px] bg-amber-50 text-amber-800 border-amber-200">
                  International
                </Badge>
              )}
            </div>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Adoption</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded border border-slate-200 px-2 py-1.5">
                <span className="text-muted-foreground">Total: </span>
                <span className="font-semibold">{campus.adoption_count_total ?? 0}</span>
              </div>
              <div className="rounded border border-slate-200 px-2 py-1.5">
                <span className="text-muted-foreground">Intro: </span>
                <span className="font-semibold">{campus.adoption_count_intro ?? 0}</span>
              </div>
              <div className="rounded border border-slate-200 px-2 py-1.5">
                <span className="text-muted-foreground">Intermediate: </span>
                <span className="font-semibold">{campus.adoption_count_intermediate ?? 0}</span>
              </div>
            </div>
            {tracks.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {tracks.map(t => (
                  <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                ))}
              </div>
            )}
            {Array.isArray(campus.adoption_sources) && campus.adoption_sources.length > 0 && (
              <div className="mt-2">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Adoption sources</p>
                <div className="flex flex-wrap gap-1">
                  {(campus.adoption_sources as any[]).map((s, i) => (
                    <Badge key={i} variant="outline" className="text-[10px] bg-slate-50">{String(s)}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
              Source signals ({signalsByType.size})
            </p>
            {signalsByType.size === 0 ? (
              <p className="text-xs text-muted-foreground italic">No signals recorded yet.</p>
            ) : (
              <div className="space-y-1">
                {Array.from(signalsByType.values()).map(s => (
                  <div key={s.id} className="flex items-center justify-between rounded border border-slate-200 px-2 py-1.5 text-xs">
                    <div>
                      <span className="font-medium">{s.signal_type.replace(/_/g, " ")}</span>
                      {s.signal_source && (
                        <span className="text-muted-foreground ml-1">· {s.signal_source}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{s.signal_value ?? "—"}</span>
                      {s.confidence_score != null && (
                        <span className="text-[10px] text-muted-foreground">
                          {Math.round((s.confidence_score || 0) * 100)}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
              Enrichment placeholders
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <PlaceholderTile
                label="Reddit"
                value={signalsByType.get("reddit_mentions")?.signal_value ?? null}
                hint="Run Reddit history scan"
              />
              <PlaceholderTile
                label="RateMyProfessor"
                value={signalsByType.get("rmp_rating")?.signal_value ?? null}
                hint="Add professor/RMP signal"
              />
              <PlaceholderTile
                label="BAP chapter"
                value={signalsByType.get("bap_presence")?.signal_value ?? null}
                hint="Confirm BAP chapter"
              />
              <PlaceholderTile
                label="Greek presence"
                value={signalsByType.get("greek_presence")?.signal_value ?? null}
                hint="Research Greek presence"
              />
              <PlaceholderTile
                label="Existing signups"
                value={signalsByType.get("existing_signups")?.signal_value ?? null}
                hint="Pull existing signup data"
              />
              <PlaceholderTile
                label="Outreach"
                value={null}
                hint={OUTREACH_LABEL[campus.outreach_status || "not_started"]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-md border border-slate-200 p-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Outreach readiness</p>
              <p className="text-sm font-medium mt-1">
                {OUTREACH_LABEL[campus.outreach_status || "not_started"] || "Not started"}
              </p>
              {campus.next_action && (
                <p className="text-[11px] text-muted-foreground mt-1">Next: {campus.next_action}</p>
              )}
            </div>
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
              <p className="text-[10px] uppercase tracking-wide text-amber-900">Future opportunities</p>
              <ul className="text-[11px] text-amber-900 mt-1 space-y-0.5 list-disc list-inside">
                {!signalsByType.has("greek_presence") && <li>Research Greek presence</li>}
                {!signalsByType.has("bap_presence") && <li>Confirm BAP chapter</li>}
                {!signalsByType.has("reddit_mentions") && <li>Run Reddit history scan</li>}
                {!signalsByType.has("rmp_rating") && <li>Add professor/RMP signal</li>}
                {(campus.adoption_count_total || 0) === 0 && <li>Add course codes / adoption data</li>}
                {!signalsByType.has("existing_signups") && <li>Add pricing &amp; signup baseline</li>}
                {!tracks.includes("intro") && <li>Add Intro track adoption</li>}
                {!tracks.includes("intermediate") && <li>Add Intermediate track adoption</li>}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── RMP (Rate My Professor) Signal Panel ─────────────────────────────
const RMP_STATUS_TONE: Record<string, string> = {
  not_started: "bg-slate-100 text-slate-700 border-slate-200",
  needs_lookup: "bg-amber-50 text-amber-800 border-amber-200",
  matched: "bg-emerald-100 text-emerald-800 border-emerald-200",
  needs_manual_match: "bg-amber-100 text-amber-800 border-amber-300",
  unavailable: "bg-rose-50 text-rose-700 border-rose-200",
  failed: "bg-rose-100 text-rose-800 border-rose-200",
  no_match: "bg-slate-100 text-slate-600 border-slate-200",
  error: "bg-rose-100 text-rose-800 border-rose-200",
};

interface RmpCandidate {
  legacy_id: number;
  graphql_id: string;
  name: string;
  city: string | null;
  state: string | null;
  url: string;
  name_similarity: number;
  city_match: boolean;
  state_match: boolean;
  confidence: number;
  confidence_band: "high" | "medium" | "low";
}

function parseLegacyIdFromUrl(url: string): string | null {
  const m = url.match(/\/school\/(\d+)/);
  return m ? m[1] : null;
}

function RmpSignalPanel({ campus, onChanged }: { campus: Campus; onChanged: () => void }) {
  const { toast } = useToast();
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [manualUrl, setManualUrl] = useState("");

  const status = campus.rmp_match_status || "not_started";
  const candidates: RmpCandidate[] = useMemo(() => {
    const raw = campus.rmp_raw_matches_json;
    if (!raw || typeof raw !== "object") return [];
    const arr = Array.isArray(raw.candidates) ? raw.candidates : [];
    return arr as RmpCandidate[];
  }, [campus.rmp_raw_matches_json]);
  const isGeneric = !!(campus.rmp_raw_matches_json && (campus.rmp_raw_matches_json as any).is_generic);

  const runResolve = async () => {
    setResolving(true);
    try {
      const { data, error } = await (supabase as any).functions.invoke("rmp-resolve-school", {
        body: { campus_id: campus.id },
      });
      if (error) throw error;
      onChanged();
      toast({
        title: "RMP lookup complete",
        description: `Status: ${data?.status || "?"} · ${data?.candidates ?? 0} candidate(s)`,
      });
    } catch (e: any) {
      toast({ title: "RMP lookup failed", description: e.message, variant: "destructive" });
    } finally {
      setResolving(false);
    }
  };

  const selectCandidate = async (c: RmpCandidate) => {
    setSaving(true);
    const { error } = await (supabase as any).from("campuses").update({
      rmp_school_id: String(c.legacy_id),
      rmp_school_url: c.url,
      rmp_school_name: c.name,
      rmp_match_status: "matched",
      rmp_match_confidence: c.confidence,
      rmp_match_notes: `Manually selected (${c.confidence_band}, ${c.confidence}%).`,
      rmp_last_checked_at: new Date().toISOString(),
    }).eq("id", campus.id);
    setSaving(false);
    if (error) {
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
      return;
    }
    onChanged();
    toast({ title: "RMP match saved" });
  };

  const saveManualUrl = async () => {
    const id = parseLegacyIdFromUrl(manualUrl.trim());
    if (!id) {
      toast({ title: "Invalid URL", description: "Expected .../school/<numeric-id>", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await (supabase as any).from("campuses").update({
      rmp_school_id: id,
      rmp_school_url: `https://www.ratemyprofessors.com/school/${id}`,
      rmp_match_status: "matched",
      rmp_match_confidence: 100,
      rmp_match_notes: "Manually entered URL.",
      rmp_last_checked_at: new Date().toISOString(),
    }).eq("id", campus.id);
    setSaving(false);
    if (error) {
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
      return;
    }
    setManualUrl("");
    onChanged();
    toast({ title: "RMP URL saved" });
  };

  const clearMatch = async () => {
    setSaving(true);
    await (supabase as any).from("campuses").update({
      rmp_school_id: null,
      rmp_school_url: null,
      rmp_school_name: null,
      rmp_match_status: candidates.length > 0 ? "needs_manual_match" : "not_started",
      rmp_match_confidence: 0,
    }).eq("id", campus.id);
    setSaving(false);
    onChanged();
  };

  return (
    <Card className="border-slate-200">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Rate My Professor</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Internal-only school ID resolver. Never shown to students.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={`text-[10px] ${RMP_STATUS_TONE[status] || RMP_STATUS_TONE.not_started}`}>
              {status.replace(/_/g, " ")}
            </Badge>
            {isGeneric && (
              <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-800 border-amber-200">
                generic name
              </Badge>
            )}
          </div>
        </div>

        {campus.rmp_school_id && (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs space-y-1">
            <div className="font-medium text-emerald-900">Current match</div>
            <div className="text-slate-700">
              {campus.rmp_school_name || "—"} · ID {campus.rmp_school_id} · {campus.rmp_match_confidence ?? 0}%
            </div>
            <div className="flex items-center gap-3">
              <a href={campus.rmp_school_url || "#"} target="_blank" rel="noreferrer"
                className="text-emerald-700 underline inline-flex items-center gap-1">
                Open RMP page <ExternalLink className="w-3 h-3" />
              </a>
              <button onClick={clearMatch} disabled={saving} className="text-rose-700 hover:underline">
                Clear match
              </button>
            </div>
            {campus.rmp_match_notes && (
              <div className="text-[10px] text-muted-foreground">{campus.rmp_match_notes}</div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button size="sm" onClick={runResolve} disabled={resolving}>
            {resolving ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Search className="w-3.5 h-3.5 mr-1.5" />}
            {candidates.length > 0 ? "Re-run RMP lookup" : "Find RMP school"}
          </Button>
          {campus.rmp_last_checked_at && (
            <span className="text-[10px] text-muted-foreground">
              Last checked: {new Date(campus.rmp_last_checked_at).toLocaleString()}
            </span>
          )}
        </div>

        {candidates.length > 0 && (
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
              Candidate matches ({candidates.length})
            </p>
            <div className="space-y-1.5">
              {candidates.map((c) => {
                const isCurrent = String(c.legacy_id) === campus.rmp_school_id;
                const bandTone =
                  c.confidence_band === "high" ? "bg-emerald-100 text-emerald-800 border-emerald-200" :
                  c.confidence_band === "medium" ? "bg-amber-100 text-amber-800 border-amber-200" :
                  "bg-slate-100 text-slate-700 border-slate-200";
                return (
                  <div key={c.legacy_id}
                    className={`rounded border p-2 text-xs flex items-start justify-between gap-2 ${isCurrent ? "border-emerald-300 bg-emerald-50/50" : "border-slate-200"}`}>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900 truncate">{c.name}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {[c.city, c.state].filter(Boolean).join(", ") || "—"}
                        {" · "}name {Math.round(c.name_similarity * 100)}%
                        {c.city_match && " · city ✓"}
                        {c.state_match && " · state ✓"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Badge variant="outline" className={`text-[10px] ${bandTone}`}>
                        {c.confidence}%
                      </Badge>
                      <a href={c.url} target="_blank" rel="noreferrer" className="text-slate-500 hover:text-slate-900">
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <Button size="sm" variant={isCurrent ? "secondary" : "outline"}
                        className="h-7 text-[11px] px-2"
                        disabled={saving || isCurrent}
                        onClick={() => selectCandidate(c)}>
                        {isCurrent ? "Selected" : "Select"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="border-t border-slate-200 pt-3 space-y-2">
          <Label className="text-[11px]">Manual RMP school URL</Label>
          <div className="flex items-center gap-2">
            <Input className="h-9 text-xs" value={manualUrl}
              placeholder="https://www.ratemyprofessors.com/school/1234"
              onChange={(e) => setManualUrl(e.target.value)} />
            <Button size="sm" onClick={saveManualUrl} disabled={saving || !manualUrl.trim()}>
              Save URL
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">
            School ID is parsed from the URL. Use this when none of the candidates is correct.
          </p>
        </div>

        <p className="text-[10px] text-muted-foreground italic leading-relaxed border-t border-slate-200 pt-3">
          Internal only. Never publish professor names or RMP ratings on landing pages.
          Treat RMP as a soft signal. Generic / system-level institution names are capped at medium confidence.
        </p>
      </CardContent>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border border-slate-200 px-2 py-1.5">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function PlaceholderTile({ label, value, hint }: { label: string; value: number | null; hint: string }) {
  const hasValue = value !== null && value !== undefined;
  return (
    <div className={`rounded border px-2 py-1.5 ${hasValue ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50"}`}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
        {hasValue ? (
          <span className="text-xs font-semibold text-slate-900">{value}</span>
        ) : (
          <span className="text-[10px] text-muted-foreground italic">pending</span>
        )}
      </div>
      <div className="text-[10px] text-muted-foreground mt-0.5">{hint}</div>
    </div>
  );
}

// ── Campus Intelligence Section (strategic prioritization view) ──────
function CampusIntelligenceSection({
  campuses, signals, onPick, onChanged,
}: {
  campuses: Campus[];
  signals: CampusSignal[];
  onPick: (c: Campus) => void;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [recomputing, setRecomputing] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const signalsByCampus = useMemo(() => {
    const m = new Map<string, CampusSignal[]>();
    signals.forEach(s => {
      const arr = m.get(s.campus_id) || [];
      arr.push(s);
      m.set(s.campus_id, arr);
    });
    return m;
  }, [signals]);

  const hasSignal = (campusId: string, predicate: (s: CampusSignal) => boolean) =>
    (signalsByCampus.get(campusId) || []).some(predicate);

  const isOpenSyllabus = (c: Campus) => {
    const sources = Array.isArray(c.adoption_sources) ? c.adoption_sources : [];
    if (sources.some((s: any) => String(s).toLowerCase().includes("opensyllabus"))) return true;
    return hasSignal(c.id, s =>
      (s.signal_type || "").startsWith("opensyllabus") ||
      (s.signal_source || "").toLowerCase().includes("opensyllabus")
    );
  };
  const isMcGrawHill = (c: Campus) => {
    const sources = Array.isArray(c.adoption_sources) ? c.adoption_sources : [];
    if (sources.some((s: any) => String(s).toLowerCase().includes("mcgraw"))) return true;
    return hasSignal(c.id, s =>
      (s.signal_type || "").includes("mcgrawhill") ||
      (s.signal_source || "").toLowerCase().includes("mcgraw")
    );
  };
  const isBothTracks = (c: Campus) =>
    (c.adoption_count_intro || 0) > 0 && (c.adoption_count_intermediate || 0) > 0;

  const topCampuses = useMemo(() => {
    return [...campuses]
      .sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0))
      .slice(0, 10);
  }, [campuses]);

  const buckets = useMemo(() => ({
    opensyl: campuses.filter(isOpenSyllabus),
    mcgraw: campuses.filter(isMcGrawHill),
    both: campuses.filter(isBothTracks),
    intl: campuses.filter(c => c.international === true),
    tier1: campuses.filter(c => (c.priority_tier || "") === "tier_1"),
  }), [campuses, signalsByCampus]);

  const missingNextStep = (c: Campus): string => {
    if (!c.country_code) return "HIPOLABS lookup";
    if ((c.adoption_count_total || 0) === 0) return "Add adoption data";
    if (!c.priority_score) return "Recompute score";
    if ((c.adoption_count_intro || 0) > 0 && (c.adoption_count_intermediate || 0) === 0) return "Confirm intermediate adoption";
    if (!hasSignal(c.id, s => s.signal_type === "greek_presence")) return "Research Greek presence";
    if (!hasSignal(c.id, s => s.signal_type === "bap_presence")) return "Confirm BAP chapter";
    if (!hasSignal(c.id, s => s.signal_type === "reddit_mentions")) return "Run Reddit scan";
    if ((c.outreach_status || "not_started") === "not_started") return "Start outreach research";
    return "Ready for outreach";
  };

  const recomputeAll = async () => {
    if (campuses.length === 0) return;
    setRecomputing(true);
    setProgress({ done: 0, total: campuses.length });
    let updated = 0;
    let failed = 0;
    for (const c of campuses) {
      const { error } = await (supabase as any).rpc("recompute_campus_priority", { p_campus_id: c.id });
      if (error) failed++; else updated++;
      setProgress(p => p ? { ...p, done: p.done + 1 } : null);
    }
    setRecomputing(false);
    setProgress(null);
    onChanged();
    toast({
      title: "Scores recomputed",
      description: `${campuses.length} processed · ${updated} updated · ${failed} failed`,
    });
  };

  return (
    <Card className="border-slate-200 mt-4">
      <CardContent className="p-4 space-y-5">
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Campus Intelligence</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Strategic prioritization · top campuses, signal coverage, and next steps.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {progress && (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {progress.done}/{progress.total}
              </span>
            )}
            <Button size="sm" variant="outline" onClick={recomputeAll} disabled={recomputing || campuses.length === 0}>
              {recomputing ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
              Recompute all scores
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <SignalSummaryCard label="OpenSyllabus" count={buckets.opensyl.length} tone="bg-sky-50 border-sky-200 text-sky-900" />
          <SignalSummaryCard label="McGraw Hill" count={buckets.mcgraw.length} tone="bg-indigo-50 border-indigo-200 text-indigo-900" />
          <SignalSummaryCard label="Both Tracks" count={buckets.both.length} tone="bg-violet-50 border-violet-200 text-violet-900" />
          <SignalSummaryCard label="International" count={buckets.intl.length} tone="bg-amber-50 border-amber-200 text-amber-900" />
          <SignalSummaryCard label="Tier 1" count={buckets.tier1.length} tone="bg-emerald-50 border-emerald-200 text-emerald-900" />
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-2">
            Top 10 priority campuses
          </p>
          {topCampuses.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No campuses yet.</p>
          ) : (
            <div className="border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="text-left px-3 py-2">Campus</th>
                    <th className="text-right px-3 py-2">Score</th>
                    <th className="text-center px-3 py-2">Tier</th>
                    <th className="text-left px-3 py-2">Tracks</th>
                    <th className="text-right px-3 py-2">Adoption</th>
                    <th className="text-left px-3 py-2">Missing next step</th>
                  </tr>
                </thead>
                <tbody>
                  {topCampuses.map(c => {
                    const intro = (c.adoption_count_intro || 0) > 0;
                    const inter = (c.adoption_count_intermediate || 0) > 0;
                    const tracks = intro && inter ? "Both" : intro ? "Intro" : inter ? "Intermediate" : "—";
                    return (
                      <tr
                        key={c.id}
                        className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer"
                        onClick={() => onPick(c)}
                      >
                        <td className="px-3 py-2">
                          <div className="font-medium text-slate-900">
                            {c.institution_name || c.name || "—"}
                          </div>
                          {c.city && (
                            <div className="text-[10px] text-muted-foreground">
                              {[c.city, c.state, c.country_code].filter(Boolean).join(", ")}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-slate-900">
                          {c.priority_score ?? 0}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Badge variant="outline" className={`text-[10px] ${TIER_TONE[c.priority_tier || "tier_4"]}`}>
                            {(c.priority_tier || "tier_4").replace("tier_", "T")}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 text-slate-700">{tracks}</td>
                        <td className="px-3 py-2 text-right text-slate-700 tabular-nums">
                          {c.adoption_count_total ?? 0}
                          <span className="text-[10px] text-muted-foreground ml-1">
                            ({c.adoption_count_intro ?? 0}/{c.adoption_count_intermediate ?? 0})
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-600">{missingNextStep(c)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function SignalSummaryCard({ label, count, tone }: { label: string; count: number; tone: string }) {
  return (
    <div className={`rounded-md border p-3 ${tone}`}>
      <div className="text-[10px] uppercase tracking-wide opacity-70">{label}</div>
      <div className="text-2xl font-semibold mt-0.5 tabular-nums">{count}</div>
      <div className="text-[10px] opacity-70 mt-0.5">campuses</div>
    </div>
  );
}

// ── Preseed Campuses Dialog ──────────────────────────────────────────
type ParsedRow = {
  institution_name: string;
  city: string | null;
  state: string | null;
  country: string | null;
  adoption_tracks: string[];
  adoption_sources: string[];
  adoption_count_total: number | null;
  adoption_count_intro: number | null;
  adoption_count_intermediate: number | null;
  international: boolean;
  errors: string[];
  duplicateOf: string | null; // existing campus id
};

const COUNTRY_TO_CODE: Record<string, string> = {
  "united states": "US", "usa": "US", "us": "US", "u.s.": "US", "u.s.a.": "US",
  "canada": "CA", "ca": "CA",
  "united kingdom": "GB", "uk": "GB", "gb": "GB", "england": "GB",
  "australia": "AU", "au": "AU",
  "ireland": "IE", "ie": "IE",
};

function normalizeCountryCode(country: string | null): { name: string | null; code: string | null; international: boolean } {
  if (!country) return { name: null, code: null, international: false };
  const k = country.trim().toLowerCase();
  const code = COUNTRY_TO_CODE[k] || (country.trim().length === 2 ? country.trim().toUpperCase() : null);
  return {
    name: country.trim(),
    code,
    international: code ? code !== "US" : false,
  };
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

function parseList(v: any): string[] {
  if (Array.isArray(v)) return v.map(x => String(x).trim()).filter(Boolean);
  if (v == null || v === "") return [];
  return String(v).split(/[;,|]/).map(s => s.trim()).filter(Boolean);
}

function parsePreseedInput(text: string): { rows: any[]; format: "json" | "csv" | null; parseError: string | null } {
  const trimmed = text.trim();
  if (!trimmed) return { rows: [], format: null, parseError: null };

  // Try JSON first
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return { rows: arr, format: "json", parseError: null };
    } catch (e: any) {
      return { rows: [], format: "json", parseError: `JSON parse error: ${e.message}` };
    }
  }

  // CSV
  const lines = trimmed.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return { rows: [], format: "csv", parseError: "CSV needs a header row and at least one data row." };
  const splitCSV = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; continue; }
      if (ch === '"') { inQ = !inQ; continue; }
      if (ch === "," && !inQ) { out.push(cur); cur = ""; continue; }
      cur += ch;
    }
    out.push(cur);
    return out.map(s => s.trim());
  };
  const headers = splitCSV(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, "_"));
  const rows = lines.slice(1).map(line => {
    const vals = splitCSV(line);
    const obj: any = {};
    headers.forEach((h, i) => { obj[h] = vals[i] ?? ""; });
    return obj;
  });
  return { rows, format: "csv", parseError: null };
}

function normalizeRow(raw: any, existing: Campus[]): ParsedRow {
  const errors: string[] = [];
  const institution_name = String(raw.institution_name || raw.name || "").trim();
  const city = (raw.city ? String(raw.city).trim() : null) || null;
  const stateRaw = raw.state ?? raw.region ?? raw.state_region ?? null;
  const state = stateRaw ? String(stateRaw).trim() : null;
  const countryRaw = raw.country ? String(raw.country).trim() : null;
  const adoption_tracks = parseList(raw.adoption_tracks).map(s => s.toLowerCase());
  const adoption_sources = parseList(raw.adoption_sources);
  const toNum = (v: any) => {
    if (v == null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const adoption_count_total = toNum(raw.adoption_count_total);
  const adoption_count_intro = toNum(raw.adoption_count_intro);
  const adoption_count_intermediate = toNum(raw.adoption_count_intermediate);
  const { name: country, international } = normalizeCountryCode(countryRaw);

  if (!institution_name) errors.push("missing institution_name");
  if (!city) errors.push("missing city");
  if (!state) errors.push("missing state/region");
  if (!country) errors.push("missing country");
  if (adoption_tracks.length === 0) errors.push("missing adoption_tracks");
  if (adoption_sources.length === 0) errors.push("missing adoption_sources");
  if (adoption_count_total == null) errors.push("missing adoption_count_total");

  // Dedupe lookup
  const key = `${institution_name.toLowerCase()}|${(city || "").toLowerCase()}|${(country || "").toLowerCase()}`;
  const dup = existing.find(c => {
    const ck = `${(c.institution_name || c.name || "").toLowerCase()}|${(c.city || "").toLowerCase()}|${(c.country || "").toLowerCase()}`;
    return ck === key;
  });

  return {
    institution_name,
    city,
    state,
    country,
    adoption_tracks,
    adoption_sources,
    adoption_count_total,
    adoption_count_intro,
    adoption_count_intermediate,
    international,
    errors,
    duplicateOf: dup?.id || null,
  };
}

function PreseedCampusesDialog({
  open, onOpenChange, existingCampuses, onImported, onPickSavedView,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  existingCampuses: Campus[];
  onImported: () => void;
  onPickSavedView: (view: string) => void;
}) {
  const { toast } = useToast();
  const [text, setText] = useState("");
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [summary, setSummary] = useState<null | { created: number; updated: number; failed: number; skipped: number }>(null);

  const reset = () => { setText(""); setSummary(null); setProgress(null); };

  const onFile = async (file: File) => {
    const txt = await file.text();
    setText(txt);
  };

  const { rows: rawRows, format, parseError } = useMemo(() => parsePreseedInput(text), [text]);

  const parsed = useMemo<ParsedRow[]>(() => {
    return rawRows.map(r => normalizeRow(r, existingCampuses));
  }, [rawRows, existingCampuses]);

  const stats = useMemo(() => {
    const total = parsed.length;
    const dupes = parsed.filter(p => p.duplicateOf).length;
    const missingCountry = parsed.filter(p => !p.country).length;
    const missingTrack = parsed.filter(p => p.adoption_tracks.length === 0).length;
    const intl = parsed.filter(p => p.international).length;
    const intro = parsed.filter(p => p.adoption_tracks.includes("intro")).length;
    const inter = parsed.filter(p => p.adoption_tracks.includes("intermediate")).length;
    const both = parsed.filter(p => p.adoption_tracks.includes("intro") && p.adoption_tracks.includes("intermediate")).length;
    const valid = parsed.filter(p => p.errors.length === 0).length;
    return { total, dupes, missingCountry, missingTrack, intl, intro, inter, both, valid };
  }, [parsed]);

  const runImport = async () => {
    const importable = parsed.filter(p => p.errors.length === 0);
    if (importable.length === 0) {
      toast({ title: "Nothing to import", description: "Fix validation errors first.", variant: "destructive" });
      return;
    }
    setImporting(true);
    setProgress({ done: 0, total: importable.length });
    let created = 0, updated = 0, failed = 0;
    const skipped = parsed.length - importable.length;

    // Track slugs in this batch to avoid collisions
    const usedSlugs = new Set<string>(existingCampuses.map(c => c.slug).filter(Boolean) as string[]);

    for (const row of importable) {
      try {
        const tracks = Array.from(new Set(row.adoption_tracks));
        const intro = row.adoption_count_intro ?? (tracks.includes("intro") ? row.adoption_count_total ?? 0 : 0);
        const inter = row.adoption_count_intermediate ?? (tracks.includes("intermediate") ? row.adoption_count_total ?? 0 : 0);
        const total = row.adoption_count_total ?? ((intro || 0) + (inter || 0));

        if (row.duplicateOf) {
          // Update existing campus
          const existing = existingCampuses.find(c => c.id === row.duplicateOf)!;
          const mergedTracks = Array.from(new Set([...((existing.adoption_tracks || []) as string[]), ...tracks]));
          const existingSources = Array.isArray(existing.adoption_sources) ? existing.adoption_sources : [];
          const mergedSources = Array.from(new Set([...existingSources.map(String), ...row.adoption_sources]));
          const mergedTotal = Math.max(existing.adoption_count_total || 0, total);
          const mergedIntro = Math.max(existing.adoption_count_intro || 0, intro || 0);
          const mergedInter = Math.max(existing.adoption_count_intermediate || 0, inter || 0);

          const { error: upErr } = await (supabase as any)
            .from("campuses")
            .update({
              city: existing.city || row.city,
              state: existing.state || row.state,
              country: existing.country || row.country,
              international: existing.international || row.international,
              adoption_tracks: mergedTracks,
              adoption_sources: mergedSources,
              adoption_count_total: mergedTotal,
              adoption_count_intro: mergedIntro,
              adoption_count_intermediate: mergedInter,
            })
            .eq("id", existing.id);
          if (upErr) throw upErr;

          // Upsert intelligence row
          await (supabase as any).from("campus_intelligence").upsert({
            campus_id: existing.id,
            institution_name: existing.institution_name || row.institution_name,
            city: existing.city || row.city,
            state: existing.state || row.state,
            country: existing.country || row.country,
            international: existing.international || row.international,
            adoption_tracks: mergedTracks,
            adoption_sources: mergedSources,
            adoption_count_total: mergedTotal,
            adoption_count_intro: mergedIntro,
            adoption_count_intermediate: mergedInter,
          }, { onConflict: "campus_id" });

          updated++;
        } else {
          // Create new
          let slug = slugify(`${row.institution_name}-${row.city || ""}`);
          let suffix = 1;
          while (usedSlugs.has(slug)) {
            slug = `${slugify(`${row.institution_name}-${row.city || ""}`)}-${++suffix}`;
          }
          usedSlugs.add(slug);

          const { data: inserted, error: insErr } = await (supabase as any)
            .from("campuses")
            .insert({
              name: row.institution_name,
              institution_name: row.institution_name,
              slug,
              timezone: "America/Chicago",
              domains: [],
              is_active: false,
              status: "draft_imported",
              landing_page_status: "hidden",
              hipolabs_status: "not_started",
              ai_enrichment_status: "not_started",
              outreach_status: "not_started",
              city: row.city,
              state: row.state,
              country: row.country,
              international: row.international,
              adoption_tracks: tracks,
              adoption_sources: row.adoption_sources,
              adoption_count_total: total,
              adoption_count_intro: intro,
              adoption_count_intermediate: inter,
            })
            .select("id")
            .maybeSingle();
          if (insErr) throw insErr;

          if (inserted?.id) {
            await (supabase as any).from("campus_intelligence").insert({
              campus_id: inserted.id,
              institution_name: row.institution_name,
              city: row.city,
              state: row.state,
              country: row.country,
              international: row.international,
              adoption_tracks: tracks,
              adoption_sources: row.adoption_sources,
              adoption_count_total: total,
              adoption_count_intro: intro,
              adoption_count_intermediate: inter,
            });
          }
          created++;
        }
      } catch (e) {
        failed++;
        console.error("[preseed] row failed", e);
      }
      setProgress(p => p ? { ...p, done: p.done + 1 } : null);
    }

    setImporting(false);
    setSummary({ created, updated, failed, skipped });
    onImported();
    toast({
      title: "Preseed complete",
      description: `${created} created · ${updated} updated · ${failed} failed · ${skipped} skipped`,
    });
  };

  const exampleJson = `[
  {
    "institution_name": "Example State University",
    "city": "Springfield",
    "state": "IL",
    "country": "United States",
    "adoption_tracks": ["intro", "intermediate"],
    "adoption_sources": ["OpenSyllabus"],
    "adoption_count_total": 12,
    "adoption_count_intro": 7,
    "adoption_count_intermediate": 5
  }
]`;

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preseed Campuses</DialogTitle>
          <DialogDescription>
            Paste JSON or CSV, validate fields, and bulk-import campuses with default draft status.
          </DialogDescription>
        </DialogHeader>

        {summary ? (
          <div className="space-y-4">
            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-900">Import complete</p>
              <div className="grid grid-cols-4 gap-2 mt-3 text-xs">
                <SummaryStat label="Created" value={summary.created} />
                <SummaryStat label="Updated" value={summary.updated} />
                <SummaryStat label="Skipped" value={summary.skipped} />
                <SummaryStat label="Failed" value={summary.failed} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => onPickSavedView("needs_hipolabs")}>
                Open · Needs HIPOLABS
              </Button>
              <Button size="sm" variant="outline" onClick={() => onPickSavedView("tier_1")}>
                Open · Tier 1
              </Button>
              <Button size="sm" variant="ghost" onClick={reset}>Import more</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Label htmlFor="preseed-file" className="text-xs cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-300 rounded-md hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" /> Upload CSV/JSON
                </Label>
                <input id="preseed-file" type="file" accept=".csv,.json,.txt" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
                <Button size="sm" variant="ghost" onClick={() => setText(exampleJson)}>Load JSON example</Button>
              </div>
              {format && (
                <Badge variant="outline" className="text-[10px]">
                  {format.toUpperCase()} · {rawRows.length} row{rawRows.length === 1 ? "" : "s"}
                </Badge>
              )}
            </div>

            <Textarea
              rows={10}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder='Paste JSON array or CSV with header row.&#10;&#10;Required fields: institution_name, city, state, country, adoption_tracks, adoption_sources, adoption_count_total&#10;&#10;CSV: use ; or | to separate multi-value fields like adoption_tracks.'
              className="font-mono text-xs"
            />

            {parseError && (
              <div className="rounded-md border border-rose-200 bg-rose-50 p-2 text-xs text-rose-800">
                {parseError}
              </div>
            )}

            {parsed.length > 0 && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <SummaryStat label="Total rows" value={stats.total} />
                  <SummaryStat label="Valid" value={stats.valid} tone={stats.valid === stats.total ? "good" : "warn"} />
                  <SummaryStat label="Likely duplicates" value={stats.dupes} tone={stats.dupes > 0 ? "warn" : "neutral"} />
                  <SummaryStat label="Missing country" value={stats.missingCountry} tone={stats.missingCountry > 0 ? "bad" : "neutral"} />
                  <SummaryStat label="Missing track" value={stats.missingTrack} tone={stats.missingTrack > 0 ? "bad" : "neutral"} />
                  <SummaryStat label="International" value={stats.intl} />
                  <SummaryStat label="Intro" value={stats.intro} />
                  <SummaryStat label="Intermediate" value={stats.inter} />
                  <SummaryStat label="Both tracks" value={stats.both} />
                </div>

                <div className="border border-slate-200 rounded-md overflow-hidden max-h-[280px] overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-600 sticky top-0">
                      <tr>
                        <th className="text-left px-2 py-1.5">Institution</th>
                        <th className="text-left px-2 py-1.5">Location</th>
                        <th className="text-left px-2 py-1.5">Tracks</th>
                        <th className="text-right px-2 py-1.5">Adoption</th>
                        <th className="text-left px-2 py-1.5">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.slice(0, 100).map((p, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          <td className="px-2 py-1.5 font-medium text-slate-900">{p.institution_name || <span className="text-rose-600">—</span>}</td>
                          <td className="px-2 py-1.5 text-slate-600">
                            {[p.city, p.state, p.country].filter(Boolean).join(", ") || "—"}
                          </td>
                          <td className="px-2 py-1.5 text-slate-700">{p.adoption_tracks.join(", ") || "—"}</td>
                          <td className="px-2 py-1.5 text-right tabular-nums">{p.adoption_count_total ?? "—"}</td>
                          <td className="px-2 py-1.5">
                            {p.errors.length > 0 ? (
                              <Badge variant="outline" className="text-[10px] bg-rose-50 text-rose-800 border-rose-200" title={p.errors.join("; ")}>
                                {p.errors.length} error{p.errors.length === 1 ? "" : "s"}
                              </Badge>
                            ) : p.duplicateOf ? (
                              <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-800 border-amber-200">duplicate · will update</Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-800 border-emerald-200">new</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parsed.length > 100 && (
                    <p className="text-[10px] text-muted-foreground text-center py-2">Showing first 100 of {parsed.length}.</p>
                  )}
                </div>
              </>
            )}

            {progress && (
              <p className="text-xs text-muted-foreground tabular-nums">
                Importing {progress.done}/{progress.total}…
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {!summary && (
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={importing}>Cancel</Button>
              <Button onClick={runImport} disabled={importing || stats.valid === 0}>
                {importing ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                Import {stats.valid > 0 ? `${stats.valid} row${stats.valid === 1 ? "" : "s"}` : ""}
              </Button>
            </>
          )}
          {summary && <Button onClick={() => onOpenChange(false)}>Close</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SummaryStat({ label, value, tone = "neutral" }: { label: string; value: number; tone?: "good" | "warn" | "bad" | "neutral" }) {
  const toneCls =
    tone === "good" ? "border-emerald-200 bg-emerald-50 text-emerald-900" :
    tone === "warn" ? "border-amber-200 bg-amber-50 text-amber-900" :
    tone === "bad" ? "border-rose-200 bg-rose-50 text-rose-900" :
    "border-slate-200 bg-white text-slate-900";
  return (
    <div className={`rounded-md border p-2 ${toneCls}`}>
      <div className="text-[10px] uppercase tracking-wide opacity-70">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}
