import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronDown, ChevronRight, Star, Plus, ExternalLink, X } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import { CHAPTERS, COURSES, SOURCE_PROBLEMS } from "@/ceq/mockData";
import { useCEQs, useCoreAssets, toggleCoreAsset, saveCEQ, duplicateCEQ } from "@/ceq/store";
import {
  SOURCE_TYPE_LABEL, STATUS_LABEL, CEQ_TYPE_LABEL, DIFFICULTY_LABEL,
  type SourceProblem, type SourceProblemType, type CEQ, type CEQStatus,
} from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STATUS_STYLES: Record<CEQStatus, string> = {
  no_ceq:         "bg-muted text-muted-foreground",
  drafted:        "bg-amber-500/15 text-amber-600 border-amber-500/30",
  approved:       "bg-blue-500/15 text-blue-600 border-blue-500/30",
  ready_to_tutor: "bg-violet-500/15 text-violet-600 border-violet-500/30",
  ready_to_film:  "bg-orange-500/15 text-orange-600 border-orange-500/30",
  published:      "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
};

const STATUS_ORDER: CEQStatus[] = [
  "no_ceq", "drafted", "approved", "ready_to_tutor", "ready_to_film", "published",
];

function pickHighestStatus(statuses: CEQStatus[]): CEQStatus {
  let best: CEQStatus = "no_ceq";
  for (const s of statuses) if (STATUS_ORDER.indexOf(s) > STATUS_ORDER.indexOf(best)) best = s;
  return best;
}

type FilterKey = "all" | "core" | "has_ceq" | "needs_ceq" | "ready_to_tutor" | "published";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "core", label: "Core Assets" },
  { key: "has_ceq", label: "Has CEQs" },
  { key: "needs_ceq", label: "Needs CEQ" },
  { key: "ready_to_tutor", label: "Ready to Tutor" },
  { key: "published", label: "Published" },
];

export default function CeqChapter() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const ceqs = useCEQs();
  const coreMap = useCoreAssets();

  const chapter = CHAPTERS.find((c) => c.id === chapterId);
  const course = COURSES.find((c) => c.id === courseId);
  const problems = SOURCE_PROBLEMS.filter((p) => p.chapter_id === chapterId);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [openSections, setOpenSections] = useState<Record<SourceProblemType, boolean>>({
    brief_exercise: true,
    exercise: true,
    problem: false,
  });
  const [drawerProblemId, setDrawerProblemId] = useState<string | null>(null);

  if (!chapter || !course) {
    return <CeqLayout><p className="text-sm text-muted-foreground">Chapter not found.</p></CeqLayout>;
  }

  const isCore = (p: SourceProblem) => coreMap[p.id] ?? p.core_asset ?? false;
  const problemCeqs = (pid: string) => ceqs.filter((c) => c.source_problem_id === pid);
  const statusFor = (pid: string): CEQStatus => {
    const list = problemCeqs(pid);
    return list.length === 0 ? "no_ceq" : pickHighestStatus(list.map((c) => c.status));
  };

  // Chapter-level stats
  const stats = useMemo(() => {
    const totalCeqs = ceqs.filter((c) => problems.some((p) => p.id === c.source_problem_id));
    return {
      problems: problems.length,
      ceqs: totalCeqs.length,
      core: problems.filter(isCore).length,
      readyTutor: totalCeqs.filter((c) => c.status === "ready_to_tutor").length,
      published: totalCeqs.filter((c) => c.status === "published").length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ceqs, problems, coreMap]);

  const passesFilter = (p: SourceProblem): boolean => {
    const list = problemCeqs(p.id);
    const status = statusFor(p.id);
    switch (filter) {
      case "all": return true;
      case "core": return isCore(p);
      case "has_ceq": return list.length > 0;
      case "needs_ceq": return list.length === 0;
      case "ready_to_tutor": return status === "ready_to_tutor";
      case "published": return list.some((c) => c.status === "published");
    }
  };

  const sections: SourceProblemType[] = ["brief_exercise", "exercise", "problem"];

  const handleDuplicate = (c: CEQ) => {
    const copy = duplicateCEQ(c);
    saveCEQ(copy);
    toast.success("Duplicated — opening draft");
    navigate(`/ceq/create/${copy.source_problem_id}`);
  };

  return (
    <CeqLayout>
      {/* Header */}
      <div className="mb-5">
        <Link to="/ceq" className="text-xs text-muted-foreground hover:text-foreground">
          ← Dashboard
        </Link>
        <h1 className="mt-1 text-2xl font-bold">
          Ch {chapter.chapter_number} · {chapter.title}
        </h1>
        <p className="text-sm text-muted-foreground">{course.name}</p>
      </div>

      {/* Stats strip */}
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Stat label="Source Problems" value={stats.problems} />
        <Stat label="CEQs" value={stats.ceqs} />
        <Stat label="Core Assets" value={stats.core} accent="amber" />
        <Stat label="Ready to Tutor" value={stats.readyTutor} accent="violet" />
        <Stat label="Published" value={stats.published} accent="emerald" />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-md border px-2.5 py-1 text-xs transition-colors",
              filter === f.key
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Sections */}
      <div className="space-y-4">
        {sections.map((type) => {
          const rows = problems.filter((p) => p.type === type).filter(passesFilter);
          const allRowsCount = problems.filter((p) => p.type === type).length;
          const open = openSections[type];

          return (
            <section key={type}>
              <button
                onClick={() => setOpenSections((s) => ({ ...s, [type]: !s[type] }))}
                className="mb-2 flex w-full items-center justify-between rounded-md px-1 py-1 text-left hover:bg-accent/40"
              >
                <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  {SOURCE_TYPE_LABEL[type]}
                  <span className="text-xs font-normal normal-case text-muted-foreground/70">
                    {rows.length} of {allRowsCount}
                  </span>
                </span>
              </button>

              {open && (
                <Card className="divide-y divide-border">
                  {rows.length === 0 && (
                    <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                      No problems match this filter.
                    </div>
                  )}
                  {rows.map((p) => {
                    const list = problemCeqs(p.id);
                    const status = statusFor(p.id);
                    const core = isCore(p);
                    const highlight =
                      (core && list.length === 0) ? "bg-amber-500/5"
                      : status === "ready_to_tutor" ? "bg-violet-500/5"
                      : status === "published" ? "bg-emerald-500/5"
                      : "";

                    return (
                      <div key={p.id} className={cn("flex items-start gap-3 px-4 py-3", highlight)}>
                        {/* Core star */}
                        <button
                          onClick={() => toggleCoreAsset(p.id, p.core_asset ?? false)}
                          className="mt-0.5 shrink-0 rounded p-1 hover:bg-accent"
                          title={core ? "Unmark core asset" : "Mark as core asset"}
                        >
                          <Star
                            className={cn(
                              "h-4 w-4 transition-colors",
                              core ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
                            )}
                          />
                        </button>

                        {/* Main */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-medium">{p.problem_number}</span>
                            {core && list.length === 0 && (
                              <Badge variant="outline" className="border-amber-500/40 bg-amber-500/15 text-amber-600">
                                Core · Needs CEQ
                              </Badge>
                            )}
                            <Badge variant="outline" className={STATUS_STYLES[status]}>
                              {STATUS_LABEL[status]}
                            </Badge>
                            {list.length > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {list.length} {list.length === 1 ? "CEQ" : "CEQs"}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.source_text}</p>
                        </div>

                        {/* Actions */}
                        <div className="flex shrink-0 items-center gap-1">
                          {list.length > 0 && (
                            <Button size="sm" variant="ghost" onClick={() => setDrawerProblemId(p.id)}>
                              View CEQs
                            </Button>
                          )}
                          {(() => {
                            const tutorCeq = list.find((c) => c.status === "ready_to_tutor")
                              ?? list.find((c) => c.status === "ready_to_film")
                              ?? list.find((c) => c.status === "published");
                            if (!tutorCeq) return null;
                            return (
                              <Link to={`/ceq/tutor/${tutorCeq.id}`}>
                                <Button size="sm" variant="ghost">Tutor</Button>
                              </Link>
                            );
                          })()}
                          <Link to={`/ceq/create/${p.id}`}>
                            <Button size="sm">
                              <Plus className="h-3.5 w-3.5" />
                              {list.length === 0 ? "Create CEQ" : "Add"}
                            </Button>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </Card>
              )}
            </section>
          );
        })}
      </div>

      {/* CEQ drawer */}
      {drawerProblemId && (
        <CeqDrawer
          problem={problems.find((p) => p.id === drawerProblemId)!}
          ceqs={problemCeqs(drawerProblemId)}
          onClose={() => setDrawerProblemId(null)}
          onDuplicate={handleDuplicate}
        />
      )}
    </CeqLayout>
  );
}

function Stat({
  label, value, accent,
}: { label: string; value: number; accent?: "amber" | "violet" | "emerald" }) {
  const tone =
    accent === "amber" ? "text-amber-600"
    : accent === "violet" ? "text-violet-600"
    : accent === "emerald" ? "text-emerald-600"
    : "text-foreground";
  return (
    <Card className="px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn("text-xl font-semibold", tone)}>{value}</div>
    </Card>
  );
}

function CeqDrawer({
  problem, ceqs, onClose, onDuplicate,
}: {
  problem: SourceProblem;
  ceqs: CEQ[];
  onClose: () => void;
  onDuplicate: (c: CEQ) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <div className="w-full max-w-md overflow-y-auto border-l border-border bg-card p-5 shadow-xl sm:w-96">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{SOURCE_TYPE_LABEL[problem.type]}</div>
            <h3 className="font-mono text-lg font-semibold">{problem.problem_number}</h3>
            <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{problem.source_text}</p>
          </div>
          <button onClick={onClose} className="rounded p-1 hover:bg-accent">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {ceqs.length} {ceqs.length === 1 ? "CEQ" : "CEQs"}
          </h4>
          <Link to={`/ceq/create/${problem.id}`} onClick={onClose}>
            <Button size="sm" variant="outline">
              <Plus className="h-3.5 w-3.5" /> New
            </Button>
          </Link>
        </div>

        <div className="space-y-2">
          {ceqs.map((c) => (
            <Card key={c.id} className="p-3">
              <div className="font-medium">{c.title || "(untitled)"}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                <Badge variant="outline" className="text-[10px]">{CEQ_TYPE_LABEL[c.ceq_type]}</Badge>
                <Badge variant="outline" className="text-[10px]">{DIFFICULTY_LABEL[c.difficulty]}</Badge>
                <Badge variant="outline" className={cn("text-[10px]", STATUS_STYLES[c.status])}>
                  {STATUS_LABEL[c.status]}
                </Badge>
              </div>
              <div className="mt-2 flex gap-1">
                <Link to={`/ceq/create/${problem.id}`} onClick={onClose} className="flex-1">
                  <Button size="sm" variant="outline" className="w-full">Edit</Button>
                </Link>
                <Link to={`/ceq/tutor/${c.id}`} onClick={onClose} className="flex-1">
                  <Button size="sm" variant="ghost" className="w-full">
                    Tutor <ExternalLink className="h-3 w-3" />
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={() => onDuplicate(c)}>
                  Duplicate
                </Button>
              </div>
            </Card>
          ))}
          {ceqs.length === 0 && (
            <p className="text-xs text-muted-foreground">No CEQs yet for this problem.</p>
          )}
        </div>
      </div>
    </div>
  );
}
