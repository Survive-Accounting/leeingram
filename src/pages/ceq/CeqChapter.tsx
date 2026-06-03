import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Star, Plus, Loader2 } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import {
  useChapters,
  useCourses,
  useChapterAssets,
  useCoreFlags,
  useToggleCore,
  useAllCEQs,
} from "@/ceq/store";
import { classifySource, SOURCE_GROUP_LABEL, STATUS_LABEL, type SourceGroup, type TeachingAssetLite } from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Mode = "mark_core" | "build_ceqs";

export default function CeqChapter() {
  const { courseId, chapterId } = useParams();
  const { data: courses = [] } = useCourses();
  const { data: chapters = [] } = useChapters();
  const { data: assets = [], isLoading } = useChapterAssets(chapterId);
  const { data: coreSet = new Set<string>() } = useCoreFlags(chapterId);
  const { data: allCeqs = [] } = useAllCEQs();
  const toggleCore = useToggleCore();

  const [mode, setMode] = useState<Mode>("mark_core");

  const chapter = chapters.find((c) => c.id === chapterId);
  const course = courses.find((c) => c.id === courseId);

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

  if (!chapter || !course) {
    return (
      <CeqLayout>
        <p className="text-sm text-muted-foreground">Loading chapter…</p>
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
        </p>
      </div>

      {/* Mode tabs */}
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

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading source problems…
        </div>
      )}

      <div className="space-y-6">
        {groups.map((group) => {
          const rows = visibleAssetsFor(group);
          return (
            <section key={group}>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {SOURCE_GROUP_LABEL[group]} <span className="text-muted-foreground/60">· {rows.length}</span>
              </h2>
              {rows.length === 0 ? (
                <Card className="px-4 py-6 text-center text-xs text-muted-foreground">
                  {mode === "mark_core" ? "No source problems in this group." : "No core-marked problems in this group yet."}
                </Card>
              ) : (
                <Card className="divide-y divide-border">
                  {rows.map((a) => {
                    const isCore = coreSet.has(a.id);
                    const list = ceqsByAsset.get(a.id) ?? [];
                    return (
                      <div key={a.id} className={cn("flex items-start gap-3 px-4 py-3", isCore && list.length === 0 && mode === "build_ceqs" && "bg-amber-500/5")}>
                        <button
                          onClick={() => handleToggle(a.id)}
                          className="mt-0.5 shrink-0 rounded p-1 hover:bg-accent"
                          title={isCore ? "Unmark as core" : "Mark as core"}
                        >
                          <Star className={cn("h-4 w-4", isCore ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-medium">{a.source_number || a.asset_name}</span>
                            {list.length > 0 && (
                              <Badge variant="outline" className="text-[10px]">
                                {list.length} CEQ{list.length === 1 ? "" : "s"}
                              </Badge>
                            )}
                            {list.slice(0, 2).map((c) => (
                              <Badge key={c.id} variant="outline" className="text-[10px]">
                                {STATUS_LABEL[c.status]}
                              </Badge>
                            ))}
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.survive_problem_text}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {mode === "build_ceqs" && (
                            <Link to={`/ceq/create/${a.id}`}>
                              <Button size="sm">
                                <Plus className="h-3.5 w-3.5" />
                                {list.length === 0 ? "Create CEQ" : "Open"}
                              </Button>
                            </Link>
                          )}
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
    </CeqLayout>
  );
}
