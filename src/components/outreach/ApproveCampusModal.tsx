import { useEffect, useState } from "react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ExternalLink, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

type ApprovalStatus = "not_reviewed" | "needs_review" | "approved" | "needs_fix";
type TextbookStatus = "same_textbook_confirmed" | "different_textbook" | "textbook_not_viewable" | "not_checked";

interface SchoolLike {
  id: string;
  school_name: string;
  slug: string;
  course_codes: string[];
  approval_status: ApprovalStatus;
  course_codes_reviewed: boolean;
  course_code_notes: string | null;
  textbook_status: TextbookStatus;
  textbook_notes: string | null;
  colors_reviewed: boolean;
  use_school_colors: boolean | null;
  landing_page_reviewed: boolean;
  review_notes: string | null;
}

export default function ApproveCampusModal({
  school, onClose,
}: { school: SchoolLike | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuth();

  const [slug, setSlug] = useState("");
  const [codesStr, setCodesStr] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [codeNotes, setCodeNotes] = useState("");
  const [textbookStatus, setTextbookStatus] = useState<TextbookStatus>("not_checked");
  const [textbookNotes, setTextbookNotes] = useState("");
  const [codesReviewed, setCodesReviewed] = useState(false);
  const [landingReviewed, setLandingReviewed] = useState(false);
  const [useSchoolColors, setUseSchoolColors] = useState<boolean | null>(null);

  useEffect(() => {
    if (!school) return;
    setSlug(school.slug);
    setCodesStr((school.course_codes ?? []).join(", "));
    setReviewNotes(school.review_notes ?? "");
    setCodeNotes(school.course_code_notes ?? "");
    setTextbookStatus(school.textbook_status);
    setTextbookNotes(school.textbook_notes ?? "");
    setCodesReviewed(school.course_codes_reviewed);
    setLandingReviewed(school.landing_page_reviewed);
    setUseSchoolColors(school.use_school_colors);
  }, [school?.id]);

  const previewBase = `${window.location.origin}/outreach/school/${slug || school?.slug || ""}`;

  const codesArray = codesStr.split(",").map((s) => s.trim()).filter(Boolean);

  const textbookOk = textbookStatus === "same_textbook_confirmed" || textbookStatus === "textbook_not_viewable";
  const textbookNotesRequired = textbookStatus === "different_textbook";
  const textbookNotesOk = !textbookNotesRequired || textbookNotes.trim().length > 0;
  const colorsChosen = useSchoolColors !== null;
  const canApprove =
    codesReviewed && landingReviewed && textbookOk && colorsChosen && textbookNotesOk;

  function basePayload() {
    return {
      slug: slug.trim() || school!.slug,
      course_codes_json: codesArray,
      review_notes: reviewNotes.trim() || null,
      course_codes_reviewed: codesReviewed,
      course_code_notes: codeNotes.trim() || null,
      textbook_status: textbookStatus,
      textbook_notes: textbookNotes.trim() || null,
      colors_reviewed: useSchoolColors !== null,
      use_school_colors: useSchoolColors,
      landing_page_reviewed: landingReviewed,
    };
  }

  const save = useMutation({
    mutationFn: async (mode: "save" | "approve") => {
      if (!school) return;
      const payload: any = basePayload();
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
        toast.success(textbookStatus === "different_textbook"
          ? "Saved as Needs Fix"
          : "Campus approved");
      } else {
        toast.success("Progress saved");
      }
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  return (
    <Dialog open={!!school} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Approve Campus — {school?.school_name}</DialogTitle>
          <DialogDescription>
            Review the campus data, landing page, and textbook alignment before unlocking outreach.
          </DialogDescription>
        </DialogHeader>

        {!school ? null : (
          <div className="space-y-6">
            {/* Campus Details */}
            <section className="space-y-3">
              <h3 className="text-sm font-semibold">Campus Details</h3>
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
                  placeholder="e.g. ACCY 201, ACCY 202, ACCY 303, ACCY 304"
                />
              </div>
              <div className="grid gap-2">
                <Label>Landing Page URL</Label>
                <a
                  href={previewBase}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 text-sm text-primary underline"
                >
                  {previewBase} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="grid gap-2">
                <Label>Internal Notes</Label>
                <Textarea
                  rows={2}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Anything King should remember about this campus"
                />
              </div>
            </section>

            {/* Landing Page Preview & Colors */}
            <section className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">Landing Page Preview</h3>
              <div className="flex flex-wrap gap-2">
                <a href={`${previewBase}?colors=school`} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" /> Preview with School Colors
                  </Button>
                </a>
                <a href={`${previewBase}?colors=default`} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" /> Preview with Default Survive Colors
                  </Button>
                </a>
              </div>
              <div className="grid gap-2">
                <Label>Use School Colors?</Label>
                <RadioGroup
                  value={useSchoolColors === null ? "" : useSchoolColors ? "yes" : "no"}
                  onValueChange={(v) => setUseSchoolColors(v === "yes" ? true : v === "no" ? false : null)}
                  className="flex gap-4"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="yes" id="uc-yes" />
                    <Label htmlFor="uc-yes" className="font-normal">Yes — use school colors</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="no" id="uc-no" />
                    <Label htmlFor="uc-no" className="font-normal">No — use default colors</Label>
                  </div>
                </RadioGroup>
              </div>
            </section>

            {/* Course Code Review */}
            <section className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">Course Code Review</h3>
              <div className="flex items-start gap-2">
                <Checkbox
                  id="codes-reviewed"
                  checked={codesReviewed}
                  onCheckedChange={(v) => setCodesReviewed(!!v)}
                />
                <Label htmlFor="codes-reviewed" className="font-normal leading-tight">
                  I reviewed the course codes and they appear accurate.
                </Label>
              </div>
              <div className="grid gap-2">
                <Label>Course code notes (optional)</Label>
                <Textarea rows={2} value={codeNotes} onChange={(e) => setCodeNotes(e.target.value)} />
              </div>
            </section>

            {/* Textbook Review */}
            <section className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">Textbook Review</h3>
              <div className="grid gap-2">
                <Label>Textbook status</Label>
                <Select value={textbookStatus} onValueChange={(v) => setTextbookStatus(v as TextbookStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="same_textbook_confirmed">Same Textbook Confirmed</SelectItem>
                    <SelectItem value="different_textbook">Different Textbook</SelectItem>
                    <SelectItem value="textbook_not_viewable">Textbook Not Viewable</SelectItem>
                    <SelectItem value="not_checked">Not Checked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>
                  Textbook notes{textbookNotesRequired ? " (required)" : " (optional)"}
                </Label>
                <Textarea
                  rows={2}
                  value={textbookNotes}
                  onChange={(e) => setTextbookNotes(e.target.value)}
                  placeholder={textbookNotesRequired ? "Which textbook? How does it differ?" : ""}
                />
              </div>
              {textbookStatus === "different_textbook" && (
                <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Different textbook detected. Review content alignment before outreach. This campus
                    will be flagged <strong>Needs Fix</strong> and excluded from Ready to Send.
                  </span>
                </div>
              )}
              {textbookStatus === "not_checked" && (
                <p className="text-xs text-muted-foreground">
                  Pick a textbook status before this campus can be approved.
                </p>
              )}
            </section>

            {/* Landing Page Review */}
            <section className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-semibold">Landing Page Review</h3>
              <div className="flex items-start gap-2">
                <Checkbox
                  id="lp-reviewed"
                  checked={landingReviewed}
                  onCheckedChange={(v) => setLandingReviewed(!!v)}
                />
                <Label htmlFor="lp-reviewed" className="font-normal leading-tight">
                  I reviewed the landing page and it looks ready.
                </Label>
              </div>
            </section>

            {/* Checklist summary */}
            <section className="rounded-md border bg-muted/30 p-3 text-xs">
              <p className="mb-2 font-semibold">Approval checklist</p>
              <ul className="space-y-1">
                <ChecklistItem ok={codesReviewed} label="Course codes reviewed" />
                <ChecklistItem ok={landingReviewed} label="Landing page reviewed" />
                <ChecklistItem ok={textbookOk && textbookNotesOk} label="Textbook status valid" />
                <ChecklistItem ok={colorsChosen} label="Color choice made" />
              </ul>
            </section>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate("save")}>
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save Progress
          </Button>
          <Button
            disabled={!canApprove || save.isPending}
            onClick={() => save.mutate("approve")}
            title={!canApprove ? "Complete the checklist to approve" : ""}
          >
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {textbookStatus === "different_textbook" ? "Save as Needs Fix" : "Approve Campus"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChecklistItem({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-2 ${ok ? "text-emerald-700" : "text-muted-foreground"}`}>
      <span className={`inline-block h-2 w-2 rounded-full ${ok ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
      {label}
    </li>
  );
}
