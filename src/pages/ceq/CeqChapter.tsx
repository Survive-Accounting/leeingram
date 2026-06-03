import { Link, useParams } from "react-router-dom";
import { CeqLayout } from "@/ceq/CeqLayout";
import { CHAPTERS, COURSES, SOURCE_PROBLEMS } from "@/ceq/mockData";
import { useCEQs } from "@/ceq/store";
import { SOURCE_TYPE_LABEL, STATUS_LABEL, type SourceProblemType, type CEQStatus } from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";

const STATUS_STYLES: Record<CEQStatus, string> = {
  no_ceq: "bg-muted text-muted-foreground",
  drafted: "bg-amber-500/15 text-amber-600",
  approved: "bg-blue-500/15 text-blue-600",
  ready_to_tutor: "bg-violet-500/15 text-violet-600",
  ready_to_film: "bg-orange-500/15 text-orange-600",
  published: "bg-emerald-500/15 text-emerald-600",
};

function pickHighestStatus(statuses: CEQStatus[]): CEQStatus {
  const order: CEQStatus[] = [
    "no_ceq", "drafted", "approved", "ready_to_tutor", "ready_to_film", "published",
  ];
  let best: CEQStatus = "no_ceq";
  for (const s of statuses) if (order.indexOf(s) > order.indexOf(best)) best = s;
  return best;
}

export default function CeqChapter() {
  const { courseId, chapterId } = useParams();
  const ceqs = useCEQs();
  const chapter = CHAPTERS.find((c) => c.id === chapterId);
  const course = COURSES.find((c) => c.id === courseId);
  const problems = SOURCE_PROBLEMS.filter((p) => p.chapter_id === chapterId);

  if (!chapter || !course) {
    return (
      <CeqLayout>
        <p className="text-sm text-muted-foreground">Chapter not found.</p>
      </CeqLayout>
    );
  }

  const sections: SourceProblemType[] = ["brief_exercise", "exercise", "problem"];

  return (
    <CeqLayout>
      <div className="mb-6">
        <Link to="/ceq" className="text-xs text-muted-foreground hover:text-foreground">
          ← Dashboard
        </Link>
        <h1 className="mt-1 text-2xl font-bold">
          Ch {chapter.chapter_number} · {chapter.title}
        </h1>
        <p className="text-sm text-muted-foreground">{course.name}</p>
      </div>

      <div className="space-y-6">
        {sections.map((type) => {
          const rows = problems.filter((p) => p.type === type);
          return (
            <section key={type}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {SOURCE_TYPE_LABEL[type]}
              </h2>
              <Card className="divide-y divide-border">
                {rows.map((p) => {
                  const myCeqs = ceqs.filter((c) => c.source_problem_id === p.id);
                  const status: CEQStatus =
                    myCeqs.length === 0
                      ? "no_ceq"
                      : pickHighestStatus(myCeqs.map((c) => c.status));
                  return (
                    <Link
                      key={p.id}
                      to={`/ceq/create/${p.id}`}
                      className="flex items-start justify-between gap-4 px-4 py-3 hover:bg-accent/50"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-medium">{p.problem_number}</span>
                          {p.core_asset && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{p.source_text}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-xs text-muted-foreground">{myCeqs.length} CEQ</span>
                        <Badge variant="outline" className={STATUS_STYLES[status]}>
                          {STATUS_LABEL[status]}
                        </Badge>
                      </div>
                    </Link>
                  );
                })}
              </Card>
            </section>
          );
        })}
      </div>
    </CeqLayout>
  );
}
