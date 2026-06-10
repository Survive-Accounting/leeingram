import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Mail, Send, Loader2, RefreshCw, Pencil, ExternalLink, Upload, Download, Lock, Plus, Check,
  Inbox, LayoutGrid, BarChart3, Coffee, Sparkles, Archive, ArchiveRestore, Users, DollarSign, ArrowUp, ArrowDown, ChevronDown, ChevronLeft, ChevronRight, Calendar as CalendarIcon,
  Copy, Eye, MousePointerClick, CheckCircle2, Circle, GraduationCap, Search, HelpCircle,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useIsLee } from "@/components/AccessRestrictedGuard";
import { toast } from "sonner";
import Papa from "papaparse";
import { AccessRestrictedGuard } from "@/components/AccessRestrictedGuard";

import ApproveCampusModal from "@/components/outreach/ApproveCampusModal";
import MetricsPanel from "@/components/outreach/MetricsPanel";
import OutreachActivityFeed from "@/components/outreach/OutreachActivityFeed";
import OutreachBanner from "@/components/outreach/OutreachBanner";
import ScheduleWeekGrid from "@/components/outreach/ScheduleWeekGrid";
import AssignToKingModal from "@/components/outreach/AssignToKingModal";
import AssignCampusPopover from "@/components/outreach/AssignCampusPopover";
import StudentLeadsPanel from "@/components/outreach/StudentLeadsPanel";
import CampusFilterBar, { DEFAULT_CAMPUS_FILTERS, type CampusFilters } from "@/components/outreach/CampusFilterBar";

import { useOutreachRole } from "@/hooks/useOutreachRole";
import { useVaAccount } from "@/hooks/useVaAccount";
import { useAuth } from "@/contexts/AuthContext";

// ============================================================
// TYPES
// ============================================================
type LeadStatus = "not_sent" | "sent" | "replied" | "bounced" | "complained";
type SchoolStatus = "needs_review" | "approved" | "needs_edit";
type ApprovalStatus = "not_reviewed" | "needs_review" | "approved" | "needs_fix";
type TextbookStatus = "same_textbook_confirmed" | "different_textbook" | "textbook_not_viewable" | "not_checked";

interface School {
  id: string;
  school_name: string;
  slug: string;
  course_codes: string[];
  mascot: string | null;
  school_colors: string[];
  color_primary: string | null;
  color_secondary: string | null;
  color_tertiary: string | null;
  landing_page_status: SchoolStatus;
  waitlist_count: number;
  approval_status: ApprovalStatus;
  course_codes_reviewed: boolean;
  course_code_notes: string | null;
  textbook_status: TextbookStatus;
  textbook_notes: string | null;
  course_family_status_json: Record<string, string>;
  course_family_codes_json: Record<string, string>;
  course_family_titles_json: Record<string, string>;
  colors_reviewed: boolean;
  use_school_colors: boolean | null;
  landing_page_reviewed: boolean;
  approved_by: string | null;
  approved_at: string | null;
  review_notes: string | null;
  ready_for_outreach: boolean;
  is_sec: boolean;
  archived_at: string | null;
  tam_total_base: number | null;
  tam_intro1_base: number | null;
  tam_intro2_base: number | null;
  tam_intermediate1_base: number | null;
  tam_intermediate2_base: number | null;
  tam_confidence_label: string | null;
  annual_tuition_in_state_cents: number | null;
  annual_tuition_out_state_cents: number | null;
  tuition_currency: string | null;
  tuition_source_url: string | null;
  tuition_notes: string | null;
  tuition_estimated_at: string | null;
  tuition_source: string | null;
  ipeds_unitid: number | null;
  total_enrollment: number | null;
  undergrad_enrollment: number | null;
  enrollment_source: string | null;
  enrollment_source_year: string | null;
  enrollment_updated_at: string | null;
  scorecard_school_name: string | null;
  state: string | null;
  region: string | null;
  assigned_to: string | null;
  assignment_batch: string | null;
  assignment_status: AssignmentStatus;
  assigned_at: string | null;
  due_date: string | null;
  assignment_notes: string | null;
}

export type AssignmentStatus = "not_assigned" | "assigned" | "in_progress" | "approved" | "blocked";
export type CampusStatusFilter = "all" | "pending" | "approved" | "ready_for_outreach" | "emails_sent";
export type AssignmentFilter = "all" | "assigned" | "unassigned" | "king";

export const ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string> = {
  not_assigned: "Not Assigned",
  assigned: "Assigned",
  in_progress: "In Progress",
  approved: "Approved",
  blocked: "Blocked",
};
export const ASSIGNMENT_STATUS_BADGE: Record<AssignmentStatus, string> = {
  not_assigned: "bg-muted text-muted-foreground border-border",
  assigned: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
  in_progress: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
  approved: "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
  blocked: "bg-red-100 text-red-900 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900",
};


interface Lead {
  id: string;
  school_id: string | null;
  email: string;
  first_name: string | null;
  last_name: string | null;
  affiliation: string | null;
  department: string | null;
  course_notes: string | null;
  source: string | null;
  status: LeadStatus;
  notes: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  first_opened_at: string | null;
  first_clicked_at: string | null;
  bounced_at: string | null;
  complained_at: string | null;
  replied_at: string | null;
  opens_count: number;
  clicks_count: number;
  follow_up_1_sent_at: string | null;
  follow_up_2_sent_at: string | null;
}

type TemplateKind = "initial" | "follow_up_1" | "follow_up_2" | "follow_up_3";
type TemplateVariant = "default" | "phd" | "intro1_only" | "intro2_only" | "intermediate1_only" | "intermediate2_only";
interface Template {
  id: string;
  name: string;
  subject: string;
  body: string;
  is_locked: boolean;
  is_active: boolean;
  kind: TemplateKind;
  variant: TemplateVariant;
}

const TEMPLATE_KIND_META: Record<TemplateKind, { label: string; helper: string }> = {
  initial: { label: "Initial Email", helper: "First touch — sent manually from this tab." },
  follow_up_1: { label: "Follow-up 1", helper: "Sent automatically 7 days after the initial." },
  follow_up_2: { label: "Follow-up 2", helper: "Sent automatically 14 days after the initial." },
  follow_up_3: { label: "Follow-up 3 (final)", helper: "Sent automatically 21 days after the initial. No more sends after this." },
};
const TEMPLATE_KIND_ORDER: TemplateKind[] = ["initial"];

const TEMPLATE_VARIANT_ORDER: TemplateVariant[] = [
  "default", "phd", "intro1_only", "intro2_only", "intermediate1_only", "intermediate2_only",
];
const TEMPLATE_VARIANT_LABEL: Record<TemplateVariant, string> = {
  default: "Default",
  phd: "If PhD",
  intro1_only: "If only Intro 1 textbook match",
  intro2_only: "If only Intro 2 textbook match",
  intermediate1_only: "If only Intermediate textbook match",
  intermediate2_only: "If only Intermediate 2 textbook match",
};

/** Pick the best variant for a lead given campus textbook match status. */
function pickVariantForLead(
  lead: { is_phd?: boolean | null } | null | undefined,
  school: { course_family_status_json?: Record<string, string> } | null | undefined,
  availableVariants: Set<TemplateVariant>,
): TemplateVariant {
  if (lead?.is_phd && availableVariants.has("phd")) return "phd";
  const fam = school?.course_family_status_json ?? {};
  const matches = Object.entries(fam).filter(([, v]) => v === "matches").map(([k]) => k);
  if (matches.length === 1) {
    const map: Record<string, TemplateVariant> = {
      "intro-accounting-1": "intro1_only",
      "intro-accounting-2": "intro2_only",
      "intermediate-accounting-1": "intermediate1_only",
      "intermediate-accounting-2": "intermediate2_only",
    };
    const v = map[matches[0]];
    if (v && availableVariants.has(v)) return v;
  }
  return "default";
}

/** Replace merge tags. Supports {first name}, {surviveaccounting.com}, plus legacy [First Name], [SurviveAccounting.com], [Booking Link]. */
function applyMergeTags(input: string, vars: { firstName: string; surviveLink: string }): string {
  return input
    .replace(/\{\s*first\s*name\s*\}/gi, vars.firstName)
    .replace(/\{\s*surviveaccounting\.com\s*\}/gi, vars.surviveLink)
    .replace(/\[First Name\]/g, vars.firstName)
    .replace(/\[SurviveAccounting\.com\]/g, vars.surviveLink)
    .replace(/\[Booking Link\]/g, "https://surviveaccounting.com/book");
}


const STATUS_LABEL: Record<LeadStatus, string> = {
  not_sent: "Not Sent",
  sent: "Sent",
  replied: "Replied",
  bounced: "Bounced",
  complained: "Spam Complaint",
};

const STATUS_COLOR: Record<LeadStatus, string> = {
  not_sent: "bg-muted text-muted-foreground",
  sent: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  replied: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
  bounced: "bg-amber-500/15 text-amber-700 border-amber-500/30",
  complained: "bg-rose-500/15 text-rose-700 border-rose-500/30",
};

const SCHOOL_STATUS_COLOR: Record<SchoolStatus, string> = {
  needs_review: "bg-amber-500/15 text-amber-700 border-amber-500/30",
  approved: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
  needs_edit: "bg-rose-500/15 text-rose-700 border-rose-500/30",
};

const DAILY_CAP = 50;

// ============================================================
// QUERIES
// ============================================================
function useLeads() {
  return useQuery({
    queryKey: ["outreach-leads"],
    queryFn: async (): Promise<Lead[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_leads").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

const SA_COURSE_ORDER = ["intro-accounting-1", "intro-accounting-2", "intermediate-accounting-1", "intermediate-accounting-2"];
export function extractCourseCodes(raw: any): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((x: any) => (typeof x === "string" ? x : x?.local_course_code ?? x?.code ?? x?.course_code ?? "")).filter(Boolean);
  }
  if (typeof raw === "object") {
    const codes: string[] = [];
    const seen = new Set<string>();
    for (const k of SA_COURSE_ORDER) {
      const v = raw[k]?.local_course_code;
      if (v) { codes.push(v); seen.add(k); }
    }
    for (const [k, v] of Object.entries(raw)) {
      if (seen.has(k)) continue;
      const code = (v as any)?.local_course_code;
      if (code) codes.push(code);
    }
    return codes;
  }
  return [];
}
function useSchools() {
  return useQuery({
    queryKey: ["outreach-schools"],
    queryFn: async (): Promise<School[]> => {
      const { data, error } = await (supabase as any)
        .from("campuses")
        .select("id,name,slug,course_codes_json,course_family_codes_json,course_family_titles_json,mascot,color_primary,color_secondary,color_tertiary,landing_page_status,approval_status,course_codes_reviewed,course_code_notes,textbook_status,textbook_notes,course_family_status_json,colors_reviewed,use_school_colors,landing_page_reviewed,approved_by,approved_at,review_notes,ready_for_outreach,is_sec,archived_at,annual_tuition_in_state_cents,annual_tuition_out_state_cents,tuition_currency,tuition_source_url,tuition_notes,tuition_estimated_at,tuition_source,ipeds_unitid,total_enrollment,undergrad_enrollment,enrollment_source,enrollment_source_year,enrollment_updated_at,scorecard_school_name,state,region,assigned_to,assignment_batch,assignment_status,assigned_at,due_date,assignment_notes")
        .order("name");
      if (error) throw error;
      const allowed: SchoolStatus[] = ["needs_review", "approved", "needs_edit"];
      const allowedApproval: ApprovalStatus[] = ["not_reviewed","needs_review","approved","needs_fix"];
      const allowedTextbook: TextbookStatus[] = ["same_textbook_confirmed","different_textbook","textbook_not_viewable","not_checked"];

      const ids = (data ?? []).map((c: any) => c.id);
      const tamById = new Map<string, any>();
      if (ids.length) {
        const { data: tams } = await (supabase as any)
          .from("campus_tam_estimates")
          .select("campus_id,tam_total_base,tam_intro1_base,tam_intro2_base,tam_intermediate1_base,tam_intermediate2_base,confidence_label")
          .in("campus_id", ids);
        (tams ?? []).forEach((t: any) => tamById.set(t.campus_id, t));
      }

      return (data ?? []).map((c: any): School => {
        const codes = extractCourseCodes(c.course_codes_json);
        const colors = [c.color_primary, c.color_secondary, c.color_tertiary].filter(Boolean) as string[];
        const status = allowed.includes(c.landing_page_status) ? (c.landing_page_status as SchoolStatus) : "needs_review";
        const tam = tamById.get(c.id);
        return {
          id: c.id,
          school_name: c.name ?? "",
          slug: c.slug ?? "",
          course_codes: codes,
          mascot: c.mascot ?? null,
          school_colors: colors,
          color_primary: c.color_primary ?? null,
          color_secondary: c.color_secondary ?? null,
          color_tertiary: c.color_tertiary ?? null,
          landing_page_status: status,
          waitlist_count: 0,
          approval_status: allowedApproval.includes(c.approval_status) ? c.approval_status : "not_reviewed",
          course_codes_reviewed: !!c.course_codes_reviewed,
          course_code_notes: c.course_code_notes ?? null,
          textbook_status: allowedTextbook.includes(c.textbook_status) ? c.textbook_status : "not_checked",
          textbook_notes: c.textbook_notes ?? null,
          course_family_status_json: (c.course_family_status_json && typeof c.course_family_status_json === "object") ? c.course_family_status_json : {},
          course_family_codes_json: (c.course_family_codes_json && typeof c.course_family_codes_json === "object") ? c.course_family_codes_json : {},
          course_family_titles_json: (c.course_family_titles_json && typeof c.course_family_titles_json === "object") ? c.course_family_titles_json : {},
          colors_reviewed: !!c.colors_reviewed,
          use_school_colors: c.use_school_colors ?? null,
          landing_page_reviewed: !!c.landing_page_reviewed,
          approved_by: c.approved_by ?? null,
          approved_at: c.approved_at ?? null,
          review_notes: c.review_notes ?? null,
          ready_for_outreach: !!c.ready_for_outreach,
          is_sec: !!c.is_sec,
          archived_at: c.archived_at ?? null,
          tam_total_base: tam?.tam_total_base ?? null,
          tam_intro1_base: tam?.tam_intro1_base ?? null,
          tam_intro2_base: tam?.tam_intro2_base ?? null,
          tam_intermediate1_base: tam?.tam_intermediate1_base ?? null,
          tam_intermediate2_base: tam?.tam_intermediate2_base ?? null,
          tam_confidence_label: tam?.confidence_label ?? null,
          annual_tuition_in_state_cents: c.annual_tuition_in_state_cents ?? null,
          annual_tuition_out_state_cents: c.annual_tuition_out_state_cents ?? null,
          tuition_currency: c.tuition_currency ?? null,
          tuition_source_url: c.tuition_source_url ?? null,
          tuition_notes: c.tuition_notes ?? null,
          tuition_estimated_at: c.tuition_estimated_at ?? null,
          tuition_source: c.tuition_source ?? null,
          ipeds_unitid: c.ipeds_unitid ?? null,
          total_enrollment: c.total_enrollment ?? null,
          undergrad_enrollment: c.undergrad_enrollment ?? null,
          enrollment_source: c.enrollment_source ?? null,
          enrollment_source_year: c.enrollment_source_year ?? null,
          enrollment_updated_at: c.enrollment_updated_at ?? null,
          scorecard_school_name: c.scorecard_school_name ?? null,
          state: c.state ?? null,
          region: c.region ?? null,
          assigned_to: c.assigned_to ?? null,
          assignment_batch: c.assignment_batch ?? null,
          assignment_status: (["not_assigned","assigned","in_progress","approved","blocked"] as AssignmentStatus[]).includes(c.assignment_status) ? c.assignment_status : "not_assigned",
          assigned_at: c.assigned_at ?? null,
          due_date: c.due_date ?? null,
          assignment_notes: c.assignment_notes ?? null,
        };
      });
    },
  });
}

function useTemplates() {
  return useQuery({
    queryKey: ["outreach-templates"],
    queryFn: async (): Promise<Template[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_email_templates").select("*").order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });
}
function useTodaySends(senderEmail: string | null) {
  return useQuery({
    enabled: !!senderEmail,
    queryKey: ["outreach-today-sends", senderEmail],
    queryFn: async (): Promise<number> => {
      const since = new Date(); since.setHours(0, 0, 0, 0);
      const { count, error } = await (supabase as any)
        .from("outreach_send_log")
        .select("*", { count: "exact", head: true })
        .eq("sender_email", senderEmail)
        .gte("sent_at", since.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
  });
}

// ============================================================
// MAIN
// ============================================================
export default function ProfessorOutreachPage() {
  const { isLee, canEditTemplates } = useOutreachRole();
  const [tab, setTab] = useState("home");
  const [autoOpenImport, setAutoOpenImport] = useState(false);
  const [focusCampus, setFocusCampus] = useState<{ name: string; nonce: number } | null>(null);

  const goImportProfessors = () => {
    setAutoOpenImport(true);
    setTab("schools");
  };

  const handleFocusCampus = (name: string) => {
    setFocusCampus((prev) => ({ name, nonce: (prev?.nonce ?? 0) + 1 }));
    setTab("schools");
  };

  return (
    <AccessRestrictedGuard>
      <div className="mx-auto max-w-7xl px-6 py-8">
        <OutreachBanner />
        <header className="mb-8 mt-2">
          <h1 className="text-2xl font-bold tracking-tight">Outreach Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLee
              ? "Manage leads, campuses, templates, and outreach campaigns."
              : "Review campuses, send outreach, and update lead status."}
          </p>
        </header>

        <Tabs value={tab} onValueChange={setTab} className="space-y-8">
          <TabsList className="grid w-full grid-cols-3 h-12 gap-2 bg-muted/40 p-1.5">
            <TabsTrigger value="home" className="text-sm font-medium">Home</TabsTrigger>
            <TabsTrigger value="schools" className="text-sm font-medium">Campuses</TabsTrigger>
            <TabsTrigger value="templates" className="text-sm font-medium">Email Queue</TabsTrigger>
          </TabsList>

          <TabsContent value="home" className="mt-8 space-y-8">
            <DashboardPanel
              setTab={setTab}
              onImportProfessors={goImportProfessors}
              onFocusCampus={handleFocusCampus}
            />
          </TabsContent>
          <TabsContent value="schools" className="mt-8 space-y-8">
            <SchoolsPanel
              autoOpenImport={autoOpenImport}
              onAutoOpenImportConsumed={() => setAutoOpenImport(false)}
              focusCampus={focusCampus}
              onFocusCampusConsumed={() => setFocusCampus(null)}
            />
          </TabsContent>
          <TabsContent value="templates" className="mt-8 space-y-8">
            <TemplatesPanel />
          </TabsContent>
        </Tabs>


      </div>
    </AccessRestrictedGuard>
  );
}

const DAILY_TARGET = 20;

// ============================================================
// DASHBOARD
// ============================================================
function DashboardPanel({ setTab, onImportProfessors, onFocusCampus }: { setTab: (v: string) => void; onImportProfessors: () => void; onFocusCampus: (name: string) => void }) {
  const { user } = useAuth();
  const senderEmail = user?.email?.toLowerCase() ?? null;
  const { data: leads = [] } = useLeads();
  const { data: schools = [] } = useSchools();
  const { data: todaySent = 0 } = useTodaySends(senderEmail);

  const schoolMap = useMemo(() => new Map(schools.map((s) => [s.id, s])), [schools]);

  const readyCount = useMemo(() => leads.filter((l) => {
    if (l.status !== "not_sent" || !l.email) return false;
    const s = l.school_id ? schoolMap.get(l.school_id) : null;
    if (!s) return false;
    return s.approval_status === "approved" || (l as any).skip_landing_page === true;
  }).length, [leads, schoolMap]);

  const [selectedDate, setSelectedDate] = useState<string>(() => manilaTodayISO());

  return (
    <div className="space-y-6">
      {/* Schedule date navigator */}
      <ScheduleDateNavigator
        selectedDate={selectedDate}
        onChange={setSelectedDate}
      />

      {/* Due Today checklist */}
      <DueTodayChecklist
        dateISO={selectedDate}
        leads={leads}
        schools={schools}
        readyCount={readyCount}
        todaySent={todaySent}
        setTab={setTab}
        onImportProfessors={onImportProfessors}
        onFocusCampus={onFocusCampus}
      />

      {/* Live activity feed */}
      <OutreachActivityFeed />

      {/* Overall Campaign Metrics */}
      <MetricsPanel />
    </div>
  );
}

// ----- Manila date helpers -----
function manilaTodayISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isoToLocalDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function localDateToISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDaysISO(iso: string, n: number): string {
  const d = isoToLocalDate(iso);
  d.setDate(d.getDate() + n);
  return localDateToISO(d);
}

function formatPretty(iso: string): { weekday: string; full: string; short: string; dayNum: string } {
  const d = isoToLocalDate(iso);
  return {
    weekday: d.toLocaleDateString("en-US", { weekday: "long" }),
    full: d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    short: d.toLocaleDateString("en-US", { weekday: "short" }),
    dayNum: String(d.getDate()),
  };
}

// ----- Hooks: King's campus assignments by date -----
function useKingId() {
  return useQuery({
    queryKey: ["king-va-id"],
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await (supabase as any)
        .from("va_accounts")
        .select("id")
        .eq("role", "lead_va")
        .order("full_name")
        .limit(1);
      if (error) throw error;
      return data?.[0]?.id ?? null;
    },
    staleTime: 5 * 60_000,
  });
}

function useKingCampusIdsForDate(dateISO: string) {
  const { data: kingId } = useKingId();
  return useQuery({
    enabled: !!kingId,
    queryKey: ["king-campuses-for-date", kingId, dateISO],
    queryFn: async (): Promise<string[]> => {
      if (!kingId) return [];
      const { data, error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .select("campus_id")
        .eq("va_account_id", kingId)
        .eq("assigned_for_date", dateISO);
      if (error) throw error;
      return Array.from(new Set(((data ?? []) as any[]).map((r) => r.campus_id).filter(Boolean)));
    },
    staleTime: 60_000,
  });
}

function useKingWeekCounts(startISO: string, endISO: string) {
  const { data: kingId } = useKingId();
  return useQuery({
    enabled: !!kingId,
    queryKey: ["king-week-counts", kingId, startISO, endISO],
    queryFn: async (): Promise<Record<string, number>> => {
      if (!kingId) return {};
      const { data, error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .select("assigned_for_date")
        .eq("va_account_id", kingId)
        .gte("assigned_for_date", startISO)
        .lte("assigned_for_date", endISO);
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const r of (data ?? []) as any[]) {
        const k = r.assigned_for_date as string;
        counts[k] = (counts[k] ?? 0) + 1;
      }
      return counts;
    },
    staleTime: 60_000,
  });
}

// ----- Date navigator card -----
// Monday of the ISO week containing the given date (Mon=0 ... Sun=6).
function mondayOfISO(iso: string): string {
  const d = isoToLocalDate(iso);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const offset = dow === 0 ? -6 : 1 - dow; // shift back to Monday
  return addDaysISO(iso, offset);
}

function ScheduleDateNavigator({
  selectedDate, onChange,
}: { selectedDate: string; onChange: (iso: string) => void }) {
  const todayISO = manilaTodayISO();
  const weekMonday = useMemo(() => mondayOfISO(selectedDate), [selectedDate]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysISO(weekMonday, i)),
    [weekMonday]
  );
  const { data: counts = {} } = useKingWeekCounts(weekDays[0], weekDays[6]);

  const todayWeekMonday = mondayOfISO(todayISO);
  const isCurrentWeek = weekMonday === todayWeekMonday;
  const mondayPretty = formatPretty(weekMonday);
  const sundayPretty = formatPretty(weekDays[6]);

  // Snap to nearest marketing day if selected lands on Mon or Sun.
  const dowOfSelected = isoToLocalDate(selectedDate).getDay(); // 0=Sun,1=Mon
  if (dowOfSelected === 1 || dowOfSelected === 0) {
    // defer; on render below, clicking Tue–Sat works. We auto-shift via effect.
  }

  const goPrevWeek = () => onChange(addDaysISO(weekMonday, -7 + 1)); // Tue of prev week
  const goNextWeek = () => onChange(addDaysISO(weekMonday, 7 + 1)); // Tue of next week
  const jumpToToday = () => {
    const tDow = isoToLocalDate(todayISO).getDay();
    if (tDow === 0) onChange(addDaysISO(todayISO, -1)); // Sun -> Sat
    else if (tDow === 1) onChange(addDaysISO(todayISO, 1)); // Mon -> Tue
    else onChange(todayISO);
  };

  return (
    <Card className="overflow-hidden border-border/60">
      <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-border/60 bg-muted/30">
        <button
          onClick={goPrevWeek}
          className="grid h-7 w-7 place-items-center rounded-full border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Previous week"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div className="flex-1">
          <div className="flex items-center gap-2">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {isCurrentWeek ? "This week" : weekMonday < todayWeekMonday ? "Past week" : "Upcoming week"}
            </div>
            {!isCurrentWeek && (
              <button
                onClick={jumpToToday}
                className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Jump to today
              </button>
            )}
          </div>
          <div className="mt-0.5 text-sm font-semibold tracking-tight text-foreground">
            Week of Mon {mondayPretty.full.split(", ").slice(1).join(", ").replace(/, \d{4}$/, "")} – Sun {sundayPretty.full.split(", ").slice(1).join(", ").replace(/, \d{4}$/, "")}
          </div>
        </div>

        <button
          onClick={goNextWeek}
          className="grid h-7 w-7 place-items-center rounded-full border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground"
          aria-label="Next week"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 px-2 py-2">
        {weekDays.map((iso, idx) => {
          const p = formatPretty(iso);
          const count = counts[iso] ?? 0;
          const isSel = iso === selectedDate;
          const isTodayCell = iso === todayISO;
          const isMonday = idx === 0;
          const isSunday = idx === 6;
          const isMarketing = !isMonday && !isSunday;

          // Disabled day cells (Mon = Discord meet, Sun = off)
          if (isMonday || isSunday) {
            return (
              <div
                key={iso}
                aria-disabled
                className={cn(
                  "relative flex flex-col items-center rounded-md border px-2 py-1.5 cursor-not-allowed select-none",
                  isMonday
                    ? "border-indigo-200/60 bg-indigo-50/40 dark:bg-indigo-950/20"
                    : "border-dashed border-border/60 bg-muted/40 opacity-60"
                )}
              >
                <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {p.short}
                </span>
                <span className="mt-0.5 text-sm font-semibold tabular-nums text-muted-foreground">
                  {p.dayNum}
                </span>
                {isMonday ? (
                  <span className="mt-1 inline-block -rotate-12 whitespace-nowrap text-[9px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    Meet on Discord
                  </span>
                ) : (
                  <span className="mt-1 inline-flex h-3.5 items-center justify-center px-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                    Off
                  </span>
                )}
                {isTodayCell && (
                  <span className="absolute top-1 right-1 h-1 w-1 rounded-full bg-[#CE1126]" />
                )}
              </div>
            );
          }

          // Marketing day (Tue–Sat) — selectable
          return (
            <button
              key={iso}
              onClick={() => onChange(iso)}
              className={cn(
                "group relative flex flex-col items-center rounded-md border px-2 py-1.5 transition",
                isSel
                  ? "border-[#14213D]/70 bg-[#14213D]/5 text-foreground"
                  : isMarketing
                    ? "border-[#CE1126]/20 bg-[#CE1126]/5 hover:border-[#CE1126]/40 hover:bg-[#CE1126]/10"
                    : "border-transparent hover:border-border hover:bg-muted/60"
              )}
            >
              <span className={cn(
                "text-[9px] font-semibold uppercase tracking-wider",
                isSel ? "text-[#14213D]" : "text-[#CE1126]/80"
              )}>
                {p.short}
              </span>
              <span className={cn(
                "mt-0.5 text-sm font-semibold tabular-nums",
                isSel ? "text-[#14213D]" : "text-foreground"
              )}>
                {p.dayNum}
              </span>
              <span className={cn(
                "mt-1 inline-flex h-3.5 min-w-[18px] items-center justify-center rounded-full px-1.5 text-[9px] font-semibold tabular-nums",
                count === 0
                  ? "bg-muted text-muted-foreground/60"
                  : isSel
                    ? "bg-[#14213D] text-white"
                    : "bg-[#CE1126]/15 text-[#CE1126]"
              )}>
                {count}
              </span>
              {isTodayCell && !isSel && (
                <span className="mt-0.5 h-1 w-1 rounded-full bg-[#CE1126]" />
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}


function DueTodayChecklist({
  dateISO, leads, schools, readyCount, todaySent, setTab, onImportProfessors, onFocusCampus,
}: {
  dateISO: string;
  leads: Lead[]; schools: School[]; readyCount: number; todaySent: number;
  setTab: (v: string) => void; onImportProfessors: () => void;
  onFocusCampus: (name: string) => void;
}) {
  const { data: dayIds = [], isLoading } = useKingCampusIdsForDate(dateISO);

  const schoolMap = useMemo(() => new Map(schools.map((s) => [s.id, s])), [schools]);
  const todaysCampuses = useMemo(
    () => dayIds.map((id) => schoolMap.get(id)).filter(Boolean) as School[],
    [dayIds, schoolMap]
  );

  // Match by school_id (existing) or by school_name fuzzy fallback isn't necessary
  // since leads.school_id is the canonical link.
  const leadsByCampus = useMemo(() => {
    const m = new Map<string, Lead[]>();
    for (const l of leads) {
      if (!l.school_id) continue;
      if (!m.has(l.school_id)) m.set(l.school_id, []);
      m.get(l.school_id)!.push(l);
    }
    return m;
  }, [leads]);

  const approvedCount = todaysCampuses.filter((c) => c.approval_status === "approved").length;
  const campusesWithProfs = todaysCampuses.filter((c) => (leadsByCampus.get(c.id)?.length ?? 0) > 0).length;

  // Batch stats (skip nulls)
  const tuitionValues = todaysCampuses
    .map((c) => c.annual_tuition_out_state_cents ?? c.annual_tuition_in_state_cents)
    .filter((v): v is number => v != null);
  const avgTuition = tuitionValues.length
    ? Math.round(tuitionValues.reduce((a, b) => a + b, 0) / tuitionValues.length / 100)
    : null;
  const studentsTotal = todaysCampuses.reduce(
    (sum, c) => sum + (c.tam_total_base ?? 0),
    0
  );

  const n = todaysCampuses.length;
  const stepTitle = n === 0
    ? "No campuses due today"
    : `Approve ${n} campus${n === 1 ? "" : "es"} for outreach today`;

  return (
    <Card className="p-6 space-y-6">
      {/* STEP 1 */}
      <div>
        <div className="flex items-start gap-3">
          <StepBadge n={1} />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold leading-tight">{stepTitle}</h3>
            {n > 0 && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {approvedCount} of {n} approved
              </p>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="ml-11 mt-3 text-xs text-muted-foreground">Loading…</div>
        ) : n === 0 ? (
          <div className="ml-11 mt-3 text-xs text-muted-foreground">
            Assign campuses to King with a due date from the Campuses tab.
          </div>
        ) : (
          <>
            <ul className="ml-11 mt-3 space-y-0.5">
              {todaysCampuses.map((c) => {
                const approved = c.approval_status === "approved";
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => onFocusCampus(c.school_name)}
                      className="group flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-sm text-left transition hover:bg-muted"
                      title="Open in Campuses tab"
                    >
                      {approved ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                      )}
                      <span className={cn(
                        "truncate text-[#14213D] underline decoration-[#14213D]/20 underline-offset-2 group-hover:decoration-[#14213D]",
                        approved && "text-muted-foreground line-through decoration-muted-foreground/40"
                      )}>
                        {c.school_name}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 opacity-0 transition group-hover:opacity-100 ml-auto shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="ml-11 mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              {avgTuition != null && (
                <span>~${avgTuition.toLocaleString()} avg tuition/yr</span>
              )}
              {studentsTotal > 0 && (
                <span>~{studentsTotal.toLocaleString()} target students/yr</span>
              )}
            </div>
          </>
        )}
      </div>

      <div className="h-px bg-border" />

      {/* STEP 2 */}
      <div>
        <div className="flex items-start gap-3">
          <StepBadge n={2} />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold leading-tight">
              Import accounting professors for each campus
            </h3>
            {n > 0 && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {campusesWithProfs} of {n} campuses have professors imported
              </p>
            )}
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onImportProfessors}
            className="shrink-0"
          >
            <Upload className="h-3.5 w-3.5" /> Import
          </Button>
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* STEP 3 */}
      <div>
        <div className="flex items-start gap-3">
          <StepBadge n={3} />
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold leading-tight">
              Schedule + send out cold emails
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {readyCount} ready · {todaySent} sent today
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setTab("templates")}
            className="shrink-0 border-[#14213D]/30 text-[#14213D] hover:bg-[#14213D]/5"
          >
            <Send className="h-3.5 w-3.5" /> Open Email Queue <ChevronRight className="h-3.5 w-3.5" />
          </Button>

        </div>
      </div>
    </Card>
  );
}

function StepBadge({ n }: { n: number }) {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
      {n}
    </div>
  );
}

// ============================================================
// READY TO SEND
// ============================================================
function ReadyToSendPanel() {
  const { user } = useAuth();
  const senderEmail = user?.email?.toLowerCase() ?? null;
  const { data: leads = [], isLoading } = useLeads();
  const { data: schools = [] } = useSchools();
  const { data: templates = [] } = useTemplates();
  const { data: todaySent = 0 } = useTodaySends(senderEmail);
  const [sending, setSending] = useState<Lead | null>(null);
  const [previewing, setPreviewing] = useState<Lead | null>(null);
  const [noting, setNoting] = useState<Lead | null>(null);

  const schoolMap = useMemo(() => new Map(schools.map((s) => [s.id, s])), [schools]);
  const hasActiveTemplate = templates.some((t) => t.is_active && t.kind === "initial");

  const ready = useMemo(() => {
    if (!hasActiveTemplate) return [];
    return leads.filter((l) => {
      if (l.status !== "not_sent") return false;
      if (!l.email) return false;
      const s = l.school_id ? schoolMap.get(l.school_id) : null;
      if (!s) return false;
      const lpOk = s.approval_status === "approved" || (l as any).skip_landing_page === true;
      return lpOk;
    });
  }, [leads, schoolMap, hasActiveTemplate]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold">Ready to Send</h2>
          <p className="text-xs text-muted-foreground">
            Professors with an approved (or intentionally skipped) landing page and an active template.
          </p>
        </div>
        <div className="ml-auto text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{ready.length}</span> ready · sent today {todaySent}/{DAILY_TARGET}
        </div>
      </div>

      {!hasActiveTemplate && (
        <Card className="border-amber-500/40 bg-amber-500/5 p-3 text-sm text-amber-700">
          No active email template. Activate one in the Templates tab before sending.
        </Card>
      )}

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : ready.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Nothing ready right now. Approve a landing page or skip it on a lead to queue more.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="text-left">
                  <th className="px-3 py-2.5">Professor</th>
                  <th className="px-3 py-2.5">Email</th>
                  <th className="px-3 py-2.5">Campus</th>
                  <th className="px-3 py-2.5">Title / Affiliation</th>
                  <th className="px-3 py-2.5">Landing Page</th>
                  <th className="px-3 py-2.5">Last Note</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ready.map((l) => {
                  const s = l.school_id ? schoolMap.get(l.school_id) : null;
                  const skipped = (l as any).skip_landing_page === true;
                  return (
                    <tr key={l.id} className="hover:bg-muted/30">
                      <td className="px-3 py-2.5 font-medium">
                        {[l.first_name, l.last_name].filter(Boolean).join(" ") || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs">{l.email}</td>
                      <td className="px-3 py-2.5">{s?.school_name ?? "—"}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{l.affiliation ?? "—"}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline" className={`text-[10px] ${skipped ? "border-border text-muted-foreground" : SCHOOL_STATUS_COLOR.approved}`}>
                          {skipped ? "Skipped" : "Approved"}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 max-w-[200px] truncate text-xs text-muted-foreground">
                        {l.notes || "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => setSending(l)}
                            disabled={todaySent >= DAILY_CAP}
                            title={todaySent >= DAILY_CAP ? "Daily limit reached." : "Send email"}
                          >
                            <Send className="h-3.5 w-3.5" /> Send Email
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setPreviewing(l)} title="Preview email">
                            <Mail className="h-3.5 w-3.5" />
                          </Button>
                          {s && (
                            <a href={`/outreach/school/${s.slug}`} target="_blank" rel="noreferrer">
                              <Button size="sm" variant="ghost" title="View landing page">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Button>
                            </a>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => setNoting(l)} title="Add note">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <SendEmailDialog lead={sending} onClose={() => setSending(null)} />
      <SendEmailDialog lead={previewing} onClose={() => setPreviewing(null)} previewOnly />
      <NoteDialog lead={noting} onClose={() => setNoting(null)} />
    </div>
  );
}

// ============================================================
// LEADS TAB (category dropdown wrapping panels)
// ============================================================
function LeadsTabContent() {
  const [category, setCategory] = useState<"professors" | "students">("professors");
  const { data: leads = [] } = useLeads();
  const total = category === "professors" ? leads.length : 0;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Label className="text-sm font-medium text-muted-foreground">Lead type</Label>
        <Select value={category} onValueChange={(v) => setCategory(v as "professors" | "students")}>
          <SelectTrigger className="w-[260px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="professors">Professors</SelectItem>
            <SelectItem value="students">Students</SelectItem>
            <SelectItem value="bap_advisors" disabled className="italic text-muted-foreground">
              BAP Advisors (coming soon)
            </SelectItem>
            <SelectItem value="accounting_departments" disabled className="italic text-muted-foreground">
              Accounting Departments (coming soon)
            </SelectItem>
            <SelectItem value="cpa_alumni" disabled className="italic text-muted-foreground">
              CPA Alumni (coming soon)
            </SelectItem>
          </SelectContent>
        </Select>
        <span className="text-sm font-medium text-muted-foreground">{total.toLocaleString()} total</span>
      </div>
      {category === "professors" ? <AllLeadsPanel /> : <StudentLeadsPanel />}
    </div>
  );
}

// ============================================================
// ALL LEADS (full database with filters)
// ============================================================
function AllLeadsPanel() {
  const { user } = useAuth();
  const senderEmail = user?.email?.toLowerCase() ?? null;
  const { data: leads = [], isLoading, refetch, isRefetching } = useLeads();
  const { data: schools = [] } = useSchools();
  const { data: assignedCampuses = [] } = useAssignedCampuses();
  const { data: todaySent = 0 } = useTodaySends(senderEmail);
  const [schoolFilter, setSchoolFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState<Lead | null>(null);
  const [noting, setNoting] = useState<Lead | null>(null);

  const schoolMap = useMemo(() => new Map(schools.map((s) => [s.id, s])), [schools]);

  const visibleSchools = useMemo(() => {
    const assignedNames = new Set(assignedCampuses.map((c) => c.name.toLowerCase().trim()));
    const importedSchoolIds = new Set(leads.map((l) => l.school_id).filter(Boolean) as string[]);
    return schools.filter(
      (s) => importedSchoolIds.has(s.id) || assignedNames.has(s.school_name.toLowerCase().trim())
    );
  }, [schools, leads, assignedCampuses]);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (schoolFilter !== "all" && l.school_id !== schoolFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        const hay = [l.email, l.first_name, l.last_name, l.affiliation, l.department, schoolMap.get(l.school_id ?? "")?.school_name]
          .filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, schoolFilter, search, schoolMap]);

  return (
    <div className="space-y-3">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <Input placeholder="Search…" className="h-9 max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={schoolFilter} onValueChange={setSchoolFilter}>
            <SelectTrigger className="h-9 w-52"><SelectValue placeholder="By campus" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All campuses</SelectItem>
              {visibleSchools.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.school_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isRefetching} className="ml-auto">
            {isRefetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Refresh
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">No leads match.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr className="text-left">
                  <Th>Campus</Th>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Title</Th>
                  <Th>Status</Th>
                  <Th>LP</Th>
                  <Th>Sent</Th>
                  <Th className="text-right">Opens</Th>
                  <Th className="text-right">Clicks</Th>
                  <Th className="text-right">Repl</Th>
                  <Th>Notes</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((l) => {
                  const s = l.school_id ? schoolMap.get(l.school_id) : null;
                  return (
                    <tr key={l.id} className="hover:bg-muted/30">
                      <td className="px-2.5 py-1.5">
                        <div className="font-medium">{s?.school_name ?? "—"}</div>
                      </td>
                      <td className="px-2.5 py-1.5">{[l.first_name, l.last_name].filter(Boolean).join(" ") || "—"}</td>
                      <td className="px-2.5 py-1.5 font-mono text-[11px]">{l.email}</td>
                      <td className="px-2.5 py-1.5">{l.affiliation ?? "—"}</td>
                      <td className="px-2.5 py-1.5">
                        <Badge variant="outline" className={`text-[10px] ${STATUS_COLOR[l.status]}`}>
                          {STATUS_LABEL[l.status]}
                        </Badge>
                      </td>
                      <td className="px-2.5 py-1.5">
                        {s ? (
                          <Badge variant="outline" className={`text-[10px] ${SCHOOL_STATUS_COLOR[s.landing_page_status]}`}>
                            {s.landing_page_status === "needs_review" ? "Review" :
                             s.landing_page_status === "approved" ? "Appr." : "Edit"}
                          </Badge>
                        ) : "—"}
                      </td>
                      <td className="px-2.5 py-1.5">{fmt(l.sent_at)}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">{l.opens_count}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">{l.clicks_count}</td>
                      <td className="px-2.5 py-1.5 text-right">{l.replied_at ? <Check className="ml-auto h-3 w-3 text-emerald-600" /> : "—"}</td>
                      <td className="px-2.5 py-1.5 max-w-[140px] truncate text-muted-foreground">{l.notes || "—"}</td>
                      <td className="px-2.5 py-1.5">
                        <div className="flex justify-end gap-1">
                          {s && (
                            <a href={`/outreach/school/${s.slug}`} target="_blank" rel="noreferrer">
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="View landing page">
                                <ExternalLink className="h-3 w-3" />
                              </Button>
                            </a>
                          )}
                          <Button size="sm" variant="outline" className="h-7 w-7 p-0"
                            disabled={todaySent >= DAILY_CAP}
                            title={todaySent >= DAILY_CAP ? "Daily limit reached." : "Send email"}
                            onClick={() => setSending(l)}>
                            <Send className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Add note"
                            onClick={() => setNoting(l)}>
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <MarkRepliedButton lead={l} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <SendEmailDialog lead={sending} onClose={() => setSending(null)} />
      <NoteDialog lead={noting} onClose={() => setNoting(null)} />
    </div>
  );
}

function MarkRepliedButton({ lead }: { lead: Lead }) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any)
        .from("outreach_leads")
        .update({ status: "replied", replied_at: new Date().toISOString() })
        .eq("id", lead.id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach-leads"] }); toast.success("Marked replied"); },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });
  return (
    <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Mark replied" onClick={() => m.mutate()}>
      <Mail className="h-3 w-3" />
    </Button>
  );
}

function StatCard({ label, value, highlight }: { label: string; value: any; highlight?: boolean }) {
  return (
    <Card className={`px-4 py-3 ${highlight ? "border-rose-500/40 bg-rose-500/5" : ""}`}>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
    </Card>
  );
}

function QuickAction({
  icon: Icon, step, title, subtitle, metric, onClick,
}: {
  icon: any; step: string; title: string; subtitle: string; metric: string; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 text-left transition-all hover:border-primary/40 hover:shadow-md hover:shadow-primary/10 active:scale-[0.99]"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary/15">
          <Icon className="h-4 w-4" />
        </div>
        <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {step}
        </div>
      </div>
      <div>
        <div className="text-base font-semibold leading-tight">{title}</div>
        <div className="mt-1 text-xs text-muted-foreground">{subtitle}</div>
      </div>
      <div className="mt-auto pt-1 text-xs font-medium text-foreground/80">{metric}</div>
    </button>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wide ${className ?? ""}`}>{children}</th>;
}

function fmt(d: string | null) {
  if (!d) return "—";
  const x = new Date(d);
  return `${x.getMonth() + 1}/${x.getDate()}`;
}

// ============================================================
// SEND EMAIL DIALOG
// ============================================================
function SendEmailDialog({ lead, onClose, previewOnly }: { lead: Lead | null; onClose: () => void; previewOnly?: boolean }) {
  const qc = useQueryClient();
  const { data: templates = [] } = useTemplates();
  const { data: schools = [] } = useSchools();
  const school = lead?.school_id ? schools.find((s) => s.id === lead.school_id) : null;
  const [includeLanding, setIncludeLanding] = useState(true);
  const canIncludeLanding = school?.landing_page_status === "approved";

  // Pick best active variant for this lead/school
  const initialActives = templates.filter((t) => t.kind === "initial" && t.is_active);
  const availableVariants = new Set<TemplateVariant>(initialActives.map((t) => t.variant));
  const chosenVariant = pickVariantForLead(lead as any, school as any, availableVariants);
  const active = initialActives.find((t) => t.variant === chosenVariant)
    ?? initialActives.find((t) => t.variant === "default")
    ?? initialActives[0];

  const firstName = (lead?.first_name ?? "").trim() || "there";
  const canIncludeSurviveLink = !!(school && school.landing_page_status === "approved");
  const surviveLinkUrl = canIncludeSurviveLink && school
    ? `${window.location.origin}/outreach/school/${school.slug}`
    : "https://surviveaccounting.com";
  const merged = useMemo(() => {
    if (!active) return { subject: "", body: "" };
    let body = applyMergeTags(active.body, { firstName, surviveLink: `SurviveAccounting.com → ${surviveLinkUrl}` });
    if (includeLanding && canIncludeLanding && school) {
      body += `\n\nA quick landing page made for your students:\n${window.location.origin}/outreach/school/${school.slug}`;
    }
    return { subject: applyMergeTags(active.subject, { firstName, surviveLink: "SurviveAccounting.com" }), body };
  }, [active, firstName, includeLanding, canIncludeLanding, school, surviveLinkUrl]);


  const send = useMutation({
    mutationFn: async () => {
      if (!lead) return;
      const { data, error } = await supabase.functions.invoke("outreach-send-email", {
        body: { lead_id: lead.id, include_landing_page: includeLanding && canIncludeLanding },
      });
      if (error) throw new Error((data as any)?.message ?? error.message);
      if ((data as any)?.error) throw new Error((data as any).message ?? (data as any).error);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach-leads"] });
      qc.invalidateQueries({ queryKey: ["outreach-today-sends"] });
      toast.success("Email sent");
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  return (
    <Dialog open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{previewOnly ? "Preview outreach email" : "Send outreach email"}</DialogTitle>
          <DialogDescription>
            To <span className="font-mono">{lead?.email}</span> {school && <>· {school.school_name}</>}
          </DialogDescription>
        </DialogHeader>

        {!active ? (
          <div className="rounded border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            No active template. Ask Lee to activate one.
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Subject</Label>
              <Input value={merged.subject} readOnly className="mt-1" />
            </div>
            <div>
              <Label className="text-xs flex items-center gap-1">
                Body {active.is_locked && <Lock className="h-3 w-3 text-muted-foreground" />}
              </Label>
              <Textarea value={merged.body} readOnly={active.is_locked} rows={12} className="mt-1 font-mono text-xs" />
              <p className="mt-1 text-[11px] text-muted-foreground">
                <span className="font-mono">SurviveAccounting.com</span> links to{" "}
                <a href={surviveLinkUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                  {surviveLinkUrl}
                </a>{" "}
                {canIncludeSurviveLink ? "(campus landing page)" : "(no approved campus page — falls back to marketing site)"}
              </p>
            </div>
            {canIncludeLanding && (
              <div className="flex items-center gap-2">
                <Switch checked={includeLanding} onCheckedChange={setIncludeLanding} id="incl-lp" />
                <Label htmlFor="incl-lp" className="text-xs">Include approved landing page link</Label>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{previewOnly ? "Close" : "Cancel"}</Button>
          {!previewOnly && (
            <Button onClick={() => send.mutate()} disabled={!active || send.isPending}>
              {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// NOTE DIALOG
// ============================================================
function NoteDialog({ lead, onClose }: { lead: Lead | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [note, setNote] = useState(lead?.notes ?? "");
  // sync on open
  useMemo(() => { if (lead) setNote(lead.notes ?? ""); }, [lead?.id]);
  const save = useMutation({
    mutationFn: async () => {
      if (!lead) return;
      const { error } = await (supabase as any).from("outreach_leads").update({ notes: note }).eq("id", lead.id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach-leads"] }); toast.success("Saved"); onClose(); },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });
  return (
    <Dialog open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Note</DialogTitle></DialogHeader>
        <Textarea rows={5} value={note} onChange={(e) => setNote(e.target.value)} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// SCHOOLS PANEL
// ============================================================

function SchoolsPanel({ autoOpenImport, onAutoOpenImportConsumed, focusCampus, onFocusCampusConsumed }: { autoOpenImport?: boolean; onAutoOpenImportConsumed?: () => void; focusCampus?: { name: string; nonce: number } | null; onFocusCampusConsumed?: () => void } = {}) {
  const { canAssignCampuses, canImportLeads } = useOutreachRole();
  const isLee = useIsLee();
  const { vaAccount } = useVaAccount();
  const myAssignmentTokens = useMemo(() => {
    if (!vaAccount?.full_name) return new Set<string>();
    return new Set(vaAccount.full_name.toLowerCase().split(/\s+/).filter(Boolean));
  }, [vaAccount?.full_name]);
  const canApproveCampus = (s: School) => {
    if (isLee) return true;
    const a = (s.assigned_to ?? "").toLowerCase().trim();
    return !!a && myAssignmentTokens.has(a);
  };
  const { data: schools = [], isLoading, refetch, isRefetching } = useSchools();
  const { data: leadsAll = [] } = useLeads();
  const emailedSchoolIds = useMemo(() => {
    const ids = new Set<string>();
    for (const l of leadsAll) {
      if (!l.school_id) continue;
      if ((l as any).sent_at || (l.status && l.status !== "not_sent")) ids.add(l.school_id);
    }
    return ids;
  }, [leadsAll]);
  const [search, setSearch] = useState("");
  const [reviewing, setReviewing] = useState<School | null>(null);
  const [lastFocusedCampusId, setLastFocusedCampusId] = useState<string | null>(null);
  const focusCampusForReview = (s: School) => {
    setLastFocusedCampusId(s.id);
    setReviewing(s);
  };
  const focusCampusForImport = (s: School) => {
    setLastFocusedCampusId(s.id);
    setImportOpen(true);
  };
  const [editing, setEditing] = useState<School | undefined>(undefined);
  const [editOpen, setEditOpen] = useState(false);
  const [filters, setFilters] = useState<CampusFilters>(DEFAULT_CAMPUS_FILTERS);
  const showArchived = filters.includeArchived;
  const [generating, setGenerating] = useState<null | "all" | string>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [assignKingOpen, setAssignKingOpen] = useState(false);
  const [assignSelfOpen, setAssignSelfOpen] = useState(false);
  const [bulkArchiving, setBulkArchiving] = useState(false);
  const [estimating, setEstimating] = useState(false);
  const [estimatingId, setEstimatingId] = useState<string | null>(null);
  const [estimatingTuition, setEstimatingTuition] = useState(false);
  const [estimatingTuitionId, setEstimatingTuitionId] = useState<string | null>(null);
  type SortKey = "name" | "students" | "tuition";
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(k); setSortDir(k === "name" ? "asc" : "desc"); }
  };
  // Keep search in sync from the filter bar.
  useEffect(() => { setSearch(filters.search); }, [filters.search]);


  const { data: assignedSchoolIds = new Set<string>() } = useQuery({
    queryKey: ["outreach-assigned-school-ids"],
    enabled: canAssignCampuses,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .select("campus_id");
      if (error) throw error;
      return new Set<string>((data ?? []).map((r: any) => r.campus_id).filter(Boolean));
    },
  });

  useEffect(() => {
    if (autoOpenImport && canImportLeads) {
      setImportOpen(true);
      onAutoOpenImportConsumed?.();
    }
  }, [autoOpenImport, canImportLeads, onAutoOpenImportConsumed]);

  // Deep-link from Home: pre-filter to a specific campus.
  useEffect(() => {
    if (!focusCampus) return;
    setFilters({ ...DEFAULT_CAMPUS_FILTERS, search: focusCampus.name });
    setSearch(focusCampus.name);
    onFocusCampusConsumed?.();
  }, [focusCampus?.nonce]);



  const missingCount = useMemo(
    () => schools.filter((s) => (s.course_codes ?? []).length === 0).length,
    [schools]
  );

  const generateForIds = async (ids: string[], label: string) => {
    if (!ids.length) return;
    const toastId = toast.loading(`Queuing ${label}…`);
    try {
      const { error } = await supabase.functions.invoke("campus-ai-enrichment", {
        body: { campus_ids: ids },
      });
      if (error) throw error;
    } catch (e: any) {
      toast.error(`Failed to queue: ${e?.message ?? "unknown error"}`, { id: toastId });
      return;
    }
    toast.success(
      `Queued ${ids.length} campus${ids.length === 1 ? "" : "es"}. They'll fill in over the next few minutes.`,
      { id: toastId, duration: 6000 },
    );

    // Poll until none are 'processing' (or 5 min cap).
    const start = Date.now();
    const idSet = new Set(ids);
    while (Date.now() - start < 5 * 60_000) {
      await new Promise((r) => setTimeout(r, 5000));
      const { data } = await (supabase as any)
        .from("campuses")
        .select("id, ai_enrichment_status")
        .in("id", ids);
      const stillProcessing = (data ?? []).filter((r: any) => r.ai_enrichment_status === "processing").length;
      await refetch();
      if (stillProcessing === 0) break;
      toast.loading(`Generating ${label}… ${ids.length - stillProcessing}/${ids.length} done`, { id: toastId });
      // Keep set in sync if rows disappeared
      void idSet;
    }
    await refetch();
  };

  const handleBulkGenerate = async () => {
    const ids = schools.filter((s) => (s.course_codes ?? []).length === 0).map((s) => s.id);
    if (!ids.length) {
      toast.info("All campuses already have course codes.");
      return;
    }
    if (!confirm(`Queue course-code generation for ${ids.length} campuses? They'll process in the background.`)) return;
    setGenerating("all");
    try {
      await generateForIds(ids, "course codes");
    } finally {
      setGenerating(null);
    }
  };

  const handleRowGenerate = async (s: School) => {
    setGenerating(s.id);
    try {
      await generateForIds([s.id], `${s.school_name}`);
    } finally {
      setGenerating(null);
    }
  };

  const filtered = useMemo(() => {
    const q = (filters.search ?? "").trim().toLowerCase();
    const minT = filters.minTuition;
    const maxT = filters.maxTuition;
    const minS = filters.minStudents;
    const maxS = filters.maxStudents;
    const tuitionOf = (s: School) => {
      const cents = s.annual_tuition_out_state_cents ?? s.annual_tuition_in_state_cents;
      return cents != null ? cents / 100 : null;
    };
    const studentsOf = (s: School) => s.tam_total_base ?? -1;

    const base = schools.filter((s) => {
      const isArchived = !!s.archived_at;
      if (!filters.includeArchived && isArchived) return false;

      // Campus status
      switch (filters.campusStatus) {
        case "pending":
          if (s.approval_status !== "not_reviewed" && s.approval_status !== "needs_review") return false; break;
        case "approved":
          if (s.approval_status !== "approved") return false; break;
        case "ready_for_outreach":
          if (!s.ready_for_outreach) return false; break;
        case "emails_sent":
          if (!emailedSchoolIds.has(s.id)) return false; break;
      }

      // Assignment filter
      switch (filters.assignment) {
        case "assigned":
          if (s.assignment_status === "not_assigned") return false; break;
        case "unassigned":
          if (s.assignment_status !== "not_assigned") return false; break;
        case "king":
          if ((s.assigned_to ?? "").toLowerCase() !== "king") return false; break;
      }

      if (filters.assignmentBatch && s.assignment_batch !== filters.assignmentBatch) return false;
      if (filters.secOnly && !s.is_sec) return false;
      if (filters.highTuitionOnly) {
        const t2 = tuitionOf(s);
        if (t2 == null || t2 < 40000) return false;
      }
      if (filters.state && (s.state ?? "") !== filters.state) return false;
      if (filters.region && (s.region ?? "") !== filters.region) return false;

      // Tuition range (use displayed tuition; campuses without data only pass when no range set)
      const t = tuitionOf(s);
      if (minT != null && (t == null || t < minT)) return false;
      if (maxT != null && (t == null || t > maxT)) return false;

      // Student range
      const st = studentsOf(s);
      if (minS != null && st < minS) return false;
      if (maxS != null && st > maxS) return false;

      if (!q) return true;
      return (
        s.school_name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        (s.course_codes ?? []).some((cc) => cc.toLowerCase().includes(q))
      );
    });

    const dir = sortDir === "asc" ? 1 : -1;
    const tuitionSortOf = (s: School) => (s.annual_tuition_out_state_cents ?? s.annual_tuition_in_state_cents) ?? -1;
    return [...base].sort((a, b) => {
      if (sortKey === "name") {
        return a.school_name.toLowerCase().localeCompare(b.school_name.toLowerCase()) * dir;
      }
      const primary = sortKey === "students"
        ? studentsOf(a) - studentsOf(b)
        : tuitionSortOf(a) - tuitionSortOf(b);
      if (primary !== 0) return primary * dir;
      return a.school_name.toLowerCase().localeCompare(b.school_name.toLowerCase());
    });
  }, [schools, filters, sortKey, sortDir, emailedSchoolIds]);

  const uniqueStates = useMemo(
    () => Array.from(new Set(schools.map((s) => s.state).filter(Boolean) as string[])).sort(),
    [schools]
  );
  const uniqueRegions = useMemo(
    () => Array.from(new Set(schools.map((s) => s.region).filter(Boolean) as string[])).sort(),
    [schools]
  );
  const uniqueBatches = useMemo(
    () => Array.from(new Set(schools.map((s) => s.assignment_batch).filter(Boolean) as string[])).sort(),
    [schools]
  );



  const archivedCount = useMemo(() => schools.filter((s) => !!s.archived_at).length, [schools]);

  const handleBulkArchive = async (archive: boolean) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    const verb = archive ? "Archive" : "Unarchive";
    if (!confirm(`${verb} ${ids.length} campus${ids.length === 1 ? "" : "es"}?`)) return;
    setBulkArchiving(true);
    const { error } = await (supabase as any)
      .from("campuses")
      .update({ archived_at: archive ? new Date().toISOString() : null })
      .in("id", ids);
    setBulkArchiving(false);
    if (error) { toast.error(`${verb} failed: ${error.message}`); return; }
    toast.success(`${verb}d ${ids.length} campus${ids.length === 1 ? "" : "es"}`);
    setSelectedIds(new Set());
    refetch();
  };

  const handleArchive = async (s: School) => {
    if (!confirm(`Archive ${s.school_name}? It will be hidden from the outreach list.`)) return;
    const { error } = await (supabase as any)
      .from("campuses")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", s.id);
    if (error) { toast.error(`Archive failed: ${error.message}`); return; }
    toast.success(`Archived ${s.school_name}`);
    refetch();
  };

  const handleUnarchive = async (s: School) => {
    const { error } = await (supabase as any)
      .from("campuses")
      .update({ archived_at: null })
      .eq("id", s.id);
    if (error) { toast.error(`Unarchive failed: ${error.message}`); return; }
    toast.success(`Restored ${s.school_name}`);
    refetch();
  };

  const handleEstimateStudents = async (ids: string[], force: boolean) => {
    if (!ids.length) { toast.info("Nothing to estimate."); return; }
    const toastId = toast.loading(`Estimating students for ${ids.length} campus${ids.length === 1 ? "" : "es"}…`);
    let done = 0, est = 0, skipped = 0, failed = 0;
    const chunkSize = 10;
    try {
      for (let i = 0; i < ids.length; i += chunkSize) {
        const chunk = ids.slice(i, i + chunkSize);
        const { data, error } = await supabase.functions.invoke("campus-tam-estimate", {
          body: { campus_ids: chunk, force },
        });
        if (error) throw error;
        const summary = (data as any)?.summary ?? {};
        est += summary.estimated ?? 0;
        skipped += summary.skipped ?? 0;
        failed += summary.failed ?? 0;
        done += chunk.length;
        toast.loading(`Estimating students… ${done}/${ids.length} (✓ ${est}, skip ${skipped}, fail ${failed})`, { id: toastId });
      }
      toast.success(`Done. Estimated ${est}, skipped ${skipped}, failed ${failed}.`, { id: toastId, duration: 8000 });
      await refetch();
    } catch (e: any) {
      toast.error(`Failed: ${e?.message ?? "unknown"}`, { id: toastId });
    }
  };

  const handleBatchEstimate = async () => {
    const ids = filtered.filter((s) => !s.archived_at && s.tam_total_base == null).map((s) => s.id);
    if (!ids.length) {
      if (!confirm(`All ${filtered.length} visible campuses already have estimates. Re-estimate them all (force)?`)) return;
      const allIds = filtered.filter((s) => !s.archived_at).map((s) => s.id);
      setEstimating(true);
      try { await handleEstimateStudents(allIds, true); } finally { setEstimating(false); }
      return;
    }
    if (!confirm(`Estimate students for ${ids.length} campuses without estimates? This calls AI in the background.`)) return;
    setEstimating(true);
    try { await handleEstimateStudents(ids, false); } finally { setEstimating(false); }
  };

  const handleRowReestimate = async (s: School) => {
    setEstimatingId(s.id);
    try { await handleEstimateStudents([s.id], true); } finally { setEstimatingId(null); }
  };

  const handleScorecardSync = async (ids: string[], force: boolean) => {
    if (!ids.length) { toast.info("Nothing to sync."); return; }
    const toastId = toast.loading(`Syncing ${ids.length} campus${ids.length === 1 ? "" : "es"} from College Scorecard…`);
    let done = 0, synced = 0, skipped = 0, noMatch = 0, lowConf = 0, failed = 0;
    const chunkSize = 25;
    try {
      for (let i = 0; i < ids.length; i += chunkSize) {
        const chunk = ids.slice(i, i + chunkSize);
        const { data, error } = await supabase.functions.invoke("campus-scorecard-sync", {
          body: { campus_ids: chunk, force },
        });
        if (error) throw error;
        const summary = (data as any)?.summary ?? {};
        synced += summary.synced ?? 0;
        skipped += summary.skipped ?? 0;
        noMatch += summary.no_match ?? 0;
        lowConf += summary.low_confidence ?? 0;
        failed += summary.failed ?? 0;
        done += chunk.length;
        toast.loading(`Scorecard sync… ${done}/${ids.length} (✓ ${synced}, skip ${skipped}, no-match ${noMatch}, fail ${failed})`, { id: toastId });
      }
      toast.success(`Synced ${synced}. Skipped ${skipped}. No match ${noMatch}. Low-conf ${lowConf}. Failed ${failed}.`, { id: toastId, duration: 10000 });
      await refetch();
    } catch (e: any) {
      toast.error(`Sync failed: ${e?.message ?? "unknown"}`, { id: toastId });
    }
  };

  const handleBatchScorecardSync = async () => {
    const allIds = filtered.filter((s) => !s.archived_at).map((s) => s.id);
    const unsynced = filtered.filter((s) => !s.archived_at && s.enrollment_source !== "college_scorecard").map((s) => s.id);
    if (!unsynced.length) {
      if (!confirm(`All ${allIds.length} visible campuses are already synced from College Scorecard. Force re-sync all?`)) return;
      setEstimatingTuition(true);
      try { await handleScorecardSync(allIds, true); } finally { setEstimatingTuition(false); }
      return;
    }
    if (!confirm(`Sync ${unsynced.length} campuses from College Scorecard (official US Dept of Ed data)?`)) return;
    setEstimatingTuition(true);
    try { await handleScorecardSync(unsynced, false); } finally { setEstimatingTuition(false); }
  };

  const handleArchiveMissingTuition = async () => {
    const targets = schools.filter(
      (s) => !s.archived_at &&
        s.annual_tuition_in_state_cents == null &&
        s.annual_tuition_out_state_cents == null
    );
    if (!targets.length) { toast.info("No campuses without tuition data."); return; }
    if (!confirm(`Archive ${targets.length} campus${targets.length === 1 ? "" : "es"} without Tuition / yr data?`)) return;
    setBulkArchiving(true);
    const { error } = await (supabase as any)
      .from("campuses")
      .update({ archived_at: new Date().toISOString() })
      .in("id", targets.map((s) => s.id));
    setBulkArchiving(false);
    if (error) { toast.error(`Archive failed: ${error.message}`); return; }
    toast.success(`Archived ${targets.length} campus${targets.length === 1 ? "" : "es"} missing tuition`);
    refetch();
  };




  const open = (s?: School) => { setEditing(s); setEditOpen(true); };

  return (
    <>
      <Card className="overflow-hidden">
        <CampusFilterBar
          filters={filters}
          onChange={setFilters}
          states={uniqueStates}
          regions={uniqueRegions}
          batches={uniqueBatches}
          totalCount={schools.length}
          filteredCount={filtered.length}
          archivedCount={archivedCount}
          studentsTotal={filtered.reduce((sum, s) => sum + (s.tam_total_base ?? 0), 0)}
          studentsMissingCount={filtered.filter((s) => s.tam_total_base == null).length}
          rightSlot={
            <>
              {isLee && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={estimating || estimatingTuition}
                      title="Sync student and tuition data"
                    >
                      {(estimating || estimatingTuition)
                        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        : <RefreshCw className="h-3.5 w-3.5" />}
                      Sync
                      <ChevronDown className="h-3 w-3 ml-0.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={handleBatchScorecardSync}>
                      <DollarSign className="h-3.5 w-3.5" /> Sync enrollment from Government Data
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleBatchEstimate}>
                      <Users className="h-3.5 w-3.5" /> Estimate students with AI
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleArchiveMissingTuition} disabled={bulkArchiving}>
                      <Archive className="h-3.5 w-3.5" /> Archive campuses missing tuition
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <Button size="sm" variant="outline" onClick={() => exportSchoolsCsv(filtered)}>
                <Upload className="h-3.5 w-3.5" /> Export CSV
              </Button>
            </>
          }
        />


        {selectedIds.size > 0 && isLee && (
          <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-3 py-2 text-xs">
            <span className="font-medium">{selectedIds.size} selected</span>
            <Button
              size="sm"
              onClick={() => setAssignKingOpen(true)}
              className="bg-[#14213D] hover:bg-[#14213D]/90 text-white"
            >
              <CalendarIcon className="h-3.5 w-3.5" /> Assign {selectedIds.size} to King
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAssignSelfOpen(true)}
            >
              <CalendarIcon className="h-3.5 w-3.5" /> Assign {selectedIds.size} to Me
            </Button>


            {showArchived ? (
              <Button size="sm" variant="outline" disabled={bulkArchiving} onClick={() => handleBulkArchive(false)}>
                <ArchiveRestore className="h-3.5 w-3.5" /> Unarchive
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled={bulkArchiving} onClick={() => handleBulkArchive(true)}>
                <Archive className="h-3.5 w-3.5" /> Archive
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>Clear</Button>
          </div>
        )}




        {isLoading ? (
          <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">No campuses match.</div>
        ) : (
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-muted/80 text-xs uppercase text-muted-foreground backdrop-blur">
                <tr className="text-left">
                  {isLee && (
                    <th className="px-3 py-2 w-8">
                      <Checkbox
                        checked={filtered.length > 0 && filtered.every((s) => selectedIds.has(s.id))}
                        onCheckedChange={(v) => {
                          if (v) setSelectedIds(new Set(filtered.map((s) => s.id)));
                          else setSelectedIds(new Set());
                        }}
                      />
                    </th>
                  )}
                  <th className="px-3 py-2">
                    <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 hover:text-foreground">
                      Campus {sortKey === "name" && (sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  </th>
                  <th className="px-3 py-2">Landing Page</th>
                  <th className="px-3 py-2 text-right">
                    <button type="button" onClick={() => toggleSort("students")} className="inline-flex items-center gap-1 hover:text-foreground">
                      Students / yr {sortKey === "students" && (sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  </th>
                  <th className="px-3 py-2 text-right">
                    <button type="button" onClick={() => toggleSort("tuition")} className="inline-flex items-center gap-1 hover:text-foreground">
                      Tuition / yr {sortKey === "tuition" && (sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
                    </button>
                  </th>
                  <th className="px-3 py-2">Assignment</th>
                  <th className="px-3 py-2 text-right">Actions</th>

                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((s) => {
                  const isApproved = s.approval_status === "approved";
                  const isArchived = !!s.archived_at;
                  const tam = s.tam_total_base;
                  const enrollmentLine = s.total_enrollment != null
                    ? `Total enrollment: ${s.total_enrollment.toLocaleString()}${s.enrollment_source === "college_scorecard" ? " (Scorecard)" : ""}`
                    : null;
                  const tamTitle = tam != null
                    ? [
                        `AI estimate of accounting students per year`,
                        `Intro 1: ${s.tam_intro1_base ?? 0} · Intro 2: ${s.tam_intro2_base ?? 0} · Int I: ${s.tam_intermediate1_base ?? 0} · Int II: ${s.tam_intermediate2_base ?? 0}`,
                        `Confidence: ${s.tam_confidence_label ?? "?"}`,
                        enrollmentLine,
                      ].filter(Boolean).join("\n")
                    : enrollmentLine ?? "Not estimated yet";
                  const inState = s.annual_tuition_in_state_cents != null ? s.annual_tuition_in_state_cents / 100 : null;
                  const outState = s.annual_tuition_out_state_cents != null ? s.annual_tuition_out_state_cents / 100 : null;
                  const tuitionDisplay = outState ?? inState;
                  const tuitionParts: string[] = [];
                  if (inState != null) tuitionParts.push(`In-state: $${Math.round(inState).toLocaleString()}`);
                  if (outState != null && outState !== inState) tuitionParts.push(`Out-of-state: $${Math.round(outState).toLocaleString()}`);
                  if (s.tuition_notes) tuitionParts.push(s.tuition_notes);
                  if (s.tuition_source) tuitionParts.push(`Source: ${s.tuition_source}`);
                  const tuitionTitle = tuitionDisplay != null ? tuitionParts.join("\n") : "Not researched yet";
                  const tuitionIsOfficial = s.tuition_source === "college_scorecard";
                  return (
                    <tr key={s.id} className={`hover:bg-muted/30 ${isArchived ? "opacity-50" : ""}`}>
                      {isLee && (
                        <td className="px-3 py-3.5 align-top">
                          <Checkbox
                            checked={selectedIds.has(s.id)}
                            onCheckedChange={(v) => {
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (v) next.add(s.id); else next.delete(s.id);
                                return next;
                              });
                            }}
                          />
                        </td>
                      )}
                      <td className="px-3 py-3.5 font-medium align-top">
                        <span className="inline-flex items-center gap-1.5">
                          {s.school_name}
                          {s.is_sec && (
                            <span title="SEC Conference" className="text-base leading-none" aria-label="SEC">🏈</span>
                          )}
                          {isArchived && (
                            <Badge variant="outline" className="text-[10px] h-4 px-1">archived</Badge>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-xs align-top">
                        <div className="flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const url = `${window.location.origin}/outreach/school/${s.slug}`;
                              navigator.clipboard.writeText(url).then(() => toast.success("Landing page URL copied"));
                            }}
                            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground w-fit"
                            title="Copy landing page URL"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            <span className="text-[11px]">Copy link</span>
                          </button>
                          <div className="inline-flex items-center gap-3 text-muted-foreground">
                            <span className="inline-flex items-center gap-1" title="Visitors (coming soon)">
                              <Eye className="h-3.5 w-3.5" />
                              <span className="tabular-nums text-[11px]">0</span>
                            </span>
                            <span className="inline-flex items-center gap-1" title="Clicks (coming soon)">
                              <MousePointerClick className="h-3.5 w-3.5" />
                              <span className="tabular-nums text-[11px]">0</span>
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right text-xs tabular-nums align-top" title={tamTitle}>
                        {tam != null && tam > 0 ? (
                          <span>
                            {tam.toLocaleString()}
                            {s.tam_confidence_label && (
                              <span className="ml-1 text-[10px] text-muted-foreground">({s.tam_confidence_label})</span>
                            )}
                          </span>
                        ) : s.total_enrollment != null ? (
                          <span className="text-muted-foreground" title={enrollmentLine ?? ""}>
                            <span className="text-[10px]">enroll</span> {s.total_enrollment.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-right text-xs tabular-nums align-top" title={tuitionTitle}>
                        {tuitionDisplay != null && tuitionDisplay > 0 ? (
                          <span className="inline-flex items-center gap-1">
                            ${Math.round(tuitionDisplay).toLocaleString()}
                            {tuitionIsOfficial ? (
                              <Badge variant="outline" className="text-[9px] h-4 px-1 border-emerald-500/50 text-emerald-700 dark:text-emerald-400" title="Official IPEDS data via College Scorecard">IPEDS</Badge>
                            ) : s.tuition_source === "ai_estimate" || (s.tuition_source == null && s.tuition_estimated_at) ? (
                              <Badge variant="outline" className="text-[9px] h-4 px-1 border-amber-500/50 text-amber-700 dark:text-amber-400" title="AI estimate — may be inaccurate">AI</Badge>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <AssignCampusPopover
                          campus={{
                            id: s.id,
                            name: s.school_name,
                            assigned_to: s.assigned_to,
                            due_date: s.due_date,
                          }}
                          meLabel="Lee"
                          meValue="lee"
                        >
                          <button
                            type="button"
                            className="flex flex-col gap-0.5 text-xs text-left cursor-pointer group"
                            title="Click to assign or edit"
                          >
                            <span
                              className={`inline-flex w-fit items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium transition group-hover:ring-2 group-hover:ring-[#14213D]/20 ${ASSIGNMENT_STATUS_BADGE[s.assignment_status]}`}
                            >
                              {ASSIGNMENT_STATUS_LABEL[s.assignment_status]}
                            </span>
                            {s.assigned_to && (
                              <span className="text-[10px] text-muted-foreground capitalize">
                                {s.assigned_to}{s.assignment_batch ? ` · ${s.assignment_batch}` : ""}
                              </span>
                            )}
                            {s.due_date && (
                              <span className="text-[10px] text-muted-foreground">Due {s.due_date}</span>
                            )}
                          </button>
                        </AssignCampusPopover>
                      </td>
                      <td className="px-3 py-3.5 align-top min-w-[180px]">

                        <div className="flex flex-col items-stretch gap-1.5 ml-auto w-[170px]">
                          <div className="flex items-center gap-1">
                            {isApproved ? (
                              <Button
                                size="sm"
                                onClick={() => focusCampusForReview(s)}
                                disabled={!canApproveCampus(s)}
                                title={!canApproveCampus(s) ? "Only campuses assigned to you can be approved" : ""}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1 justify-center"
                              >
                                <Check className="h-3.5 w-3.5" /> Approved
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => focusCampusForReview(s)}
                                disabled={!canApproveCampus(s)}
                                title={!canApproveCampus(s) ? "Only campuses assigned to you can be approved" : ""}
                                className="flex-1 justify-center"
                              >
                                <Check className="h-3.5 w-3.5" /> Review
                              </Button>
                            )}
                          </div>
                          {canImportLeads && (
                            <Button
                              size="sm"
                              disabled={!isApproved}
                              onClick={() => focusCampusForImport(s)}
                              className={
                                isApproved
                                  ? "bg-[#CE1126] hover:bg-[#CE1126]/90 text-white justify-center"
                                  : "justify-center"
                              }
                              variant={isApproved ? "default" : "outline"}
                              title={isApproved ? "Import professor leads for this campus" : "Approve the campus first"}
                            >
                              <Download className="h-3.5 w-3.5" /> Import Leads
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            disabled
                            className="justify-center"
                            title="Coming soon"
                          >
                            <BarChart3 className="h-3.5 w-3.5" /> View Metrics
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <SchoolFormDialog open={editOpen} school={editing} onClose={() => setEditOpen(false)} />
      <ApproveCampusModal school={reviewing} onClose={() => setReviewing(null)} />
      {canAssignCampuses && (
        <VaCampusAssignmentsDialog open={assignOpen} onClose={() => setAssignOpen(false)} schools={schools} />
      )}
      {canImportLeads && (
        <ImportLeadsDialog
          open={importOpen}
          onClose={() => setImportOpen(false)}
          defaultCampusId={lastFocusedCampusId}
        />
      )}
      {isLee && (
        <AssignToKingModal
          open={assignKingOpen}
          onClose={() => setAssignKingOpen(false)}
          campuses={filtered
            .filter((s) => selectedIds.has(s.id))
            .map((s) => ({ id: s.id, name: s.school_name }))}
          onAssigned={() => setSelectedIds(new Set())}
          assignee="king"
        />
      )}
      {isLee && (
        <AssignToKingModal
          open={assignSelfOpen}
          onClose={() => setAssignSelfOpen(false)}
          campuses={filtered
            .filter((s) => selectedIds.has(s.id))
            .map((s) => ({ id: s.id, name: s.school_name }))}
          onAssigned={() => setSelectedIds(new Set())}
          assignee="self"
        />
      )}
    </>
  );
}

function InlineCourseCodesEditor({ school, onSaved }: { school: School; onSaved: () => void }) {
  const initial = (school.course_codes ?? []).join(", ");
  const [value, setValue] = useState(initial);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setValue((school.course_codes ?? []).join(", ")); }, [school.id, school.course_codes]);

  const save = async () => {
    const codes = value.split(",").map((s) => s.trim()).filter(Boolean);
    const original = (school.course_codes ?? []).join(", ").trim();
    if (codes.join(", ") === original) return;
    setSaving(true);
    const { error } = await (supabase as any)
      .from("campuses")
      .update({ course_codes_json: codes, course_codes_reviewed: true })
      .eq("id", school.id);
    setSaving(false);
    if (error) {
      toast.error(`Save failed: ${error.message}`);
      return;
    }
    toast.success("Course codes saved");
    onSaved();
  };

  return (
    <input
      type="text"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
      placeholder="e.g. ACCT 201, ACCT 202"
      disabled={saving}
      className="w-full bg-transparent border border-transparent hover:border-border focus:border-primary focus:bg-background rounded px-2 py-1 text-xs outline-none transition-colors"
    />
  );
}

function exportSchoolsCsv(schools: School[]) {
  const headers = ["school_name","slug","course_codes","approval_status","textbook_status","mascot","color_primary","color_secondary","color_tertiary"];
  const escape = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = schools.map((s) => [
    s.school_name, s.slug, (s.course_codes ?? []).join("; "),
    s.approval_status, s.textbook_status,
    s.mascot ?? "", s.color_primary ?? "", s.color_secondary ?? "", s.color_tertiary ?? "",
  ].map(escape).join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `schools-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

type LeadType = "professors" | "bap_advisors" | "accounting_depts" | "cpa_alumni";

const LEAD_TYPE_META: Record<LeadType, { label: string; dot: string; text: string; bg: string; disabled?: boolean }> = {
  professors:       { label: "Professors",              dot: "bg-blue-500",    text: "text-blue-700 dark:text-blue-300",     bg: "bg-blue-500/10" },
  bap_advisors:     { label: "BAP Advisors",            dot: "bg-purple-500",  text: "text-purple-700 dark:text-purple-300", bg: "bg-purple-500/10", disabled: true },
  accounting_depts: { label: "Accounting Departments",  dot: "bg-amber-500",   text: "text-amber-700 dark:text-amber-300",   bg: "bg-amber-500/10",  disabled: true },
  cpa_alumni:       { label: "CPA Alumni",              dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-500/10", disabled: true },
};

function LeadTypePill({ type }: { type: LeadType }) {
  const m = LEAD_TYPE_META[type];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs font-medium ${m.bg} ${m.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function ImportLeadsDialog({ open, onClose, defaultCampusId }: { open: boolean; onClose: () => void; defaultCampusId?: string | null }) {
  const [leadType, setLeadType] = useState<LeadType>("professors");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Add Leads</DialogTitle>
          <DialogDescription>
            Type or paste directly into the table. One campus at a time — switch campuses with the dropdown.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-start gap-2 rounded-md border border-amber-500/50 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <GraduationCap className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <span className="font-semibold">Accounting only</span> — professors, lecturers, instructors, or TAs. Quality over quantity. Other lead types come later.
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Label className="text-xs">Lead type</Label>
            <Select value={leadType} onValueChange={(v) => setLeadType(v as LeadType)}>
              <SelectTrigger className="h-9 w-[280px]">
                <SelectValue>
                  <LeadTypePill type={leadType} />
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LEAD_TYPE_META) as LeadType[]).map((k) => {
                  const m = LEAD_TYPE_META[k];
                  return (
                    <SelectItem key={k} value={k} disabled={m.disabled}>
                      <span className="inline-flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${m.dot}`} />
                        <span className={m.text}>{m.label}</span>
                        {m.disabled && <span className="ml-1 text-[10px] text-muted-foreground">(coming soon)</span>}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          {leadType === "professors" ? (
            <ManualEntryPanel defaultCampusId={defaultCampusId ?? null} />
          ) : (
            <div className="rounded border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              This lead type isn't available yet. We're focusing on Professors first.
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}



const APPROVAL_LABEL: Record<ApprovalStatus, string> = {
  not_reviewed: "Not Reviewed",
  needs_review: "Needs Review",
  approved: "Approved",
  needs_fix: "Needs Fix",
};
const APPROVAL_COLOR: Record<ApprovalStatus, string> = {
  not_reviewed: "bg-muted text-muted-foreground",
  needs_review: "bg-amber-500/15 text-amber-700 border-amber-500/40",
  approved: "bg-emerald-500/15 text-emerald-700 border-emerald-500/40",
  needs_fix: "bg-red-500/15 text-red-700 border-red-500/40",
};
const TEXTBOOK_LABEL: Record<TextbookStatus, string> = {
  same_textbook_confirmed: "Same Textbook Confirmed",
  different_textbook: "Different Textbook",
  textbook_not_viewable: "Textbook Not Viewable",
  not_checked: "Not Checked",
};

function SchoolFormDialog({ open, school, onClose }: { open: boolean; school?: School; onClose: () => void }) {
  const qc = useQueryClient();
  const { isLee } = useOutreachRole();
  const [form, setForm] = useState<Partial<School>>(school ?? {
    school_name: "", slug: "", course_codes: [], mascot: "", school_colors: [], landing_page_status: "needs_review",
  });
  useMemo(() => { if (open) setForm(school ?? {
    school_name: "", slug: "", course_codes: [], mascot: "", school_colors: [], landing_page_status: "needs_review",
  }); }, [open, school?.id]);

  const save = useMutation({
    mutationFn: async () => {
      const codes = typeof form.course_codes === "string"
        ? (form.course_codes as any).split(",").map((s: string) => s.trim()).filter(Boolean)
        : (form.course_codes ?? []);
      const colors = typeof form.school_colors === "string"
        ? (form.school_colors as any).split(",").map((s: string) => s.trim()).filter(Boolean)
        : (form.school_colors ?? []);
      const name = form.school_name?.trim();
      if (!name) throw new Error("Campus name required");

      const fullPayload: any = {
        name,
        slug: (form.slug ?? "").trim() || slugify(name),
        course_codes_json: codes,
        mascot: form.mascot?.trim() || null,
        color_primary: colors[0] ?? null,
        color_secondary: colors[1] ?? null,
        color_tertiary: colors[2] ?? null,
        landing_page_status: form.landing_page_status ?? "needs_review",
      };

      if (school) {
        const update = isLee ? fullPayload : { landing_page_status: fullPayload.landing_page_status };
        const { error } = await (supabase as any).from("campuses").update(update).eq("id", school.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any).from("campuses").insert(fullPayload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach-schools"] }); toast.success("Saved"); onClose(); },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });


  const locked = !isLee && !!school;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{school ? "Edit campus" : "Add campus"}</DialogTitle>
          {locked && <DialogDescription>Only the landing page status is editable by VAs.</DialogDescription>}
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Campus name" className="col-span-2">
            <Input value={form.school_name ?? ""} disabled={locked}
              onChange={(e) => setForm({ ...form, school_name: e.target.value, slug: form.slug || slugify(e.target.value) })} />
          </Field>
          <Field label="Slug">
            <Input value={form.slug ?? ""} disabled={locked}
              onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          </Field>
          <Field label="Mascot">
            <Input value={form.mascot ?? ""} disabled={locked}
              onChange={(e) => setForm({ ...form, mascot: e.target.value })} />
          </Field>
          <Field label="Course codes (comma sep.)" className="col-span-2">
            <Input
              disabled={locked}
              value={Array.isArray(form.course_codes) ? form.course_codes.join(", ") : (form.course_codes ?? "")}
              onChange={(e) => setForm({ ...form, course_codes: e.target.value as any })}
            />
          </Field>
          <Field label="Campus colors (hex, comma sep.)" className="col-span-2">
            <Input
              disabled={locked}
              placeholder="#14213D, #CE1126"
              value={Array.isArray(form.school_colors) ? form.school_colors.join(", ") : (form.school_colors ?? "")}
              onChange={(e) => setForm({ ...form, school_colors: e.target.value as any })}
            />
          </Field>
          <Field label="Landing page status" className="col-span-2">
            <Select value={form.landing_page_status ?? "needs_review"} onValueChange={(v) => setForm({ ...form, landing_page_status: v as SchoolStatus })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="needs_review">Needs Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="needs_edit">Needs Edit</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`grid gap-1.5 ${className ?? ""}`}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// ============================================================
// IMPORT PANEL (Lee + VA)
// ============================================================
type ImportRow = {
  email: string; first_name: string; last_name: string; school_name: string;
  is_phd: boolean;
  campus_id: string | null;
};

const IMPORT_TEMPLATE_SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1qKxojll0uBmAum9ePnColg3OlZNCJJEbJkunIR51VEg/edit?usp=sharing";

function parsePhdValue(v: any): boolean {
  const s = String(v ?? "").trim().toLowerCase();
  return s === "yes" || s === "y" || s === "true" || s === "1" || s === "phd" || s === "dr";
}

function useAssignedCampuses() {
  return useQuery({
    queryKey: ["approved-campuses-for-import"],
    queryFn: async (): Promise<{ id: string; name: string }[]> => {
      const { data, error } = await (supabase as any)
        .from("campuses")
        .select("id,name,approval_status,archived_at")
        .eq("approval_status", "approved")
        .is("archived_at", null)
        .order("name");
      if (error) throw error;
      return (data ?? []).map((r: any) => ({ id: r.id, name: r.name }));
    },
  });
}


type EntryRow = { email: string; first_name: string; last_name: string; is_phd: boolean };

const EMPTY_ROW = (): EntryRow => ({ email: "", first_name: "", last_name: "", is_phd: false });

function ManualEntryPanel({ defaultCampusId }: { defaultCampusId?: string | null }) {
  const qc = useQueryClient();
  const { data: assignedCampuses = [], isLoading: loadingAssigned } = useAssignedCampuses();
  const [rows, setRows] = useState<EntryRow[]>(() => Array.from({ length: 5 }, EMPTY_ROW));
  const [summary, setSummary] = useState<{ imported: number; duplicates: number; schoolsCreated: number } | null>(null);
  const [importing, setImporting] = useState(false);
  const [selectedCampusId, setSelectedCampusId] = useState<string>("");

  useEffect(() => {
    if (selectedCampusId) return;
    if (defaultCampusId && assignedCampuses.some((c) => c.id === defaultCampusId)) {
      setSelectedCampusId(defaultCampusId);
    } else if (assignedCampuses.length === 1) {
      setSelectedCampusId(assignedCampuses[0].id);
    }
  }, [defaultCampusId, assignedCampuses, selectedCampusId]);

  const validRows = useMemo(() => rows.filter((r) => r.email.trim()), [rows]);
  const noCampuses = !loadingAssigned && assignedCampuses.length === 0;
  const selectedCampusName = assignedCampuses.find((c) => c.id === selectedCampusId)?.name ?? "";

  const updateCell = (idx: number, key: keyof EntryRow, value: any) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
  };

  const addRow = () => setRows((p) => [...p, EMPTY_ROW()]);
  const removeRow = (idx: number) => setRows((p) => (p.length === 1 ? [EMPTY_ROW()] : p.filter((_, i) => i !== idx)));
  const clearAll = () => setRows(Array.from({ length: 5 }, EMPTY_ROW));

  // Paste handler: supports pasting tab/comma-separated data from spreadsheets into any cell.
  // Distributes pasted rows starting at the current row & column.
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>, rowIdx: number, colIdx: number) => {
    const text = e.clipboardData.getData("text");
    if (!text || !/[\n\t]/.test(text)) return; // single-cell paste — let default happen
    e.preventDefault();
    const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim().length > 0);
    const COLS: (keyof EntryRow)[] = ["email", "first_name", "last_name", "is_phd"];
    setRows((prev) => {
      const next = [...prev];
      lines.forEach((line, li) => {
        const cells = line.split(/\t|,/);
        const targetIdx = rowIdx + li;
        while (next.length <= targetIdx) next.push(EMPTY_ROW());
        const cur = { ...next[targetIdx] };
        cells.forEach((raw, ci) => {
          const colKey = COLS[colIdx + ci];
          if (!colKey) return;
          const val = raw.trim();
          if (colKey === "is_phd") (cur as any).is_phd = parsePhdValue(val);
          else if (colKey === "email") cur.email = val.toLowerCase();
          else (cur as any)[colKey] = val;
        });
        next[targetIdx] = cur;
      });
      return next;
    });
  };

  async function runImport() {
    if (!selectedCampusId) { toast.error("Pick a campus first."); return; }
    if (validRows.length === 0) { toast.error("Add at least one email."); return; }
    setImporting(true);
    try {
      const { data: existing } = await (supabase as any).from("outreach_leads").select("email");
      const existingSet = new Set<string>((existing ?? []).map((x: any) => x.email));

      const { data: existingSchools } = await (supabase as any)
        .from("outreach_schools").select("id, school_name, slug");
      const schoolByName = new Map<string, { id: string; slug: string }>(
        (existingSchools ?? []).map((s: any) => [s.school_name.toLowerCase(), { id: s.id, slug: s.slug }])
      );

      let imported = 0, duplicates = 0, schoolsCreated = 0;
      const campusName = selectedCampusName;

      let schoolId: string | null = null;
      const key = campusName.toLowerCase();
      let s = schoolByName.get(key);
      if (!s) {
        let baseSlug = slugify(campusName);
        let candidate = baseSlug, n = 2;
        while ([...schoolByName.values()].some((v) => v.slug === candidate)) candidate = `${baseSlug}-${n++}`;
        const { data: ns, error: nsErr } = await (supabase as any)
          .from("outreach_schools")
          .insert({ school_name: campusName, slug: candidate })
          .select("id, slug").single();
        if (nsErr) throw nsErr;
        s = { id: ns.id, slug: ns.slug };
        schoolByName.set(key, s);
        schoolsCreated++;
      }
      schoolId = s.id;

      for (const r of validRows) {
        const email = r.email.trim().toLowerCase();
        if (!email) continue;
        if (existingSet.has(email)) { duplicates++; continue; }
        const { error: leadErr } = await (supabase as any).from("outreach_leads").insert({
          email,
          first_name: r.first_name.trim() || null,
          last_name: r.last_name.trim() || null,
          is_phd: r.is_phd,
          school_id: schoolId,
          campus_id: selectedCampusId,
        });
        if (leadErr) { toast.error(`Lead insert failed: ${leadErr.message}`); continue; }
        existingSet.add(email);
        imported++;
      }

      setSummary({ imported, duplicates, schoolsCreated });
      qc.invalidateQueries({ queryKey: ["outreach-leads"] });
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
      toast.success(`Imported ${imported} lead${imported === 1 ? "" : "s"}`);
      setRows(Array.from({ length: 5 }, EMPTY_ROW));
    } catch (e: any) {
      toast.error(e?.message ?? "Import failed");
    } finally {
      setImporting(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1.5 min-w-[280px]">
          <Label className="text-xs">Campus</Label>
          <Select value={selectedCampusId} onValueChange={setSelectedCampusId}>
            <SelectTrigger className="h-9 w-[320px]">
              <SelectValue placeholder="Select approved campus…" />
            </SelectTrigger>
            <SelectContent>
              {assignedCampuses.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="text-xs text-muted-foreground max-w-[320px] text-right">
          Tip: copy a block of cells from Google Sheets / Excel and paste into the Email column — rows fill automatically.
        </div>
      </div>

      {(() => {
        const campusName = assignedCampuses.find((c) => c.id === selectedCampusId)?.name ?? "";
        const disabled = !campusName;
        const g = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
        const links: Array<{ label: string; href: string }> = campusName
          ? [
              { label: "Faculty directory", href: g(`"${campusName}" accounting faculty directory`) },
              { label: "Department page", href: g(`"${campusName}" accounting department professors site:.edu`) },
              { label: "LinkedIn", href: g(`site:linkedin.com/in "${campusName}" accounting professor`) },
            ]
          : [];
        return (
          <div className="mt-3 rounded-md border border-border bg-muted/40 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Search className="h-3.5 w-3.5" /> Research
              </div>
              {disabled ? (
                <span className="text-xs text-muted-foreground">Select a campus to enable quick searches.</span>
              ) : (
                links.map((l) => (
                  <Button
                    key={l.label}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    asChild
                  >
                    <a href={l.href} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="mr-1 h-3 w-3" /> {l.label}
                    </a>
                  </Button>
                ))
              )}
            </div>
            {!disabled && (
              <div className="mt-1.5 text-[11px] text-muted-foreground">
                Open the school's faculty list, then paste names + emails below.
              </div>
            )}
          </div>
        );
      })()}

      {noCampuses && (
        <div className="mt-4 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700">
          No approved campuses yet. Approve a campus from the Campuses tab first.
        </div>
      )}

      <div className="mt-4 max-h-[55vh] overflow-auto rounded border border-border">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted/60 text-muted-foreground">
            <tr>
              <th className="px-2 py-2 text-left w-[40px]">#</th>
              <th className="px-2 py-2 text-left">Email *</th>
              <th className="px-2 py-2 text-left">First name</th>
              <th className="px-2 py-2 text-left">Last name</th>
              <th className="px-2 py-2 text-left w-[80px]">
                <span className="inline-flex items-center gap-1">
                  PhD
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="text-muted-foreground hover:text-foreground" aria-label="Why PhD matters">
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-[260px] text-xs">
                      Mark anyone with a PhD. We must address them as <strong>"Dr. [Last name]"</strong> — never their first name.
                    </TooltipContent>
                  </Tooltip>
                </span>
              </th>
              <th className="px-2 py-2 w-[40px]"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r, i) => (
              <tr key={i} className="hover:bg-muted/20">
                <td className="px-2 py-1 text-muted-foreground tabular-nums">{i + 1}</td>
                <td className="px-1 py-1">
                  <Input
                    value={r.email}
                    onChange={(e) => updateCell(i, "email", e.target.value)}
                    onPaste={(e) => handlePaste(e, i, 0)}
                    placeholder="name@school.edu"
                    className="h-8 font-mono text-xs"
                  />
                </td>
                <td className="px-1 py-1">
                  <Input
                    value={r.first_name}
                    onChange={(e) => updateCell(i, "first_name", e.target.value)}
                    onPaste={(e) => handlePaste(e, i, 1)}
                    className="h-8 text-xs"
                  />
                </td>
                <td className="px-1 py-1">
                  <Input
                    value={r.last_name}
                    onChange={(e) => updateCell(i, "last_name", e.target.value)}
                    onPaste={(e) => handlePaste(e, i, 2)}
                    className="h-8 text-xs"
                  />
                </td>
                <td className="px-1 py-1 text-center">
                  <input
                    type="checkbox"
                    checked={r.is_phd}
                    onChange={(e) => updateCell(i, "is_phd", e.target.checked)}
                    className="h-4 w-4"
                  />
                </td>
                <td className="px-1 py-1 text-right">
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    className="text-muted-foreground hover:text-red-600 text-xs"
                    title="Remove row"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" type="button" onClick={addRow}>+ Add row</Button>
        <Button size="sm" variant="ghost" type="button" onClick={clearAll}>Clear</Button>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {validRows.length} lead{validRows.length === 1 ? "" : "s"} ready
          </span>
          <Button
            onClick={runImport}
            disabled={importing || validRows.length === 0 || !selectedCampusId}
          >
            {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Save {validRows.length || ""}
          </Button>
        </div>
      </div>

      {summary && (
        <div className="mt-4 rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
          Saved <strong>{summary.imported}</strong> · Duplicates skipped <strong>{summary.duplicates}</strong>
        </div>
      )}
    </Card>
  );
}

// ============================================================
// VA CAMPUS ASSIGNMENTS DIALOG (Lee only)
// ============================================================
function VaCampusAssignmentsDialog({ open, onClose, schools }: { open: boolean; onClose: () => void; schools: School[] }) {
  const qc = useQueryClient();
  const [selectedVa, setSelectedVa] = useState<string>("");
  const [search, setSearch] = useState("");

  const { data: vas = [] } = useQuery({
    enabled: open,
    queryKey: ["va-accounts-for-assignment"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("va_accounts")
        .select("id, full_name, email, role")
        .order("full_name");
      if (error) throw error;
      return data as { id: string; full_name: string; email: string; role: string }[];
    },
  });

  // default to John King if present
  useMemo(() => {
    if (open && !selectedVa && vas.length) {
      const king = vas.find((v) => v.role === "lead_va") ?? vas[0];
      setSelectedVa(king.id);
    }
  }, [open, vas, selectedVa]);

  const { data: assignments = [], refetch } = useQuery({
    enabled: open && !!selectedVa,
    queryKey: ["va-campus-assignments", selectedVa],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .select("campus_id")
        .eq("va_account_id", selectedVa);
      if (error) throw error;
      return (data ?? []).map((r: any) => r.campus_id as string);
    },
  });

  const assignedSet = useMemo(() => new Set(assignments), [assignments]);

  const toggle = useMutation({
    mutationFn: async ({ campusId, on }: { campusId: string; on: boolean }) => {
      if (on) {
        const { error } = await (supabase as any)
          .from("outreach_va_campus_assignments")
          .insert({ va_account_id: selectedVa, campus_id: campusId });
        if (error) throw error;
      } else {
        const { error } = await (supabase as any)
          .from("outreach_va_campus_assignments")
          .delete()
          .eq("va_account_id", selectedVa)
          .eq("campus_id", campusId);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      refetch();
      qc.invalidateQueries({ queryKey: ["assigned-campuses"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter((s) => s.school_name.toLowerCase().includes(q));
  }, [schools, search]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Assign campuses to VAs</DialogTitle>
          <DialogDescription>
            Pick a VA and check the campuses they can import leads for. Only assigned campuses show up in their Import tab.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Label className="text-xs">VA</Label>
            <Select value={selectedVa} onValueChange={setSelectedVa}>
              <SelectTrigger className="h-9 w-[260px]"><SelectValue placeholder="Select VA…" /></SelectTrigger>
              <SelectContent>
                {vas.map((v) => (
                  <SelectItem key={v.id} value={v.id}>{v.full_name} ({v.email})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Search campuses…"
              className="h-9 max-w-xs ml-auto"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-xs text-muted-foreground">
            {assignedSet.size} of {schools.length} campuses assigned
          </div>
          <div className="max-h-[55vh] overflow-auto rounded border border-border">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {filtered.map((s) => {
                  const on = assignedSet.has(s.id);
                  return (
                    <tr key={s.id} className="hover:bg-muted/30">
                      <td className="px-3 py-2 w-10">
                        <input
                          type="checkbox"
                          checked={on}
                          disabled={!selectedVa || toggle.isPending}
                          onChange={(e) => toggle.mutate({ campusId: s.id, on: e.target.checked })}
                        />
                      </td>
                      <td className="px-3 py-2">{s.school_name}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{(s.course_codes ?? []).join(", ")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


// ============================================================
// TEMPLATES PANEL — one card per kind (initial + 3 follow-ups)
// ============================================================
function TemplatesPanel() {
  const { data: templates = [], isLoading } = useTemplates();
  const [editing, setEditing] = useState<{ kind: TemplateKind; variant: TemplateVariant; template?: Template } | null>(null);

  // Group: kind -> variant -> template
  const grouped = useMemo(() => {
    const m = new Map<TemplateKind, Map<TemplateVariant, Template>>();
    for (const t of templates) {
      if (!m.has(t.kind)) m.set(t.kind, new Map());
      const inner = m.get(t.kind)!;
      const v = (t.variant ?? "default") as TemplateVariant;
      const existing = inner.get(v);
      if (!existing || (t.is_active && !existing.is_active)) inner.set(v, t);
    }
    return m;
  }, [templates]);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-muted/40 p-6 text-center">
        <div className="text-xl font-semibold">🚧 Email scheduling tools coming this week</div>
        <div className="mt-1 text-sm text-muted-foreground">For now, manage your template drafts below.</div>
      </div>
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-border p-3">
          <h2 className="text-sm font-semibold">Email Templates</h2>
        </div>
        {isLoading ? (
          <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
        ) : (
          <div className="space-y-6 p-3">
            {TEMPLATE_KIND_ORDER.map((kind) => {
              const meta = TEMPLATE_KIND_META[kind];
              const variantMap = grouped.get(kind) ?? new Map<TemplateVariant, Template>();
              return (
                <div key={kind}>
                  <div className="mb-2 flex items-center gap-2">
                    <div className="text-sm font-semibold">{meta.label}</div>
                    <div className="text-[11px] text-muted-foreground">— click a version to open its draft</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {TEMPLATE_VARIANT_ORDER.map((variant) => {
                      const t = variantMap.get(variant);
                      const active = !!t?.is_active;
                      return (
                        <button
                          key={variant}
                          type="button"
                          onClick={() => setEditing({ kind, variant, template: t })}
                          className={cn(
                            "group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
                            active
                              ? "border-primary bg-primary/10 text-foreground"
                              : "border-border bg-background text-muted-foreground hover:bg-muted/60",
                          )}
                          title={t ? "Open draft" : "Create draft"}
                        >
                          <span className="font-medium">{TEMPLATE_VARIANT_LABEL[variant]}</span>
                          {active ? (
                            <Badge className="text-[10px] px-1.5 py-0">Active</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">{t ? "Inactive" : "Empty"}</Badge>
                          )}
                          <Pencil className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <TemplateFormDialog
          open={!!editing}
          kind={editing?.kind ?? "initial"}
          variant={editing?.variant ?? "default"}
          template={editing?.template}
          onClose={() => setEditing(null)}
        />
      </Card>
    </div>
  );
}

function TemplateFormDialog({ open, kind, variant, template, onClose }: { open: boolean; kind: TemplateKind; variant: TemplateVariant; template?: Template; onClose: () => void }) {
  const qc = useQueryClient();
  const meta = TEMPLATE_KIND_META[kind];
  const variantLabel = TEMPLATE_VARIANT_LABEL[variant];
  const buildDefaults = (): Partial<Template> => ({
    name: `${meta.label} — ${variantLabel}`,
    subject: "", body: "", is_locked: true, is_active: true, kind, variant,
  });
  const [form, setForm] = useState<Partial<Template>>(template ?? buildDefaults());

  // Reset form only when dialog opens or target template/variant changes — NOT on every render.
  useEffect(() => {
    if (!open) return;
    setForm(template ?? buildDefaults());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, template?.id, kind, variant]);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        name: (form.name ?? `${meta.label} — ${variantLabel}`).trim(),
        subject: (form.subject ?? "").trim(),
        body: form.body ?? "",
        is_locked: !!form.is_locked,
        is_active: !!form.is_active,
        kind,
        variant,
      };
      if (!payload.subject) throw new Error("Subject required");
      if (template) {
        // If we're activating this row, deactivate any other active row for the same (kind, variant)
        if (payload.is_active) {
          await (supabase as any).from("outreach_email_templates")
            .update({ is_active: false }).eq("kind", kind).eq("variant", variant).neq("id", template.id);
        }
        const { error } = await (supabase as any).from("outreach_email_templates").update(payload).eq("id", template.id);
        if (error) throw error;
      } else {
        if (payload.is_active) {
          await (supabase as any).from("outreach_email_templates")
            .update({ is_active: false }).eq("kind", kind).eq("variant", variant);
        }
        const { error } = await (supabase as any).from("outreach_email_templates").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach-templates"] }); toast.success("Saved"); onClose(); },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit — {meta.label} · {variantLabel}</DialogTitle>
          <DialogDescription>
            Merge tags: <code>{"{first name}"}</code> and <code>{"{surviveaccounting.com}"}</code> (campus landing page when available).
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="Subject"><Input value={form.subject ?? ""} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>
          <Field label="Body"><Textarea rows={12} className="font-mono text-xs" value={form.body ?? ""} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch checked={!!form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} id="active" />
              <Label htmlFor="active" className="text-xs">Active (used when this step fires)</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={!!form.is_locked} onCheckedChange={(v) => setForm({ ...form, is_locked: v })} id="lock" />
              <Label htmlFor="lock" className="text-xs">Locked (VAs cannot edit body when sending)</Label>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}



// ============================================================
// ADMIN SETTINGS PANEL
// ============================================================
function AdminSettingsPanel() {
  const [assignOpen, setAssignOpen] = useState(false);
  const { data: schools = [] } = useSchools();
  return (
    <div className="space-y-8">
      <Card className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">VA Campus Assignments</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Assign campuses to VAs so they only see their own list when sending outreach.
            </p>
          </div>
          <Button size="sm" onClick={() => setAssignOpen(true)}>
            Assign to VAs
          </Button>
        </div>
      </Card>

      <ScheduleWeekGrid />

      <VaCampusAssignmentsDialog open={assignOpen} onClose={() => setAssignOpen(false)} schools={schools} />
    </div>
  );
}
