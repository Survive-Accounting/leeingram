import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Star, Plus, Loader2, Image as ImageIcon, ChevronRight } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import {
  useCoreFlags,
  useToggleCore,
  useAllCEQs,
  usePartFocus,
  useTogglePartFocus,
} from "@/ceq/store";
import { useCeqResolve } from "@/ceq/useCeqResolve";
import { ceqAssetUrl } from "@/ceq/slugs";
import {
  classifySource,
  SOURCE_GROUP_LABEL,
  STATUS_LABEL,
  type SourceGroup,
  type TeachingAssetLite,
} from "@/ceq/types";
import { getInstructions, getProblemTextForDisplay, partLabel } from "@/ceq/instructions";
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
  const { data: partFocusRows = [] } = usePartFocus(chapter?.id);
  const toggleCore = useToggleCore();
  const togglePartFocus = useTogglePartFocus();

  const [mode, setMode] = useState<Mode>("mark_core");
  const [screenshot, setScreenshot] = useState<TeachingAssetLite | null>(null);

  // Map assetId -> Set<partIndex> of focused parts
  const focusByAsset = useMemo(() => {
    const m = new Map<string, Set<number>>();
    partFocusRows.forEach((r) => {
      if (!m.has(r.teaching_asset_id)) m.set(r.teaching_asset_id, new Set());
      m.get(r.teaching_asset_id)!.add(r.part_index);
    });
    return m;
  }, [partFocusRows]);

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
                          focusedParts={focusByAsset.get(a.id) ?? new Set<number>()}
                          onToggleCore={() => handleToggle(a.id)}
                          onTogglePart={(idx, label, on) =>
                            togglePartFocus.mutate(
                              { teachingAssetId: a.id, partIndex: idx, partLabel: label, on },
                              { onError: (e: any) => toast.error(e?.message ?? "Failed") },
                            )
                          }
                          onOpenScreenshot={() => setScreenshot(a)}
                          ceqHref={ceqAssetUrl(course, chapter, a)}
                        />
                      ))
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
    </CeqLayout>
  );
}

// ---------- Slimmed inline preview row ----------

interface AssetRowProps {
  asset: TeachingAssetLite;
  isCore: boolean;
  ceqs: { id: string; status: keyof typeof STATUS_LABEL }[];
  mode: Mode;
  isStudent: boolean;
  focusedParts: Set<number>;
  onToggleCore: () => void;
  onTogglePart: (index: number, label: string, on: boolean) => void;
  onOpenScreenshot: () => void;
  ceqHref: string;
}

function AssetRow({
  asset: a,
  isCore,
  ceqs,
  mode,
  isStudent,
  focusedParts,
  onToggleCore,
  onTogglePart,
  onOpenScreenshot,
  ceqHref,
}: AssetRowProps) {
  const [showExplain, setShowExplain] = useState(false);
  const hasShot = !!a.solution_screenshot_url;
  const instructions = useMemo(() => getInstructions(a), [a]);
  const problemTextDisplay = useMemo(() => getProblemTextForDisplay(a), [a]);
  const hasExplanation = !!(a.survive_solution_text && a.survive_solution_text.trim());
  const canFocusParts = !isStudent && isCore && instructions.length > 0;
  const focusedLabels = useMemo(
    () =>
      instructions
        .map((ins, i) => ({ i, label: partLabel(ins, i) }))
        .filter(({ i }) => focusedParts.has(i))
        .map(({ label }) => label),
    [instructions, focusedParts],
  );

  return (
    <div
      className={cn(
        "px-4 py-3",
        isCore && ceqs.length === 0 && mode === "build_ceqs" && "bg-amber-500/5",
      )}
    >
      {/* Header line */}
      <div className="flex items-start gap-2">
        {!isStudent && (
          <button
            onClick={onToggleCore}
            className="mt-0.5 shrink-0 rounded p-1 hover:bg-accent"
            title={isCore ? "Unmark as core" : "Mark as core"}
          >
            <Star className={cn("h-4 w-4", isCore ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
          </button>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => hasShot && onOpenScreenshot()}
              disabled={!hasShot}
              className={cn(
                "mt-0.5 shrink-0 rounded p-1 transition",
                hasShot ? "text-primary hover:bg-accent" : "cursor-not-allowed text-muted-foreground/40",
              )}
              aria-label="View textbook screenshot"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            {hasShot ? "View textbook screenshot" : "No screenshot uploaded"}
          </TooltipContent>
        </Tooltip>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-mono text-sm font-semibold">{a.source_number || a.asset_name}</span>
            {a.problem_title && (
              <span className="text-xs text-muted-foreground">· {a.problem_title}</span>
            )}
            {ceqs.length > 0 && (
              <Badge variant="outline" className="text-[10px]">
                {ceqs.length} CEQ{ceqs.length === 1 ? "" : "s"}
              </Badge>
            )}
            {ceqs.slice(0, 2).map((c) => (
              <Badge key={c.id} variant="outline" className="text-[10px]">
                {STATUS_LABEL[c.status]}
              </Badge>
            ))}
            {focusedLabels.length > 0 && (
              <Badge className="bg-amber-500/15 text-[10px] font-mono text-amber-600 border border-amber-500/40">
                Focus: {focusedLabels.join(", ")}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!isStudent && mode === "build_ceqs" && (
            <Link to={ceqHref}>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" />
                {ceqs.length === 0 ? "Create CEQ" : "Open"}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Slimmed inline preview */}
      <div className="mt-2 ml-8 space-y-2 text-sm">
        {a.survive_problem_text && (
          <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">
            {a.survive_problem_text}
          </p>
        )}

        {instructions.length > 0 && (
          <ul className="space-y-1 text-xs text-muted-foreground">
            {instructions.map((ins, i) => {
              const label = partLabel(ins, i);
              const isFocused = focusedParts.has(i);
              return (
                <li key={i} className="flex items-start gap-1.5 leading-relaxed">
                  {canFocusParts ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => onTogglePart(i, label, !isFocused)}
                          className="mt-0.5 shrink-0 rounded p-0.5 hover:bg-accent"
                          aria-label={isFocused ? "Remove focus" : "Focus CEQ on this part"}
                        >
                          <Star
                            className={cn(
                              "h-3.5 w-3.5",
                              isFocused
                                ? "fill-amber-400 text-amber-400"
                                : "text-muted-foreground/40",
                            )}
                          />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        {isFocused ? "Remove focus" : "Focus CEQ generation on this part"}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="mt-0.5 inline-block w-4 shrink-0 text-right font-mono text-muted-foreground/60">
                      {i + 1}.
                    </span>
                  )}
                  <span className={cn(isFocused && "text-foreground")}>{ins}</span>
                </li>
              );
            })}
          </ul>
        )}

        {hasExplanation && (
          <div>
            <button
              type="button"
              onClick={() => setShowExplain((v) => !v)}
              className="text-xs font-medium text-primary hover:underline"
            >
              {showExplain ? "Hide explanation" : "Show explanation"}
            </button>
            {showExplain && (
              <pre className="mt-1.5 max-h-80 overflow-auto whitespace-pre-wrap rounded border border-border bg-muted/40 p-2 font-mono text-[11px] leading-snug text-foreground/90">
                {a.survive_solution_text}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
