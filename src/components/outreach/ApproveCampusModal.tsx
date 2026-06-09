import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  ExternalLink, Loader2, CheckCircle2, Circle, Info, AlertTriangle, BookOpen, FileText, Store, Save, Search, Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

type ApprovalStatus = "not_reviewed" | "needs_review" | "approved" | "needs_fix";
type TextbookStatus = "same_textbook_confirmed" | "different_textbook" | "textbook_not_viewable" | "not_checked";
type FamilyStatus = "matches" | "different" | "not_viewable" | "not_offered" | "not_checked";

interface SchoolLike {
  id: string;
  school_name: string;
  slug: string;
  course_codes: string[];
  color_primary?: string | null;
  color_secondary?: string | null;
  color_tertiary?: string | null;
  approval_status: ApprovalStatus;
  course_codes_reviewed: boolean;
  course_code_notes: string | null;
  textbook_status: TextbookStatus;
  textbook_notes: string | null;
  course_family_status_json?: Record<string, string>;
  course_family_codes_json?: Record<string, string>;
  course_family_titles_json?: Record<string, string>;
  colors_reviewed: boolean;
  use_school_colors: boolean | null;
  landing_page_reviewed: boolean;
  review_notes: string | null;
}

const FAMILIES: { key: string; label: string; shortLabel: string; textbook: string; sampleCode: string; sampleTitle: string }[] = [
  { key: "intro_1", label: "Intro 1 — Financial Accounting Principles", shortLabel: "Intro 1", textbook: "McGraw Hill — Financial and Managerial Accounting (Wild/Shaw)", sampleCode: "ACCY 201", sampleTitle: "Principles of Financial Accounting" },
  { key: "intro_2", label: "Intro 2 — Managerial Accounting Principles", shortLabel: "Intro 2", textbook: "McGraw Hill — Financial and Managerial Accounting (Wild/Shaw)", sampleCode: "ACCY 202", sampleTitle: "Principles of Managerial Accounting" },
  { key: "intermediate_1", label: "Intermediate Accounting I", shortLabel: "IA1", textbook: "Wiley — Intermediate Accounting, Kieso/Weygandt/Warfield", sampleCode: "ACCY 303", sampleTitle: "Intermediate Accounting I" },
  { key: "intermediate_2", label: "Intermediate Accounting II", shortLabel: "IA2", textbook: "Wiley — Intermediate Accounting, Kieso/Weygandt/Warfield", sampleCode: "ACCY 304", sampleTitle: "Intermediate Accounting II" },
];

const FAMILY_STATUS_LABELS: Record<FamilyStatus, string> = {
  matches: "Matches Our Textbook",
  different: "Different Textbook",
  not_viewable: "Textbook Not Viewable",
  not_offered: "Not Offered",
  not_checked: "Not Checked",
};

const STATUS_BADGE: Record<FamilyStatus, string> = {
  matches: "bg-emerald-600 text-white",
  different: "bg-red-600 text-white",
  not_viewable: "bg-amber-500 text-white",
  not_offered: "bg-muted text-muted-foreground",
  not_checked: "bg-muted text-muted-foreground",
};

function googleUrl(q: string) {
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

function openExternal(url: string) {
  // Copy the search URL to clipboard so the user can paste it into a fresh
  // top-level browser tab — sidesteps ERR_BLOCKED_BY_RESPONSE that Google
  // returns when the link is opened from inside the preview iframe.
  const fallbackCopy = () => {
    try {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  };
  const done = () => toast.success("Link copied — paste into a new tab");
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(url).then(done).catch(() => {
      if (fallbackCopy()) done();
      else toast.error("Couldn't copy link");
    });
  } else if (fallbackCopy()) {
    done();
  } else {
    toast.error("Couldn't copy link");
  }
}

export default function ApproveCampusModal({
  school, onClose,
}: { school: SchoolLike | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuth();

  const [step, setStep] = useState("1");
  const [familyCodes, setFamilyCodes] = useState<Record<string, string>>({});
  const [familyTitles, setFamilyTitles] = useState<Record<string, string>>({});
  const [familyStatus, setFamilyStatus] = useState<Record<string, FamilyStatus>>({});
  const [useSchoolColors, setUseSchoolColors] = useState<boolean>(true);
  const [landingReviewed, setLandingReviewed] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [autoSaving, setAutoSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!school) return;
    setStep("1");
    const existingCodes = school.course_family_codes_json ?? {};
    const existingTitles = school.course_family_titles_json ?? {};
    const initCodes: Record<string, string> = {};
    const initTitles: Record<string, string> = {};
    FAMILIES.forEach((f) => {
      initCodes[f.key] = existingCodes[f.key] ?? "";
      initTitles[f.key] = existingTitles[f.key] ?? "";
    });
    setFamilyCodes(initCodes);
    setFamilyTitles(initTitles);

    const existing = school.course_family_status_json ?? {};
    const init: Record<string, FamilyStatus> = {};
    FAMILIES.forEach((f) => {
      const v = existing[f.key] as FamilyStatus | undefined;
      init[f.key] = v ?? "not_checked";
    });
    setFamilyStatus(init);
    setUseSchoolColors(school.use_school_colors ?? true);
    setLandingReviewed(school.landing_page_reviewed);
    setIframeKey((k) => k + 1);
    setLastSavedAt(null);
  }, [school?.id]);

  const codesArray = useMemo(
    () => Object.values(familyCodes).map((s) => s.trim()).filter(Boolean),
    [familyCodes]
  );

  const hasAtLeastOneMatch = FAMILIES.some((f) => (familyStatus[f.key] ?? "not_checked") === "matches");
  const step1Done = codesArray.length > 0;
  const step2Done = FAMILIES.every((f) => (familyStatus[f.key] ?? "not_checked") !== "not_checked") && hasAtLeastOneMatch;
  const canApprove = step1Done && step2Done;

  const aggregateTextbookStatus = (status: Record<string, FamilyStatus>): TextbookStatus => {
    const vals = FAMILIES.map((f) => status[f.key] ?? "not_checked");
    if (vals.some((v) => v === "different")) return "different_textbook";
    if (vals.every((v) => v === "not_viewable" || v === "not_offered")) return "textbook_not_viewable";
    if (vals.some((v) => v === "matches")) return "same_textbook_confirmed";
    return "not_checked";
  };

  const previewUrl = useMemo(() => {
    const base = `${window.location.origin}/outreach/school/${school?.slug ?? ""}`;
    return useSchoolColors ? base : `${base}?colors=default`;
  }, [school?.slug, useSchoolColors]);

  // ============ Autosave ============
  const writePatch = async (patch: Record<string, any>) => {
    if (!school) return;
    setAutoSaving(true);
    try {
      const { error } = await (supabase as any).from("campuses").update(patch).eq("id", school.id);
      if (error) throw error;
      setLastSavedAt(Date.now());
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Auto-save failed");
    } finally {
      setAutoSaving(false);
    }
  };

  const debouncedSaveCourseDetails = (codes: Record<string, string>, titles: Record<string, string>) => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      const codesArr = Object.values(codes).map((s) => s.trim()).filter(Boolean);
      writePatch({
        course_family_codes_json: codes,
        course_family_titles_json: titles,
        course_codes_json: codesArr,
        course_codes_reviewed: codesArr.length > 0,
      });
    }, 700);
  };

  const updateFamilyCode = (key: string, val: string) => {
    setFamilyCodes((prev) => {
      const next = { ...prev, [key]: val };
      debouncedSaveCourseDetails(next, familyTitles);
      return next;
    });
  };

  const updateFamilyTitle = (key: string, val: string) => {
    setFamilyTitles((prev) => {
      const next = { ...prev, [key]: val };
      debouncedSaveCourseDetails(familyCodes, next);
      return next;
    });
  };

  const updateFamilyStatus = (key: string, val: FamilyStatus) => {
    setFamilyStatus((prev) => {
      const next = { ...prev, [key]: val };
      writePatch({
        course_family_status_json: next,
        textbook_status: aggregateTextbookStatus(next),
      });
      return next;
    });
  };

  const setColorChoice = (use: boolean) => {
    setUseSchoolColors(use);
    setIframeKey((k) => k + 1);
    writePatch({ use_school_colors: use, colors_reviewed: true });
  };

  const toggleLandingReviewed = (v: boolean) => {
    setLandingReviewed(v);
    writePatch({ landing_page_reviewed: v });
  };

  const approve = useMutation({
    mutationFn: async () => {
      if (!school) return;
      const textbookStatus = aggregateTextbookStatus(familyStatus);
      const payload: any = {
        course_family_codes_json: familyCodes,
        course_family_titles_json: familyTitles,
        course_codes_json: codesArray,
        course_codes_reviewed: true,
        course_family_status_json: familyStatus,
        textbook_status: textbookStatus,
        use_school_colors: useSchoolColors,
        colors_reviewed: true,
        landing_page_reviewed: true,
      };
      if (textbookStatus === "different_textbook") {
        payload.approval_status = "needs_fix";
        payload.ready_for_outreach = false;
      } else {
        payload.approval_status = "approved";
        payload.approved_at = new Date().toISOString();
        payload.approved_by = user?.email ?? null;
        payload.ready_for_outreach = true;
      }
      const { error } = await (supabase as any).from("campuses").update(payload).eq("id", school.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
      const t = aggregateTextbookStatus(familyStatus);
      toast.success(t === "different_textbook" ? "Saved — flagged Needs Fix" : "Campus approved & ready for outreach");
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  if (!school) return null;

  const steps = [
    { id: "1", label: "Course Details", done: step1Done },
    { id: "2", label: "Textbook Research", done: step2Done },
    { id: "3", label: "Approval", done: canApprove },
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <Dialog open={!!school} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-4xl max-h-[94vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-3">
              <span>Approve Campus — {school.school_name}</span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-xs font-normal text-muted-foreground">
                  {autoSaving ? (
                    <><Loader2 className="h-3 w-3 animate-spin" /> Saving…</>
                  ) : lastSavedAt ? (
                    <><Save className="h-3 w-3 text-emerald-600" /> Auto-saved</>
                  ) : null}
                </span>
              </div>
            </DialogTitle>
            <DialogDescription>
              Course Details → Textbook Match → Approve. Changes save automatically.
            </DialogDescription>
          </DialogHeader>




          {/* Single Stepper */}
          <div className="flex items-center gap-1 rounded-lg border bg-muted/30 p-2">
            {steps.map((s, i) => {
              const isCurrent = step === s.id;
              const isDone = s.done && !isCurrent;
              return (
                <div key={s.id} className="flex flex-1 items-center gap-1">
                  <button
                    onClick={() => setStep(s.id)}
                    className={`flex flex-1 items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition ${
                      isCurrent
                        ? "bg-background border border-primary shadow-sm font-semibold text-foreground"
                        : isDone
                        ? "text-emerald-700 hover:bg-background/60"
                        : "text-muted-foreground hover:bg-background/60"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold ${
                          isCurrent ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"
                        }`}
                      >
                        {s.id}
                      </span>
                    )}
                    <span className="leading-tight">{s.label}</span>
                  </button>
                  {i < steps.length - 1 && (
                    <span className="h-px w-3 shrink-0 bg-border" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Research Tools — hero CTA */}
          <div className="mt-8 mb-2 flex justify-center">
            <div className="relative inline-block">
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-2 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600 opacity-60 blur-xl animate-pulse"
              />
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    className="relative h-11 rounded-full px-7 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 via-red-500 to-rose-600 shadow-[0_0_24px_-4px_rgba(244,63,94,0.65),0_0_48px_-12px_rgba(249,115,22,0.55)] hover:brightness-110 hover:scale-[1.02] transition border-0"
                  >
                    <Sparkles className="h-4 w-4 drop-shadow" />
                    Research Tools
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[380px] sm:w-[420px] overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle className="text-base">🔍 Research Tools</SheetTitle>
                    <p className="text-xs text-muted-foreground font-normal">
                      Quick Google searches for {school.school_name}. Opens in new tabs.
                    </p>
                  </SheetHeader>
                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                        Campus-wide
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {[
                          { emoji: "📚", label: "Course Catalog", q: `${school.school_name} course catalog accounting` },
                          { emoji: "🎓", label: "Accounting Degree Plan", q: `${school.school_name} accounting degree plan` },
                          { emoji: "🧾", label: "Accounting Courses", q: `${school.school_name} accounting courses` },
                          { emoji: "📖", label: "Undergraduate Catalog", q: `${school.school_name} undergraduate catalog accounting` },
                          { emoji: "🏫", label: "Accounting Department", q: `${school.school_name} accounting department` },
                          { emoji: "📋", label: "Accounting Curriculum", q: `${school.school_name} accounting curriculum` },
                          { emoji: "🛒", label: "Bookstore", q: `${school.school_name} bookstore accounting` },
                        ].map((b) => (
                          <Button
                            key={b.label}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full justify-start h-8 text-xs gap-2 font-normal"
                            onClick={() => openExternal(googleUrl(b.q))}
                          >
                            <span>{b.emoji}</span> {b.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {FAMILIES.some((f) => (familyCodes[f.key] ?? "").trim()) && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                          Per-Course
                        </p>
                        <div className="space-y-2">
                          {FAMILIES.map((f) => {
                            const code = (familyCodes[f.key] ?? "").trim();
                            if (!code) return null;
                            return (
                              <div key={f.key} className="rounded-md border bg-background/60 p-2 space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-medium">{f.shortLabel}</span>
                                  <Badge variant="outline" className="font-mono text-[10px]">{code}</Badge>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} ${code} textbook`))}>
                                    🔍 Textbook
                                  </Button>
                                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} ${code} syllabus`))}>
                                    🔍 Syllabus
                                  </Button>
                                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} bookstore ${code}`))}>
                                    🔍 Bookstore
                                  </Button>
                                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} ${code}`))}>
                                    🔍 Google
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          <Tabs value={step} onValueChange={setStep} className="mt-2">



            {/* STEP 1 — Course Details */}
            <TabsContent value="1" className="space-y-4 pt-4">
              <div className="overflow-hidden rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left font-medium px-3 py-2 w-[34%]">Course Family</th>
                      <th className="text-left font-medium px-3 py-2 w-[22%]">Course Code</th>
                      <th className="text-left font-medium px-3 py-2">Course Title</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {FAMILIES.map((f) => (
                      <tr key={f.key}>
                        <td className="px-3 py-2">{f.label}</td>
                        <td className="px-3 py-2">
                          <Input
                            value={familyCodes[f.key] ?? ""}
                            onChange={(e) => updateFamilyCode(f.key, e.target.value)}
                            placeholder={`e.g. ${f.sampleCode}`}
                            className="h-8"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            value={familyTitles[f.key] ?? ""}
                            onChange={(e) => updateFamilyTitle(f.key, e.target.value)}
                            placeholder={`e.g. ${f.sampleTitle}`}
                            className="h-8"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  {autoSaving ? (
                    <><Loader2 className="h-3 w-3 animate-spin" /> Saving…</>
                  ) : lastSavedAt ? (
                    <><CheckCircle2 className="h-3 w-3 text-emerald-600" /> Saved</>
                  ) : (
                    <>Auto-saves as you type</>
                  )}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" disabled>Previous</Button>
                  <Button onClick={() => setStep("2")}>Next Step</Button>
                </div>
              </div>
            </TabsContent>


            {/* STEP 2 — Textbook Research */}
            <TabsContent value="2" className="space-y-3 pt-4">
              <p className="text-xs text-muted-foreground">
                Research each course's textbook. Use the quick-search buttons, then set status.
              </p>
              <div className="space-y-2">
                {FAMILIES.map((f) => {
                  const v = (familyStatus[f.key] ?? "not_checked") as FamilyStatus;
                  const code = (familyCodes[f.key] ?? "").trim();
                  const searchTerm = code || f.shortLabel;
                  return (
                    <div key={f.key} className="rounded-md border p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-sm font-medium truncate">{f.label}</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-3.5 w-3.5 shrink-0 cursor-help text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-xs font-semibold mb-0.5">Our supported textbook:</p>
                              <p className="text-xs">{f.textbook}</p>
                            </TooltipContent>
                          </Tooltip>
                          {code && (
                            <Badge variant="outline" className="font-mono text-[10px]">{code}</Badge>
                          )}
                        </div>
                        <Select value={v} onValueChange={(val) => updateFamilyStatus(f.key, val as FamilyStatus)}>
                          <SelectTrigger className={`h-8 w-[200px] text-xs ${v !== "not_checked" ? STATUS_BADGE[v] + " border-0" : ""}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(Object.keys(FAMILY_STATUS_LABELS) as FamilyStatus[]).map((k) => (
                              <SelectItem key={k} value={k} className="text-xs">
                                {FAMILY_STATUS_LABELS[k]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} ${searchTerm} textbook`))}>
                          <BookOpen className="h-3 w-3" /> Textbook Search
                        </Button>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} ${searchTerm} syllabus`))}>
                          <FileText className="h-3 w-3" /> Syllabus Search
                        </Button>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} bookstore ${searchTerm}`))}>
                          <Store className="h-3 w-3" /> Bookstore Search
                        </Button>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openExternal(googleUrl(`${school.school_name} ${searchTerm}`))}>
                          🔍 Google
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {aggregateTextbookStatus(familyStatus) === "different_textbook" && (
                <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    At least one course uses a different textbook. Approving will flag this campus
                    <strong> Needs Fix</strong>. Affected courses will show "Join Waitlist" instead of booking.
                  </span>
                </div>
              )}
            </TabsContent>

            {/* STEP 3 — Approval Summary */}
            <TabsContent value="3" className="space-y-3 pt-4">
              <p className="text-xs text-muted-foreground">Review your decisions, then approve.</p>
              <div className="rounded-lg border divide-y">
                {FAMILIES.map((f) => {
                  const v = (familyStatus[f.key] ?? "not_checked") as FamilyStatus;
                  const code = (familyCodes[f.key] ?? "").trim();
                  return (
                    <div key={f.key} className="flex items-center justify-between gap-3 p-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-medium">{f.shortLabel}</span>
                        {code ? (
                          <Badge variant="outline" className="font-mono text-[10px]">{code}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">no code</span>
                        )}
                      </div>
                      <Badge className={`text-[11px] ${STATUS_BADGE[v]}`}>
                        {FAMILY_STATUS_LABELS[v]}
                      </Badge>
                    </div>
                  );
                })}
              </div>
              {!canApprove && (
                <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Complete all steps before approving: at least one course code and all families researched (with at least one match).
                  </span>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={onClose}>Close</Button>
            <Button
              disabled={!canApprove || approve.isPending}
              onClick={() => approve.mutate()}
              title={!canApprove ? "Complete all 4 steps to approve" : ""}
            >
              {approve.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {aggregateTextbookStatus(familyStatus) === "different_textbook" ? "Save as Needs Fix" : "Approve Campus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
