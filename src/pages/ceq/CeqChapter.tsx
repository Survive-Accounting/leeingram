import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Star,
  Plus,
  Loader2,
  Image as ImageIcon,
  ChevronRight,
  Upload,
  Trash2,
  FileText,
  Video,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Sparkles,
  Clapperboard,
  Library,
} from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import {
  useCoreFlags,
  useToggleCore,
  useAllCEQs,
  usePartFocus,
  useTogglePartFocus,
} from "@/ceq/store";
import { useChapterNotes, useUploadNote, useDeleteNote, getSignedNoteUrl, type TutoringNote } from "@/ceq/notes";
import { CeqPdfViewer } from "@/ceq/CeqPdfViewer";
import { CeqTeachingBlocks } from "@/ceq/CeqTeachingBlocks";
import { useChapterBlocks, type BlockType } from "@/ceq/teachingBlocks";
import { AddToBankButton } from "@/ceq/AddToBankButton";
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

type Stage = "inject" | "build" | "film";

const STAGE_META: Record<Stage, { label: string; icon: typeof BookOpen }> = {
  inject: { label: "1. Resource Bank", icon: BookOpen },
  build: { label: "2. Build CEQs", icon: Sparkles },
  film: { label: "3. Film CEQs", icon: Clapperboard },
};


export default function CeqChapter() {
  const { courseSlug, chapterSlug } = useParams();
  const [searchParams] = useSearchParams();
  const isStudent = searchParams.get("view") === "student";

  const { course, chapter, assets, isLoading } = useCeqResolve({ courseSlug, chapterSlug });
  const { data: coreSet = new Set<string>() } = useCoreFlags(chapter?.id);
  const { data: allCeqs = [] } = useAllCEQs();
  const { data: notes = [] } = useChapterNotes(chapter?.id);

  // Stage state (persisted per chapter)
  const stageKey = chapter ? `ceq-stage:${chapter.id}` : "";
  const [stage, setStage] = useState<Stage>("inject");
  useEffect(() => {
    if (!stageKey) return;
    try {
      const raw = localStorage.getItem(stageKey);
      if (raw && (raw === "inject" || raw === "build" || raw === "film")) setStage(raw as Stage);
    } catch {}
  }, [stageKey]);
  const setStagePersist = (s: Stage) => {
    setStage(s);
    try { if (stageKey) localStorage.setItem(stageKey, s); } catch {}
  };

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
  const ceqCount = allCeqs.filter((c) => assets.some((a) => a.id === c.teaching_asset_id)).length;
  const readyCount = allCeqs.filter(
    (c) => assets.some((a) => a.id === c.teaching_asset_id) && (c.status === "ready_to_film" || c.status === "approved"),
  ).length;
  const filmedCount = allCeqs.filter(
    (c) => assets.some((a) => a.id === c.teaching_asset_id) && c.status === "published",
  ).length;

  const stageCounts: Record<Stage, string> = {
    inject: `${coreCount} core · ${notes.length} note${notes.length === 1 ? "" : "s"}`,
    build: `${ceqCount} CEQ${ceqCount === 1 ? "" : "s"} · ${readyCount} ready`,
    film: `${filmedCount} filmed`,
  };

  return (
    <CeqLayout>
      <div className="mb-5">
        <Link to="/ceq" className="text-xs text-muted-foreground hover:text-foreground">← Dashboard</Link>
        <h1 className="mt-1 text-2xl font-bold">Ch {chapter.chapter_number} · {chapter.chapter_name}</h1>
        <p className="text-sm text-muted-foreground">
          {course.course_name} · {assets.length} source problems
          {isStudent && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Student view</span>}
        </p>
      </div>

      {/* Stepper */}
      {!isStudent && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {(Object.keys(STAGE_META) as Stage[]).map((s, i) => {
            const meta = STAGE_META[s];
            const Icon = meta.icon;
            const isActive = stage === s;
            return (
              <div key={s} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStagePersist(s)}
                  className={cn(
                    "group flex items-center gap-2 rounded-md border px-3 py-2 text-left transition",
                    isActive
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
                  <div className="leading-tight">
                    <div className="text-sm font-semibold">{meta.label}</div>
                    <div className="text-[10px] text-muted-foreground">{stageCounts[s]}</div>
                  </div>
                </button>
                {i < 2 && <ChevronRight className="h-4 w-4 text-muted-foreground/40" />}
              </div>
            );
          })}
        </div>
      )}

      {/* Stage content */}
      {isStudent || stage === "inject" ? (
        <StageInjectResources
          assets={assets}
          coreSet={coreSet}
          allCeqs={allCeqs}
          chapterId={chapter.id}
          isStudent={isStudent}
          courseChapterUrlFor={(a) => ceqAssetUrl(course, chapter, a)}
          notes={notes}
        />
      ) : stage === "build" ? (
        <StageBuildCEQs
          assets={assets}
          coreSet={coreSet}
          allCeqs={allCeqs}
          chapterId={chapter.id}
          notes={notes}
          courseChapterUrlFor={(a) => ceqAssetUrl(course, chapter, a)}
        />
      ) : (
        <StageFilmCEQs
          assets={assets}
          allCeqs={allCeqs}
          courseChapterUrlFor={(a) => ceqAssetUrl(course, chapter, a)}
        />
      )}
    </CeqLayout>
  );
}

// ============================================================================
// STAGE 1 — INJECT RESOURCES
// ============================================================================

interface InjectProps {
  assets: TeachingAssetLite[];
  coreSet: Set<string>;
  allCeqs: { id: string; teaching_asset_id: string; status: keyof typeof STATUS_LABEL }[];
  chapterId: string;
  isStudent: boolean;
  courseChapterUrlFor: (a: TeachingAssetLite) => string;
  notes: TutoringNote[];
}

function StageInjectResources({
  assets,
  coreSet,
  allCeqs,
  chapterId,
  isStudent,
  courseChapterUrlFor,
  notes,
}: InjectProps) {
  // collapsed-by-default sub-accordions
  const [open, setOpen] = useState<{ textbook: boolean; notes: boolean; videos: boolean }>({
    textbook: false,
    notes: false,
    videos: false,
  });

  const bankKey = `ceq-bank-open:${chapterId}`;
  const [bankOpen, setBankOpen] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(bankKey);
      if (raw === "1") setBankOpen(true);
    } catch {}
  }, [bankKey]);
  const toggleBank = () => {
    setBankOpen((v) => {
      const next = !v;
      try { localStorage.setItem(bankKey, next ? "1" : "0"); } catch {}
      return next;
    });
  };

  const { data: blocks = [] } = useChapterBlocks(chapterId);
  const counts = useMemo(() => {
    const m: Record<BlockType, number> = {
      journal_entry: 0, t_account: 0, formula: 0, concept: 0, real_world: 0, common_mistake: 0,
    };
    blocks.forEach((b) => { m[b.block_type] = (m[b.block_type] ?? 0) + 1; });
    return m;
  }, [blocks]);

  const coreCount = assets.filter((a) => coreSet.has(a.id)).length;

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Teaching Resources
          </h2>
          <span className="text-[11px] text-muted-foreground">
            Review each one, then Add to Bank
          </span>
        </div>

        <ResourceAccordion
          title="Textbook Problems"
          icon={BookOpen}
          meta={`${assets.length} problems · ${coreCount} core`}
          isOpen={open.textbook}
          onToggle={() => setOpen((p) => ({ ...p, textbook: !p.textbook }))}
        >
          <TextbookProblemsPanel
            assets={assets}
            coreSet={coreSet}
            allCeqs={allCeqs}
            isStudent={isStudent}
            courseChapterUrlFor={courseChapterUrlFor}
            chapterId={chapterId}
          />
        </ResourceAccordion>

        <ResourceAccordion
          title="Upload Tutoring Notes"
          icon={FileText}
          meta={`${notes.length} note${notes.length === 1 ? "" : "s"}`}
          isOpen={open.notes}
          onToggle={() => setOpen((p) => ({ ...p, notes: !p.notes }))}
        >
          <TutoringNotesPanel chapterId={chapterId} notes={notes} />
        </ResourceAccordion>

        <ResourceAccordion
          title="Upload Past Videos"
          icon={Video}
          meta="Coming soon"
          isOpen={open.videos}
          onToggle={() => setOpen((p) => ({ ...p, videos: !p.videos }))}
        >
          <div className="space-y-3 px-4 py-6 text-center text-sm text-muted-foreground">
            <p>Transcripts will be wired up later — for now, dictate off textbook problems and tutoring notes.</p>
            <div className="flex justify-center">
              <AddToBankButton chapterId={chapterId} disabled resourceLabel="Past video" />
            </div>
          </div>
        </ResourceAccordion>
      </section>

      {!isStudent && (
        <section className="space-y-3">
          <Card className="overflow-hidden">
            <button
              type="button"
              onClick={toggleBank}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-accent/40"
            >
              <div className="flex items-center gap-2">
                <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", bankOpen && "rotate-90")} />
                <Library className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold">Resource Bank</span>
                <Badge variant="outline" className="text-[10px]">
                  {blocks.length} block{blocks.length === 1 ? "" : "s"}
                </Badge>
              </div>
              <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
                JE {counts.journal_entry} · TA {counts.t_account} · F {counts.formula} · C {counts.concept} · RW {counts.real_world} · CM {counts.common_mistake}
              </span>
            </button>
            {bankOpen && (
              <div className="border-t border-border p-4">
                <CeqTeachingBlocks chapterId={chapterId} />
              </div>
            )}
          </Card>
        </section>
      )}
    </div>
  );
}


function ResourceAccordion({
  title,
  icon: Icon,
  meta,
  isOpen,
  onToggle,
  children,
}: {
  title: string;
  icon: typeof BookOpen;
  meta: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-accent/40"
      >
        <div className="flex items-center gap-2">
          <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
          <Icon className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">{title}</span>
        </div>
        <Badge variant="outline" className="text-[10px]">{meta}</Badge>
      </button>
      {isOpen && <div className="border-t border-border">{children}</div>}
    </Card>
  );
}

// ----- Textbook Problems (the previous Mark Core UI, mostly intact) -----

function TextbookProblemsPanel({
  assets,
  coreSet,
  allCeqs,
  isStudent,
  courseChapterUrlFor,
  chapterId,
}: {
  assets: TeachingAssetLite[];
  coreSet: Set<string>;
  allCeqs: { id: string; teaching_asset_id: string; status: keyof typeof STATUS_LABEL }[];
  isStudent: boolean;
  courseChapterUrlFor: (a: TeachingAssetLite) => string;
  chapterId: string;
}) {
  const { data: partFocusRows = [] } = usePartFocus(chapterId);
  const toggleCore = useToggleCore();
  const togglePartFocus = useTogglePartFocus();
  const [screenshot, setScreenshot] = useState<TeachingAssetLite | null>(null);

  const focusByAsset = useMemo(() => {
    const m = new Map<string, Set<number>>();
    partFocusRows.forEach((r) => {
      if (!m.has(r.teaching_asset_id)) m.set(r.teaching_asset_id, new Set());
      m.get(r.teaching_asset_id)!.add(r.part_index);
    });
    return m;
  }, [partFocusRows]);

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

  const storageKey = `ceq-chapter-open:${chapterId}`;
  const [openGroups, setOpenGroups] = useState<Record<SourceGroup, boolean>>({
    brief_exercise: true,
    exercise: false,
    problem: false,
  });
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setOpenGroups((p) => ({ ...p, ...JSON.parse(raw) }));
    } catch {}
  }, [storageKey]);
  const toggleGroup = (g: SourceGroup) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [g]: !prev[g] };
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const handleToggle = (id: string) => {
    const isCore = coreSet.has(id);
    toggleCore.mutate(
      { teachingAssetId: id, isCore: !isCore },
      { onError: (e: any) => toast.error(e?.message ?? "Failed") },
    );
  };

  const groups: SourceGroup[] = ["brief_exercise", "exercise", "problem"];

  return (
    <TooltipProvider delayDuration={200}>
      <div className="divide-y divide-border">
        {groups.map((group) => {
          const rows = grouped[group];
          const groupCore = rows.filter((a) => coreSet.has(a.id)).length;
          const isOpen = !!openGroups[group];
          return (
            <div key={group}>
              <button
                type="button"
                onClick={() => toggleGroup(group)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-accent/40"
              >
                <div className="flex items-center gap-2">
                  <ChevronRight className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {SOURCE_GROUP_LABEL[group]}
                  </span>
                  <span className="text-xs text-muted-foreground">· {rows.length}</span>
                </div>
                <Badge variant="outline" className="font-mono text-[10px]">{groupCore} core</Badge>
              </button>
              {isOpen && (
                <div className="divide-y divide-border bg-muted/10">
                  {rows.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-muted-foreground">No source problems in this group.</div>
                  ) : (
                    rows.map((a) => (
                      <AssetRow
                        key={a.id}
                        asset={a}
                        isCore={coreSet.has(a.id)}
                        ceqs={ceqsByAsset.get(a.id) ?? []}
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
                        ceqHref={courseChapterUrlFor(a)}
                        chapterId={chapterId}
                      />
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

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
    </TooltipProvider>
  );
}

// ----- Tutoring Notes upload panel -----

function TutoringNotesPanel({ chapterId, notes }: { chapterId: string; notes: TutoringNote[] }) {
  const uploadMut = useUploadNote();
  const deleteMut = useDeleteNote();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerName, setViewerName] = useState<string | undefined>();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (list.length === 0) {
      toast.error("Only PDFs are supported.");
      return;
    }
    for (const file of list) {
      try {
        await uploadMut.mutateAsync({ chapterId, file });
        toast.success(`Uploaded ${file.name} — OCR running in background`);
      } catch (e: any) {
        toast.error(`Failed to upload ${file.name}: ${e?.message ?? "unknown"}`);
      }
    }
  };

  const openViewer = async (n: TutoringNote) => {
    setLoadingId(n.id);
    try {
      const url = await getSignedNoteUrl(n.storage_path);
      setViewerUrl(url);
      setViewerName(n.file_name);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load PDF");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "rounded-md border-2 border-dashed px-4 py-8 text-center transition",
          dragOver ? "border-primary bg-primary/5" : "border-border bg-muted/20",
        )}
      >
        <Upload className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
        <p className="text-sm">Drop one or more PDFs here, or</p>
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadMut.isPending}
        >
          {uploadMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          Choose files
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleFiles(e.target.files)}
        />
        <p className="mt-2 text-[11px] text-muted-foreground">
          We OCR these in the background and feed the text to your CEQ dictations. You won't see the OCR — just upload, then dictate.
        </p>
      </div>

      {notes.length > 0 && (
        <ul className="divide-y divide-border rounded-md border border-border">
          {notes.map((n) => (
            <li key={n.id} className="flex items-center gap-3 px-3 py-2">
              <FileText className="h-4 w-4 shrink-0 text-primary" />
              <button
                type="button"
                onClick={() => openViewer(n)}
                disabled={loadingId === n.id}
                className="min-w-0 flex-1 text-left text-sm font-medium hover:underline"
              >
                {n.file_name}
              </button>
              <NoteStatusPill note={n} />
              {n.page_count ? (
                <span className="text-[11px] text-muted-foreground">{n.page_count}p</span>
              ) : null}
              <AddToBankButton
                chapterId={chapterId}
                sourceNoteId={n.id}
                resourceLabel={n.file_name}
                variant="outline"
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (confirm(`Delete "${n.file_name}"? This can't be undone.`)) {
                    deleteMut.mutate(n);
                  }
                }}
                className="text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <CeqPdfViewer
        url={viewerUrl}
        fileName={viewerName}
        onClose={() => { setViewerUrl(null); setViewerName(undefined); }}
      />
    </div>
  );
}

function NoteStatusPill({ note }: { note: TutoringNote }) {
  if (note.ocr_status === "ready") {
    return (
      <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" /> Ready
      </Badge>
    );
  }
  if (note.ocr_status === "error") {
    return (
      <Badge variant="outline" className="gap-1 border-destructive/40 bg-destructive/10 text-[10px] text-destructive" title={note.ocr_error ?? undefined}>
        <AlertCircle className="h-3 w-3" /> Error
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="gap-1 text-[10px] text-muted-foreground">
      <Loader2 className="h-3 w-3 animate-spin" />
      {note.ocr_status === "running" ? "Reading…" : "Queued"}
    </Badge>
  );
}

// ============================================================================
// STAGE 2 — BUILD CEQs
// ============================================================================

function StageBuildCEQs({
  assets,
  coreSet,
  allCeqs,
  chapterId,
  notes,
  courseChapterUrlFor,
}: {
  assets: TeachingAssetLite[];
  coreSet: Set<string>;
  allCeqs: { id: string; teaching_asset_id: string; status: keyof typeof STATUS_LABEL }[];
  chapterId: string;
  notes: TutoringNote[];
  courseChapterUrlFor: (a: TeachingAssetLite) => string;
}) {
  const { data: partFocusRows = [] } = usePartFocus(chapterId);
  const focusByAsset = useMemo(() => {
    const m = new Map<string, Set<number>>();
    partFocusRows.forEach((r) => {
      if (!m.has(r.teaching_asset_id)) m.set(r.teaching_asset_id, new Set());
      m.get(r.teaching_asset_id)!.add(r.part_index);
    });
    return m;
  }, [partFocusRows]);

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
    assets.filter((a) => coreSet.has(a.id)).forEach((a) => g[classifySource(a)].push(a));
    return g;
  }, [assets, coreSet]);

  const readyNotes = notes.filter((n) => n.ocr_status === "ready").length;

  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [viewerName, setViewerName] = useState<string | undefined>();

  const openFirstNote = async () => {
    const note = notes.find((n) => n.ocr_status === "ready");
    if (!note) {
      toast.info("No ready notes yet — upload some in Stage 1.");
      return;
    }
    try {
      const url = await getSignedNoteUrl(note.storage_path);
      setViewerUrl(url);
      setViewerName(note.file_name);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load PDF");
    }
  };

  const totalCore = assets.filter((a) => coreSet.has(a.id)).length;
  if (totalCore === 0) {
    return (
      <Card className="p-6 text-center text-sm text-muted-foreground">
        No core problems yet. Head to <strong>Stage 1 · Teaching Resources</strong> and star the textbook problems you want CEQs for.
      </Card>
    );

  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {totalCore} core problem{totalCore === 1 ? "" : "s"} · {readyNotes} note{readyNotes === 1 ? "" : "s"} ready as dictation reference
        </p>
        {readyNotes > 0 && (
          <Button size="sm" variant="outline" onClick={openFirstNote}>
            <FileText className="h-3.5 w-3.5" /> Open notes
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {(["brief_exercise", "exercise", "problem"] as SourceGroup[]).map((group) => {
          const rows = grouped[group];
          if (rows.length === 0) return null;
          return (
            <Card key={group} className="overflow-hidden">
              <div className="border-b border-border px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {SOURCE_GROUP_LABEL[group]} · {rows.length}
              </div>
              <div className="divide-y divide-border">
                {rows.map((a) => (
                  <AssetRow
                    key={a.id}
                    asset={a}
                    isCore
                    ceqs={ceqsByAsset.get(a.id) ?? []}
                    isStudent={false}
                    focusedParts={focusByAsset.get(a.id) ?? new Set<number>()}
                    onToggleCore={() => {}}
                    onTogglePart={() => {}}
                    onOpenScreenshot={() => {}}
                    ceqHref={courseChapterUrlFor(a)}
                    buildMode
                  />
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <CeqPdfViewer
        url={viewerUrl}
        fileName={viewerName}
        onClose={() => { setViewerUrl(null); setViewerName(undefined); }}
      />
    </TooltipProvider>
  );
}

// ============================================================================
// STAGE 3 — FILM CEQs (scaffold)
// ============================================================================

function StageFilmCEQs({
  assets,
  allCeqs,
  courseChapterUrlFor,
}: {
  assets: TeachingAssetLite[];
  allCeqs: { id: string; teaching_asset_id: string; status: keyof typeof STATUS_LABEL; title?: string | null }[];
  courseChapterUrlFor: (a: TeachingAssetLite) => string;
}) {
  const filmReady = allCeqs.filter(
    (c) =>
      assets.some((a) => a.id === c.teaching_asset_id) &&
      (c.status === "ready_to_film" || c.status === "approved"),
  );

  if (filmReady.length === 0) {
    return (
      <Card className="p-6 text-center text-sm text-muted-foreground">
        Approve CEQs in <strong>Stage 2 · Build CEQs</strong> to queue them for filming.
      </Card>
    );
  }

  const assetById = new Map(assets.map((a) => [a.id, a]));

  return (
    <Card className="divide-y divide-border">
      {filmReady.map((c) => {
        const a = assetById.get(c.teaching_asset_id);
        return (
          <div key={c.id} className="flex items-center gap-3 px-4 py-3">
            <Clapperboard className="h-4 w-4 text-primary" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{(c as any).title || "(untitled CEQ)"}</div>
              <div className="text-[11px] text-muted-foreground">
                {a?.source_number || a?.asset_name} · {STATUS_LABEL[c.status]}
              </div>
            </div>
            <Button size="sm" variant="outline" disabled>Upload take</Button>
            <Button size="sm" variant="outline" disabled>Mark filmed</Button>
            {a && (
              <Link to={courseChapterUrlFor(a)}>
                <Button size="sm" variant="ghost">Open CEQ</Button>
              </Link>
            )}
          </div>
        );
      })}
    </Card>
  );
}

// ============================================================================
// Shared asset row
// ============================================================================

interface AssetRowProps {
  asset: TeachingAssetLite;
  isCore: boolean;
  ceqs: { id: string; status: keyof typeof STATUS_LABEL }[];
  isStudent: boolean;
  focusedParts: Set<number>;
  onToggleCore: () => void;
  onTogglePart: (index: number, label: string, on: boolean) => void;
  onOpenScreenshot: () => void;
  ceqHref: string;
  buildMode?: boolean;
  chapterId?: string;
}

function AssetRow({
  asset: a,
  isCore,
  ceqs,
  isStudent,
  focusedParts,
  onToggleCore,
  onTogglePart,
  onOpenScreenshot,
  ceqHref,
  buildMode,
  chapterId,
}: AssetRowProps) {
  const [showExplain, setShowExplain] = useState(false);
  const hasShot = !!a.solution_screenshot_url;
  const instructions = useMemo(() => getInstructions(a), [a]);
  const problemTextDisplay = useMemo(() => getProblemTextForDisplay(a), [a]);
  const hasExplanation = !!(a.survive_solution_text && a.survive_solution_text.trim());
  const canFocusParts = !isStudent && !buildMode && isCore && instructions.length > 0;
  const focusedLabels = useMemo(
    () =>
      instructions
        .map((ins, i) => ({ i, label: partLabel(ins, i) }))
        .filter(({ i }) => focusedParts.has(i))
        .map(({ label }) => label),
    [instructions, focusedParts],
  );

  return (
    <div className={cn("px-4 py-3", buildMode && isCore && ceqs.length === 0 && "bg-amber-500/5")}>
      <div className="flex items-start gap-2">
        {!isStudent && !buildMode && (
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
              disabled={!hasShot || buildMode}
              className={cn(
                "mt-0.5 shrink-0 rounded p-1 transition",
                hasShot && !buildMode ? "text-primary hover:bg-accent" : "cursor-not-allowed text-muted-foreground/40",
              )}
              aria-label="View textbook screenshot"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>{hasShot ? "View textbook screenshot" : "No screenshot uploaded"}</TooltipContent>
        </Tooltip>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-mono text-sm font-semibold">{a.source_number || a.asset_name}</span>
            {a.problem_title && <span className="text-xs text-muted-foreground">· {a.problem_title}</span>}
            {ceqs.length > 0 && (
              <Badge variant="outline" className="text-[10px]">
                {ceqs.length} CEQ{ceqs.length === 1 ? "" : "s"}
              </Badge>
            )}
            {ceqs.slice(0, 2).map((c) => (
              <Badge key={c.id} variant="outline" className="text-[10px]">{STATUS_LABEL[c.status]}</Badge>
            ))}
            {focusedLabels.length > 0 && (
              <Badge className="border border-amber-500/40 bg-amber-500/15 text-[10px] font-mono text-amber-600">
                Focus: {focusedLabels.join(", ")}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!isStudent && !buildMode && isCore && chapterId && (
            <AddToBankButton
              chapterId={chapterId}
              sourceAssetId={a.id}
              resourceLabel={a.source_number ?? a.asset_name}
              variant="outline"
            />
          )}
          {buildMode && (
            <Link to={ceqHref}>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" />
                {ceqs.length === 0 ? "Create CEQ" : "Open"}
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="mt-2 ml-8 space-y-2 text-sm">
        {problemTextDisplay && (
          <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">{problemTextDisplay}</p>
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
                              isFocused ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40",
                            )}
                          />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>{isFocused ? "Remove focus" : "Focus CEQ generation on this part"}</TooltipContent>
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

        {hasExplanation && !buildMode && (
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
