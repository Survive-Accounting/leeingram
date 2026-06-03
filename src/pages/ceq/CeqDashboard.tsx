import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CeqLayout } from "@/ceq/CeqLayout";
import { COURSES, CHAPTERS, SOURCE_PROBLEMS } from "@/ceq/mockData";
import { duplicateCEQ, saveCEQ, useCEQs, useCoreAssets } from "@/ceq/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CEQ_TYPE_LABEL, STATUS_LABEL, type CEQ } from "@/ceq/types";
import { ArrowRight, Copy, Pencil, Play, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export default function CeqDashboard() {
  const ceqs = useCEQs();
  const coreMap = useCoreAssets();
  const navigate = useNavigate();

  const isCore = (problemId: string) => {
    const seed = SOURCE_PROBLEMS.find((p) => p.id === problemId)?.core_asset ?? false;
    return coreMap[problemId] ?? seed;
  };

  const totals = useMemo(() => {
    const t = { drafted: 0, approved: 0, ready_to_tutor: 0, ready_to_film: 0, published: 0 };
    ceqs.forEach((c) => {
      if (c.status in t) (t as any)[c.status]++;
    });
    return { ...t, total: ceqs.length };
  }, [ceqs]);

  const recent = useMemo(
    () => [...ceqs].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)).slice(0, 8),
    [ceqs],
  );

  const readyToTutor = useMemo(
    () => ceqs.filter((c) => c.status === "ready_to_tutor" || c.status === "ready_to_film"),
    [ceqs],
  );

  const continueBuilding = useMemo(
    () => ceqs.filter((c) => c.status === "drafted").slice(0, 5),
    [ceqs],
  );

  const coreWithoutCEQ = useMemo(() => {
    const ceqProblemIds = new Set(ceqs.map((c) => c.source_problem_id));
    return SOURCE_PROBLEMS.filter((p) => isCore(p.id) && !ceqProblemIds.has(p.id)).slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ceqs, coreMap]);

  const duplicate = (ceq: CEQ) => {
    const copy = duplicateCEQ(ceq);
    saveCEQ(copy);
    navigate(`/ceq/create/${copy.source_problem_id}`);
  };

  const chapterMeta = (chapterId: string) => {
    const problemIds = SOURCE_PROBLEMS.filter((p) => p.chapter_id === chapterId).map((p) => p.id);
    const chCeqs = ceqs.filter((c) => problemIds.includes(c.source_problem_id));
    return {
      problems: problemIds.length,
      ceqs: chCeqs.length,
      core: problemIds.filter(isCore).length,
      ready: chCeqs.filter((c) => c.status === "ready_to_tutor" || c.status === "ready_to_film").length,
      published: chCeqs.filter((c) => c.status === "published").length,
    };
  };

  const problemLabel = (problemId: string) => {
    const p = SOURCE_PROBLEMS.find((x) => x.id === problemId);
    return p?.problem_number ?? "—";
  };

  const chapterFor = (problemId: string) => {
    const p = SOURCE_PROBLEMS.find((x) => x.id === problemId);
    if (!p) return null;
    const ch = CHAPTERS.find((c) => c.id === p.chapter_id);
    const course = ch ? COURSES.find((co) => co.id === ch.course_id) : null;
    return { ch, course };
  };

  return (
    <CeqLayout>
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">CEQ Workspace</h1>
          <p className="text-sm text-muted-foreground">
            Build and organize Common Exam Questions from textbook source problems.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <StatPill label="Total" value={totals.total} />
          <StatPill label="Drafted" value={totals.drafted} />
          <StatPill label="Approved" value={totals.approved} />
          <StatPill label="Ready to Tutor" value={totals.ready_to_tutor} tone="violet" />
          <StatPill label="Ready to Film" value={totals.ready_to_film} tone="violet" />
          <StatPill label="Published" value={totals.published} tone="emerald" />
        </div>
      </div>

      {/* Quick Access */}
      <div className="mb-8 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <QuickCard
          title="Continue Building"
          empty="No drafts in progress."
          items={continueBuilding.map((c) => ({
            id: c.id,
            primary: c.title || "Untitled CEQ",
            secondary: problemLabel(c.source_problem_id),
            to: `/ceq/create/${c.source_problem_id}`,
          }))}
        />
        <QuickCard
          title="Ready to Tutor"
          empty="Nothing queued for tutoring yet."
          items={readyToTutor.slice(0, 5).map((c) => ({
            id: c.id,
            primary: c.title || "Untitled CEQ",
            secondary: problemLabel(c.source_problem_id),
            to: `/ceq/tutor/${c.id}`,
          }))}
        />
        <QuickCard
          title="Recently Updated"
          empty="No CEQs yet."
          items={recent.slice(0, 5).map((c) => ({
            id: c.id,
            primary: c.title || "Untitled CEQ",
            secondary: STATUS_LABEL[c.status],
            to: `/ceq/create/${c.source_problem_id}`,
          }))}
        />
        <QuickCard
          title="Core Assets Without CEQs"
          empty="All core assets have a CEQ. Nice."
          items={coreWithoutCEQ.map((p) => {
            const meta = chapterFor(p.id);
            return {
              id: p.id,
              primary: p.problem_number,
              secondary: meta?.ch ? `Ch ${meta.ch.chapter_number} · ${meta.ch.title}` : "",
              to: meta?.ch && meta?.course ? `/ceq/course/${meta.course.id}/chapter/${meta.ch.id}` : "/ceq",
              icon: <Star className="h-3 w-3 fill-amber-500 text-amber-500" />,
            };
          })}
        />
      </div>

      {/* Courses + chapters */}
      <div className="space-y-6">
        {COURSES.map((course) => {
          const chapters = CHAPTERS.filter((c) => c.course_id === course.id);
          const courseProblemIds = SOURCE_PROBLEMS.filter((p) =>
            chapters.some((ch) => ch.id === p.chapter_id),
          ).map((p) => p.id);
          const courseCeqs = ceqs.filter((c) => courseProblemIds.includes(c.source_problem_id));
          const courseStats = {
            chapters: chapters.length,
            problems: courseProblemIds.length,
            ceqs: courseCeqs.length,
            core: courseProblemIds.filter(isCore).length,
            ready: courseCeqs.filter((c) => c.status === "ready_to_tutor" || c.status === "ready_to_film")
              .length,
            published: courseCeqs.filter((c) => c.status === "published").length,
          };

          return (
            <Card key={course.id} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-3">
                <div>
                  <div className="text-base font-semibold">{course.name}</div>
                  <div className="text-xs text-muted-foreground">{course.shortCode}</div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span>{courseStats.chapters} chapters</span>
                  <span>{courseStats.problems} source problems</span>
                  <span>{courseStats.ceqs} CEQs</span>
                  <span>{courseStats.core} core</span>
                  <span className="text-violet-600 dark:text-violet-400">
                    {courseStats.ready} ready to tutor
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {courseStats.published} published
                  </span>
                </div>
              </div>
              <div className="divide-y divide-border">
                {chapters.map((ch) => {
                  const m = chapterMeta(ch.id);
                  return (
                    <Link
                      key={ch.id}
                      to={`/ceq/course/${course.id}/chapter/${ch.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">
                          <span className="text-muted-foreground">Ch {ch.chapter_number}</span>{" "}
                          · {ch.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                          <span>{m.ceqs} CEQs</span>
                          <span>{m.core} core</span>
                          {m.ready > 0 && (
                            <span className="text-violet-600 dark:text-violet-400">
                              {m.ready} ready to tutor
                            </span>
                          )}
                          {m.published > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {m.published} published
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        Open Chapter <ArrowRight className="h-3 w-3" />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Recent CEQs */}
      <div className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Recent CEQs</h2>
        {recent.length === 0 ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">
            Start by opening a chapter and creating your first CEQ from a source problem.
          </Card>
        ) : (
          <Card className="divide-y divide-border">
            {recent.map((c) => {
              const meta = chapterFor(c.source_problem_id);
              return (
                <div key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{c.title || "Untitled CEQ"}</div>
                    <div className="mt-0.5 truncate text-xs text-muted-foreground">
                      {meta?.course?.shortCode}
                      {meta?.ch && ` · Ch ${meta.ch.chapter_number} ${meta.ch.title}`}
                      {" · "}
                      {problemLabel(c.source_problem_id)}
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {CEQ_TYPE_LABEL[c.ceq_type]}
                  </Badge>
                  <Badge className="text-[10px]">{STATUS_LABEL[c.status]}</Badge>
                  <div className="flex gap-1">
                    <Button asChild size="sm" variant="ghost">
                      <Link to={`/ceq/create/${c.source_problem_id}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="ghost">
                      <Link to={`/ceq/tutor/${c.id}`}>
                        <Play className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => duplicate(c)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </CeqLayout>
  );
}

function StatPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "violet" | "emerald";
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1",
        tone === "violet" && "border-violet-500/30",
        tone === "emerald" && "border-emerald-500/30",
      )}
    >
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function QuickCard({
  title,
  items,
  empty,
}: {
  title: string;
  empty: string;
  items: { id: string; primary: string; secondary?: string; to: string; icon?: React.ReactNode }[];
}) {
  return (
    <Card className="p-4">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((it) => (
            <li key={it.id}>
              <Link
                to={it.to}
                className="flex items-start gap-2 rounded px-1.5 py-1 hover:bg-muted/50"
              >
                {it.icon}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{it.primary}</div>
                  {it.secondary && (
                    <div className="truncate text-[11px] text-muted-foreground">{it.secondary}</div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
