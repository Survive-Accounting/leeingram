import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Star, Plus, Loader2, Image as ImageIcon, ChevronRight, Eye } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import { useCoreFlags, useToggleCore, useAllCEQs } from "@/ceq/store";
import { useCeqResolve } from "@/ceq/useCeqResolve";
import { ceqAssetUrl } from "@/ceq/slugs";
import {
  classifySource,
  SOURCE_GROUP_LABEL,
  STATUS_LABEL,
  type SourceGroup,
  type TeachingAssetLite,
} from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Mode = "mark_core" | "build_ceqs";

export default function CeqChapter() {
  const { courseSlug, chapterSlug } = useParams();
  const [searchParams] = useSearchParams();
  const isStudent = searchParams.get("view") === "student";

  const { course, chapter, assets, isLoading } = useCeqResolve({ courseSlug, chapterSlug });
  const { data: coreSet = new Set<string>() } = useCoreFlags(chapter?.id);
  const { data: allCeqs = [] } = useAllCEQs();
  const toggleCore = useToggleCore();

  const [mode, setMode] = useState<Mode>("mark_core");
  const [screenshot, setScreenshot] = useState<TeachingAssetLite | null>(null);
  const [preview, setPreview] = useState<TeachingAssetLite | null>(null);

  // Per-chapter persisted collapse state
  const storageKey = chapter ? `ceq-chapter-open:${chapter.id}` : "";
  const [openGroups, setOpenGroups] = useState<Record<SourceGroup, boolean>>({
    brief_exercise: true,
    exercise: false,
    problem: false,
  });
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setOpenGroups((p) => ({ ...p, ...JSON.parse(raw) }));
    } catch {}
  }, [storageKey]);
  const toggleGroup = (g: SourceGroup) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [g]: !prev[g] };
      try { if (storageKey) localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const ceqsByAsset = useMemo(() => {
    const m = new Map<string, typeof allCeqs>();
    allCeqs.forEach((c) => {
      if (!m.has(c.teaching_asset_id)) m.set(c.teaching_asset_id, []);
      m.get(c.teaching_asset_id)!.push(c);
    });
    return m;
  }, [allCeqs]);

  const grouped = useMemo(() => {
    const g: Record<SourceGroup, TeachingAssetLite[]> = { brief_exercise: [], exercise: [], problem: [] };
    assets.forEach((a) => g[classifySource(a)].push(a));
    return g;
  }, [assets]);

  if (isLoading) {
    return (
      <CeqLayout>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading chapter…
        </div>
      </CeqLayout>
    );
  }
  if (!course || !chapter) {
    return (
      <CeqLayout>
        <p className="text-sm text-muted-foreground">Chapter not found.</p>
        <Link to="/ceq" className="text-xs text-primary hover:underline">← Back to dashboard</Link>
      </CeqLayout>
    );
  }

  const coreCount = assets.filter((a) => coreSet.has(a.id)).length;
  const ceqCount = assets.reduce((n, a) => n + (ceqsByAsset.get(a.id)?.length ?? 0), 0);

  const handleToggle = (id: string) => {
    const isCore = coreSet.has(id);
    toggleCore.mutate(
      { teachingAssetId: id, isCore: !isCore },
      { onError: (e: any) => toast.error(e?.message ?? "Failed") },
    );
  };

  const groups: SourceGroup[] = ["brief_exercise", "exercise", "problem"];
  const visibleAssetsFor = (group: SourceGroup) => {
    const list = grouped[group];
    return mode === "mark_core" ? list : list.filter((a) => coreSet.has(a.id));
  };

  return (
    <CeqLayout>
      <div className="mb-5">
        <Link to="/ceq" className="text-xs text-muted-foreground hover:text-foreground">← Dashboard</Link>
        <h1 className="mt-1 text-2xl font-bold">Ch {chapter.chapter_number} · {chapter.chapter_name}</h1>
        <p className="text-sm text-muted-foreground">
          {course.course_name} · {assets.length} source problems · {coreCount} core · {ceqCount} CEQs
          {isStudent && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Student view</span>}
        </p>
      </div>

      {/* Mode tabs (admin only) */}
      {!isStudent && (
        <div className="mb-5 inline-flex rounded-md border border-border p-0.5">
          {(["mark_core", "build_ceqs"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn(
                "rounded px-3 py-1.5 text-xs font-medium transition",
                mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m === "mark_core" ? "1. Mark Core" : "2. Build CEQs"}
            </button>
          ))}
        </div>
      )}

      <TooltipProvider delayDuration={200}>
        <div className="space-y-3">
          {groups.map((group) => {
            const rows = visibleAssetsFor(group);
            const groupCore = grouped[group].filter((a) => coreSet.has(a.id)).length;
            const isOpen = !!openGroups[group];
            return (
              <Card key={group} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleGroup(group)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-accent/40"
                >
                  <div className="flex items-center gap-2">
                    <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
                    <span className="text-sm font-semibold">{SOURCE_GROUP_LABEL[group]}</span>
                    <span className="text-xs text-muted-foreground">· {rows.length}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {groupCore} core
                    </Badge>
                  </div>
                </button>

                {isOpen && (
                  <div className="divide-y divide-border border-t border-border">
                    {rows.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                        {mode === "mark_core" ? "No source problems in this group." : "No core-marked problems in this group yet."}
                      </div>
                    ) : (
                      rows.map((a) => (
                        <AssetRow
                          key={a.id}
                          asset={a}
                          isCore={coreSet.has(a.id)}
                          ceqs={ceqsByAsset.get(a.id) ?? []}
                          mode={mode}
                          isStudent={isStudent}
                          onToggleCore={() => handleToggle(a.id)}
                          onOpenScreenshot={() => setScreenshot(a)}
                          ceqHref={ceqAssetUrl(course, chapter, a)}
                        />
                      ))
                        );
                      })
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </TooltipProvider>

      {/* Screenshot modal */}
      <Dialog open={!!screenshot} onOpenChange={(o) => !o && setScreenshot(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-mono">
              {screenshot?.source_number || screenshot?.asset_name} · Textbook screenshot
            </DialogTitle>
          </DialogHeader>
          {screenshot?.solution_screenshot_url ? (
            <img
              src={screenshot.solution_screenshot_url}
              alt={`Textbook screenshot for ${screenshot.source_number ?? ""}`}
              className="mx-auto max-h-[75vh] w-auto rounded border border-border"
            />
          ) : (
            <p className="text-sm text-muted-foreground">No screenshot available.</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Helper console preview modal */}
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle className="font-mono">
              {preview?.source_number || preview?.asset_name}
              {preview?.problem_title && (
                <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">
                  · {preview.problem_title}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          {preview && (
            <iframe
              src={`/solutions/${preview.asset_name}`}
              title={`Preview ${preview.asset_name}`}
              className="h-[80vh] w-full rounded border border-border bg-background"
            />
          )}
        </DialogContent>
      </Dialog>
    </CeqLayout>
  );
}
