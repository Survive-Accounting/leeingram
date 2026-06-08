// Campus Pages panel — manages campus_landing_pages rows.
// Lives in /outreach as a tab. Lets King generate, preview, edit, and approve pages.

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { ExternalLink, Pencil, Check, Plus, Loader2, Palette, X } from "lucide-react";
import { toast } from "sonner";
import {
  buildSchoolPalette,
  DEFAULT_PALETTE,
  colorReport,
  type SchoolPalette,
} from "@/lib/schoolColorSafety";
import { CourseCodesStrip } from "@/pages/CampusTemplatePage";

type PageStatus = "needs_review" | "approved";

interface CampusPage {
  id: string;
  slug: string;
  school_name: string;
  course_codes: string[];
  mascot: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  booking_link: string | null;
  notes: string | null;
  status: PageStatus;
  use_school_colors: boolean;
  color_review_status: "pending" | "approved" | "rejected";
  fallback_to_default_colors: boolean;
  created_at: string;
  updated_at: string;
}

const STATUS_COLOR: Record<PageStatus, string> = {
  needs_review: "bg-amber-500/15 text-amber-700 border-amber-500/30",
  approved: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
};
const STATUS_LABEL: Record<PageStatus, string> = {
  needs_review: "Needs Review",
  approved: "Approved",
};

const COLOR_STATUS_COLOR: Record<CampusPage["color_review_status"], string> = {
  pending: "bg-muted text-muted-foreground border-muted-foreground/30",
  approved: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
  rejected: "bg-rose-500/15 text-rose-700 border-rose-500/30",
};
const COLOR_STATUS_LABEL: Record<CampusPage["color_review_status"], string> = {
  pending: "Colors: Pending",
  approved: "Colors: Approved",
  rejected: "Colors: Rejected",
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function parseCodes(input: string): string[] {
  return input
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function usePages() {
  return useQuery({
    queryKey: ["campus-landing-pages"],
    queryFn: async (): Promise<CampusPage[]> => {
      const { data, error } = await (supabase as any)
        .from("campus_landing_pages")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export default function CampusPagesPanel() {
  const { data: pages = [], isLoading, refetch } = usePages();
  const qc = useQueryClient();
  const [generateOpen, setGenerateOpen] = useState(false);
  const [editPage, setEditPage] = useState<CampusPage | null>(null);
  const [reviewPage, setReviewPage] = useState<CampusPage | null>(null);

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("campus_landing_pages")
        .update({ status: "approved" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Page approved");
      qc.invalidateQueries({ queryKey: ["campus-landing-pages"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to approve"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Campus Pages</h2>
          <p className="text-sm text-muted-foreground">
            Generate, preview, and approve school landing pages. Template lives at{" "}
            <a href="/template" target="_blank" rel="noopener noreferrer" className="underline">
              /template
            </a>
            .
          </p>
        </div>
        <Button onClick={() => setGenerateOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" />
          Generate Page
        </Button>
      </div>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-8 flex items-center justify-center text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading…
          </div>
        ) : pages.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No campus pages yet. Click <strong>Generate Page</strong> to create the first one.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="text-left px-3 py-2">School Name</th>
                <th className="text-left px-3 py-2">Slug</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Course Codes</th>
                <th className="text-left px-3 py-2">Preview</th>
                <th className="text-left px-3 py-2">Last Updated</th>
                <th className="text-right px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="px-3 py-2 font-medium">{p.school_name}</td>
                  <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{p.slug}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-col gap-1">
                      <Badge variant="outline" className={STATUS_COLOR[p.status]}>
                        {STATUS_LABEL[p.status]}
                      </Badge>
                      <Badge variant="outline" className={COLOR_STATUS_COLOR[p.color_review_status]}>
                        {COLOR_STATUS_LABEL[p.color_review_status]}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {p.course_codes?.length ? p.course_codes.join(", ") : "—"}
                  </td>
                  <td className="px-3 py-2">
                    <a
                      href={`/school/${p.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs underline"
                    >
                      /school/{p.slug} <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {new Date(p.updated_at).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => window.open(`/school/${p.slug}`, "_blank")}
                      >
                        Preview
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditPage(p)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" />
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setReviewPage(p)}>
                        <Palette className="h-3.5 w-3.5 mr-1" />
                        Review Colors
                      </Button>
                      {p.status !== "approved" && (
                        <Button
                          size="sm"
                          onClick={() => approve.mutate(p.id)}
                          disabled={approve.isPending}
                        >
                          <Check className="h-3.5 w-3.5 mr-1" />
                          Approve
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <GeneratePageModal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        onCreated={() => {
          setGenerateOpen(false);
          refetch();
        }}
      />

      {editPage && (
        <EditPageModal
          page={editPage}
          onClose={() => setEditPage(null)}
          onSaved={() => {
            setEditPage(null);
            refetch();
          }}
        />
      )}

      {reviewPage && (
        <ReviewColorsModal
          page={reviewPage}
          onClose={() => setReviewPage(null)}
          onSaved={() => {
            setReviewPage(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}

// ============================================================
// GENERATE MODAL
// ============================================================
function GeneratePageModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [schoolName, setSchoolName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [courseCodesText, setCourseCodesText] = useState("ACCY 201\nACCY 202\nACCY 303\nACCY 304");
  const [mascot, setMascot] = useState("");
  const [primary, setPrimary] = useState("");
  const [secondary, setSecondary] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveSlug = useMemo(
    () => (slugTouched ? slug : slugify(schoolName)),
    [slug, slugTouched, schoolName],
  );

  const reset = () => {
    setSchoolName("");
    setSlug("");
    setSlugTouched(false);
    setCourseCodesText("ACCY 201\nACCY 202\nACCY 303\nACCY 304");
    setMascot("");
    setPrimary("");
    setSecondary("");
    setNotes("");
  };

  const submit = async () => {
    if (!schoolName.trim()) {
      toast.error("School name is required");
      return;
    }
    if (!effectiveSlug) {
      toast.error("Slug is required");
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await (supabase as any)
        .from("campus_landing_pages")
        .insert({
          school_name: schoolName.trim(),
          slug: effectiveSlug,
          course_codes: parseCodes(courseCodesText),
          mascot: mascot.trim() || null,
          primary_color: primary.trim() || null,
          secondary_color: secondary.trim() || null,
          notes: notes.trim() || null,
          status: "needs_review",
        });
      if (error) throw error;
      toast.success(`Created /school/${effectiveSlug}`);
      reset();
      onCreated();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to create page");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Generate Campus Page</DialogTitle>
          <DialogDescription>
            Creates a new page at <code>/school/[slug]</code> using the master template.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label>School Name</Label>
            <Input
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="University of Mississippi"
            />
          </div>
          <div>
            <Label>Slug</Label>
            <Input
              value={effectiveSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="ole-miss"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Page will live at <code>/school/{effectiveSlug || "…"}</code>
            </p>
          </div>
          <div>
            <Label>Course Codes</Label>
            <Textarea
              rows={4}
              value={courseCodesText}
              onChange={(e) => setCourseCodesText(e.target.value)}
              placeholder="ACCY 201&#10;ACCY 202"
            />
            <p className="text-xs text-muted-foreground mt-1">
              One per line, or comma-separated.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mascot</Label>
              <Input value={mascot} onChange={(e) => setMascot(e.target.value)} placeholder="Rebels" />
            </div>
            <div>
              <Label>Primary Color</Label>
              <Input value={primary} onChange={(e) => setPrimary(e.target.value)} placeholder="#CE1126" />
            </div>
          </div>
          <div>
            <Label>Secondary Color</Label>
            <Input value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="#14213D" />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
            Generate Campus Page
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// EDIT MODAL
// ============================================================
function EditPageModal({
  page,
  onClose,
  onSaved,
}: {
  page: CampusPage;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [schoolName, setSchoolName] = useState(page.school_name);
  const [slug, setSlug] = useState(page.slug);
  const [courseCodesText, setCourseCodesText] = useState((page.course_codes ?? []).join("\n"));
  const [mascot, setMascot] = useState(page.mascot ?? "");
  const [primary, setPrimary] = useState(page.primary_color ?? "");
  const [secondary, setSecondary] = useState(page.secondary_color ?? "");
  const [bookingLink, setBookingLink] = useState(page.booking_link ?? "");
  const [notes, setNotes] = useState(page.notes ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("campus_landing_pages")
        .update({
          school_name: schoolName.trim(),
          slug: slugify(slug),
          course_codes: parseCodes(courseCodesText),
          mascot: mascot.trim() || null,
          primary_color: primary.trim() || null,
          secondary_color: secondary.trim() || null,
          booking_link: bookingLink.trim() || null,
          notes: notes.trim() || null,
        })
        .eq("id", page.id);
      if (error) throw error;
      toast.success("Saved");
      onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Campus Page</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>School Name</Label>
            <Input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} />
          </div>
          <div>
            <Label>Slug</Label>
            <Input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} />
          </div>
          <div>
            <Label>Course Codes</Label>
            <Textarea rows={4} value={courseCodesText} onChange={(e) => setCourseCodesText(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Mascot</Label>
              <Input value={mascot} onChange={(e) => setMascot(e.target.value)} />
            </div>
            <div>
              <Label>Primary Color</Label>
              <Input value={primary} onChange={(e) => setPrimary(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Secondary Color</Label>
            <Input value={secondary} onChange={(e) => setSecondary(e.target.value)} />
          </div>
          <div>
            <Label>Booking Link</Label>
            <Input value={bookingLink} onChange={(e) => setBookingLink(e.target.value)} placeholder="https://…" />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// REVIEW COLORS MODAL
// ============================================================
function ReviewColorsModal({
  page,
  onClose,
  onSaved,
}: {
  page: CampusPage;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [primary, setPrimary] = useState(page.primary_color ?? "");
  const [secondary, setSecondary] = useState(page.secondary_color ?? "");
  const [useColors, setUseColors] = useState(page.use_school_colors);
  const [fallback, setFallback] = useState(page.fallback_to_default_colors);
  const [saving, setSaving] = useState(false);

  const primaryReport = colorReport(primary);
  const secondaryReport = colorReport(secondary);

  const schoolPalette = buildSchoolPalette({
    primary,
    secondary,
    useSchoolColors: true,
    colorReviewStatus: "approved",
    fallbackToDefaultColors: false,
  });

  const save = async (patch: Partial<CampusPage>) => {
    setSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("campus_landing_pages")
        .update({
          primary_color: primary.trim() || null,
          secondary_color: secondary.trim() || null,
          use_school_colors: useColors,
          fallback_to_default_colors: fallback,
          ...patch,
        })
        .eq("id", page.id);
      if (error) throw error;
      toast.success("Saved");
      onSaved();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Review Colors — {page.school_name}</DialogTitle>
          <DialogDescription>
            School colors are accents only. Defaults are used when contrast fails or fallback is on.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="text-xs text-muted-foreground">
            Course Codes:{" "}
            <span className="font-mono">{page.course_codes?.join(", ") || "—"}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Primary Color</Label>
              <Input value={primary} onChange={(e) => setPrimary(e.target.value)} placeholder="#CE1126" />
              {primary && primaryReport.valid && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Contrast vs white {primaryReport.contrastVsWhite.toFixed(2)} · vs navy{" "}
                  {primaryReport.contrastVsNavy.toFixed(2)}
                  {primaryReport.tooDark && " · too dark"}
                  {primaryReport.tooLight && " · too light"}
                </p>
              )}
              {primary && !primaryReport.valid && (
                <p className="text-[11px] text-rose-600 mt-1">Invalid hex</p>
              )}
            </div>
            <div>
              <Label>Secondary Color</Label>
              <Input value={secondary} onChange={(e) => setSecondary(e.target.value)} placeholder="#14213D" />
              {secondary && secondaryReport.valid && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Contrast vs white {secondaryReport.contrastVsWhite.toFixed(2)} · vs navy{" "}
                  {secondaryReport.contrastVsNavy.toFixed(2)}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <PreviewCard label="With School Colors" palette={schoolPalette} codes={page.course_codes} />
            <PreviewCard label="With Default Colors" palette={DEFAULT_PALETTE} codes={page.course_codes} />
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <div className="text-sm font-medium">Use School Colors</div>
              <div className="text-xs text-muted-foreground">
                Apply approved school colors as accents on the public page.
              </div>
            </div>
            <Switch checked={useColors} onCheckedChange={setUseColors} />
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <div className="text-sm font-medium">Use Default Colors (fallback)</div>
              <div className="text-xs text-muted-foreground">
                Forces Survive Accounting defaults regardless of the toggle above.
              </div>
            </div>
            <Switch checked={fallback} onCheckedChange={setFallback} />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.open(`/school/${page.slug}?colors=force`, "_blank")}
            >
              Preview with School Colors
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.open(`/school/${page.slug}?colors=default`, "_blank")}
            >
              Preview with Default Colors
            </Button>
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={() => save({ color_review_status: "rejected", use_school_colors: false, fallback_to_default_colors: true })}
            disabled={saving}
          >
            <X className="h-4 w-4 mr-1.5" />
            Use Default Colors
          </Button>
          <Button
            onClick={() => save({ color_review_status: "approved", use_school_colors: true, fallback_to_default_colors: false })}
            disabled={saving}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Check className="h-4 w-4 mr-1.5" />}
            Approve Colors
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PreviewCard({
  label,
  palette,
  codes,
}: {
  label: string;
  palette: SchoolPalette;
  codes: string[];
}) {
  const sample = codes.slice(0, 3);
  return (
    <div className="rounded-md border overflow-hidden bg-white">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1 bg-muted/40">
        {label}
      </div>
      <div style={{ background: "#14213D", color: "#fff", padding: "8px 10px", fontSize: 10, fontWeight: 700, letterSpacing: "0.12em" }}>
        <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: 999, background: palette.eyebrowBadge, marginRight: 6, verticalAlign: "middle" }} />
        ACCOUNTING HELP
      </div>
      <div className="p-3 flex flex-wrap gap-1.5">
        {sample.map((c) => (
          <span
            key={c}
            style={{
              padding: "3px 8px",
              borderRadius: 999,
              border: `1.5px solid ${palette.pillBorder}`,
              background: palette.pillBackground,
              color: palette.pillText,
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {c}
          </span>
        ))}
      </div>
      <div style={{ height: 2, background: palette.accentDivider, opacity: 0.7, margin: "0 12px 12px", borderRadius: 2 }} />
    </div>
  );
}
