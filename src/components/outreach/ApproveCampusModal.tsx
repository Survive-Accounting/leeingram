import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ExternalLink, Loader2, CheckCircle2, Circle, Info, AlertTriangle,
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
  colors_reviewed: boolean;
  use_school_colors: boolean | null;
  landing_page_reviewed: boolean;
  review_notes: string | null;
}

const FAMILIES: { key: string; label: string; textbook: string }[] = [
  { key: "intro_1", label: "Intro 1 — Financial Accounting Principles", textbook: "McGraw Hill — Financial Accounting (authors TBD)" },
  { key: "intro_2", label: "Intro 2 — Managerial Accounting Principles", textbook: "McGraw Hill — Managerial Accounting (authors TBD)" },
  { key: "intermediate_1", label: "Intermediate Accounting I", textbook: "Wiley — Intermediate Accounting, Kieso/Weygandt/Warfield" },
  { key: "intermediate_2", label: "Intermediate Accounting II", textbook: "Wiley — Intermediate Accounting, Kieso/Weygandt/Warfield" },
];

const FAMILY_STATUS_LABELS: Record<FamilyStatus, string> = {
  matches: "Matches Our Textbook",
  different: "Different Textbook",
  not_viewable: "Textbook Not Viewable",
  not_offered: "Not Offered / Not Found",
  not_checked: "Not Checked",
};

export default function ApproveCampusModal({
  school, onClose,
}: { school: SchoolLike | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuth();

  const [step, setStep] = useState("1");
  const [slug, setSlug] = useState("");
  const [codesStr, setCodesStr] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [textbookNotes, setTextbookNotes] = useState("");
  const [familyStatus, setFamilyStatus] = useState<Record<string, FamilyStatus>>({});
  const [useSchoolColors, setUseSchoolColors] = useState<boolean | null>(null);
  const [landingReviewed, setLandingReviewed] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    if (!school) return;
    setStep("1");
    setSlug(school.slug);
    setCodesStr((school.course_codes ?? []).join(", "));
    setReviewNotes(school.review_notes ?? "");
    setTextbookNotes(school.textbook_notes ?? "");
    setUseSchoolColors(school.use_school_colors);
    setLandingReviewed(school.landing_page_reviewed);
    const init: Record<string, FamilyStatus> = {};
    const existing = school.course_family_status_json ?? {};
    FAMILIES.forEach((f) => {
      const v = existing[f.key] as FamilyStatus | undefined;
      init[f.key] = v ?? "not_checked";
    });
    setFamilyStatus(init);
    setIframeKey((k) => k + 1);
  }, [school?.id]);

  const codesArray = useMemo(
    () => codesStr.split(",").map((s) => s.trim()).filter(Boolean),
    [codesStr]
  );

  // Step completion
  const step1Done = codesArray.length > 0 && slug.trim().length > 0;
  const step2Done = FAMILIES.every((f) => (familyStatus[f.key] ?? "not_checked") !== "not_checked");
  const step3Done = useSchoolColors !== null;
  const step4Done = landingReviewed;
  const canApprove = step1Done && step2Done && step3Done && step4Done;

  // Aggregate legacy textbook_status from family choices
  const aggregateTextbookStatus = (): TextbookStatus => {
    const vals = FAMILIES.map((f) => familyStatus[f.key] ?? "not_checked");
    if (vals.some((v) => v === "different")) return "different_textbook";
    if (vals.every((v) => v === "not_viewable" || v === "not_offered")) return "textbook_not_viewable";
    if (vals.some((v) => v === "matches")) return "same_textbook_confirmed";
    return "not_checked";
  };

  const previewBase = `${window.location.origin}/outreach/school/${slug || school?.slug || ""}`;
  const previewUrl = `${previewBase}?colors=${useSchoolColors === false ? "default" : "school"}`;

  const save = useMutation({
    mutationFn: async (mode: "save" | "approve") => {
      if (!school) return;
      const textbookStatus = aggregateTextbookStatus();
      const payload: any = {
        slug: slug.trim() || school.slug,
        course_codes_json: codesArray,
        review_notes: reviewNotes.trim() || null,
        course_codes_reviewed: step1Done,
        textbook_status: textbookStatus,
        textbook_notes: textbookNotes.trim() || null,
        course_family_status_json: familyStatus,
        colors_reviewed: useSchoolColors !== null,
        use_school_colors: useSchoolColors,
        landing_page_reviewed: landingReviewed,
      };
      if (mode === "approve") {
        if (textbookStatus === "different_textbook") {
          payload.approval_status = "needs_fix";
          payload.ready_for_outreach = false;
        } else {
          payload.approval_status = "approved";
          payload.approved_at = new Date().toISOString();
          payload.approved_by = user?.email ?? null;
          payload.ready_for_outreach = true;
        }
      } else if (school.approval_status === "not_reviewed") {
        payload.approval_status = "needs_review";
      }
      const { error } = await (supabase as any).from("campuses").update(payload).eq("id", school.id);
      if (error) throw error;
      return mode;
    },
    onSuccess: (mode) => {
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
      if (mode === "approve") {
        toast.success(aggregateTextbookStatus() === "different_textbook"
          ? "Saved — flagged Needs Fix"
          : "Campus approved & ready for outreach");
      } else {
        toast.success("Progress saved");
      }
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  if (!school) return null;

  const steps = [
    { id: "1", label: "Campus Details", done: step1Done },
    { id: "2", label: "Course/Textbook Match", done: step2Done },
    { id: "3", label: "Color Review", done: step3Done },
    { id: "4", label: "Landing Page Preview", done: step4Done },
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <Dialog open={!!school} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Approve Campus — {school.school_name}</DialogTitle>
            <DialogDescription>
              Quick guided review. Complete each step to unlock outreach.
            </DialogDescription>
          </DialogHeader>

          {/* Progress Checklist */}
          <div className="rounded-lg border bg-muted/30 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Approval Progress
              </p>
              <Badge variant={canApprove ? "default" : "secondary"} className={canApprove ? "bg-emerald-600" : ""}>
                {canApprove ? "Ready to Approve" : "Missing Required Steps"}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {steps.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStep(s.id)}
                  className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition ${
                    step === s.id ? "border-primary bg-background" : "border-transparent bg-background/60 hover:bg-background"
                  }`}
                >
                  {s.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                  )}
                  <span className="leading-tight">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Tabs value={step} onValueChange={setStep} className="mt-2">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="1">1. Details</TabsTrigger>
              <TabsTrigger value="2">2. Textbook</TabsTrigger>
              <TabsTrigger value="3">3. Colors</TabsTrigger>
              <TabsTrigger value="4">4. Preview</TabsTrigger>
            </TabsList>

            {/* STEP 1 */}
            <TabsContent value="1" className="space-y-4 pt-4">
              <div className="grid gap-2">
                <Label>School Name</Label>
                <Input value={school.school_name} disabled />
              </div>
              <div className="grid gap-2">
                <Label>Slug</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Course Codes (comma separated)</Label>
                <Input
                  value={codesStr}
                  onChange={(e) => setCodesStr(e.target.value)}
                  placeholder="ACCY 201, ACCY 202, ACCY 303, ACCY 304"
                />
                {codesArray.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {codesArray.map((c) => (
                      <Badge key={c} variant="outline" className="font-mono text-[11px]">
                        {c}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid gap-2">
                <Label>Internal Notes</Label>
                <Textarea rows={2} value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} />
              </div>
            </TabsContent>

            {/* STEP 2 */}
            <TabsContent value="2" className="space-y-3 pt-4">
              <p className="text-xs text-muted-foreground">
                Set the textbook-match status for each course family. Affects whether tutoring booking
                or a waitlist shows on that course's landing page.
              </p>
              <div className="space-y-2">
                {FAMILIES.map((f) => {
                  const v = (familyStatus[f.key] ?? "not_checked") as FamilyStatus;
                  return (
                    <div key={f.key} className="flex items-center gap-2 rounded-md border p-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium">{f.label}</span>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-3.5 w-3.5 shrink-0 cursor-help text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                              <p className="text-xs font-semibold mb-0.5">Our supported textbook:</p>
                              <p className="text-xs">{f.textbook}</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </div>
                      <Select
                        value={v}
                        onValueChange={(val) => setFamilyStatus((p) => ({ ...p, [f.key]: val as FamilyStatus }))}
                      >
                        <SelectTrigger className="h-8 w-[200px] text-xs">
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
                  );
                })}
              </div>
              {aggregateTextbookStatus() === "different_textbook" && (
                <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    At least one course uses a different textbook. Approving will flag this campus
                    <strong> Needs Fix</strong>. Affected courses will show "Join Waitlist" instead of booking.
                  </span>
                </div>
              )}
              <div className="grid gap-2">
                <Label>Textbook / course notes</Label>
                <Textarea
                  rows={2}
                  value={textbookNotes}
                  onChange={(e) => setTextbookNotes(e.target.value)}
                  placeholder="Which textbook? Anything weird about the course offering?"
                />
              </div>
            </TabsContent>

            {/* STEP 3 */}
            <TabsContent value="3" className="space-y-4 pt-4">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Primary", c: school.color_primary },
                  { label: "Secondary", c: school.color_secondary },
                  { label: "Accent", c: school.color_tertiary },
                ].map((s) => (
                  <div key={s.label} className="rounded-md border p-2 text-center">
                    <div
                      className="mb-1 h-10 w-full rounded"
                      style={{ background: s.c ?? "transparent", border: s.c ? "none" : "1px dashed hsl(var(--border))" }}
                    />
                    <p className="text-[11px] font-medium">{s.label}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{s.c ?? "—"}</p>
                  </div>
                ))}
              </div>

              <div
                className="rounded-lg border p-4"
                style={{
                  background: school.color_primary ?? "hsl(var(--card))",
                  color: "#fff",
                }}
              >
                <p className="text-xs uppercase tracking-wide opacity-80">Preview</p>
                <p className="mt-1 text-lg font-bold">{school.school_name}</p>
                <button
                  className="mt-2 rounded px-3 py-1 text-xs font-semibold"
                  style={{ background: school.color_secondary ?? "#CE1126", color: "#fff" }}
                >
                  Book Tutoring
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={useSchoolColors === true ? "default" : "outline"}
                  onClick={() => setUseSchoolColors(true)}
                >
                  Keep School Colors
                </Button>
                <Button
                  size="sm"
                  variant={useSchoolColors === false ? "default" : "outline"}
                  onClick={() => setUseSchoolColors(false)}
                >
                  Revert to Default Survive Colors
                </Button>
              </div>
              {useSchoolColors !== null && (
                <p className="text-xs text-emerald-700">
                  ✓ Color choice: {useSchoolColors ? "School colors" : "Default Survive colors"}
                </p>
              )}
            </TabsContent>

            {/* STEP 4 */}
            <TabsContent value="4" className="space-y-3 pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Preview shows the current color choice ({useSchoolColors === false ? "default" : "school"}).
                </p>
                <a href={previewUrl} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" /> Open full page
                  </Button>
                </a>
              </div>
              <div className="overflow-hidden rounded-lg border bg-muted">
                <iframe
                  key={iframeKey}
                  src={previewUrl}
                  title="Landing preview"
                  className="h-[480px] w-full bg-white"
                />
              </div>
              <div className="flex items-start gap-2 rounded-md border bg-muted/40 p-2">
                <Checkbox
                  id="lp-reviewed"
                  checked={landingReviewed}
                  onCheckedChange={(v) => setLandingReviewed(!!v)}
                />
                <Label htmlFor="lp-reviewed" className="font-normal leading-tight">
                  I reviewed the landing page and it looks ready.
                </Label>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate("save")}>
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Progress
            </Button>
            <Button
              disabled={!canApprove || save.isPending}
              onClick={() => save.mutate("approve")}
              title={!canApprove ? "Complete all 4 steps to approve" : ""}
            >
              {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {aggregateTextbookStatus() === "different_textbook" ? "Save as Needs Fix" : "Approve Campus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
