import { Link } from "react-router-dom";
import { CeqLayout } from "@/ceq/CeqLayout";
import { COURSES, CHAPTERS, SOURCE_PROBLEMS } from "@/ceq/mockData";
import { useCEQs } from "@/ceq/store";
import { Card } from "@/components/ui/card";

export default function CeqDashboard() {
  const ceqs = useCEQs();

  return (
    <CeqLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">CEQ Workspace</h1>
        <p className="text-sm text-muted-foreground">
          Build and organize Common Exam Questions from textbook source problems.
        </p>
      </div>

      <div className="space-y-6">
        {COURSES.map((course) => {
          const chapters = CHAPTERS.filter((c) => c.course_id === course.id);
          return (
            <section key={course.id}>
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="text-lg font-semibold">{course.name}</h2>
                <span className="text-xs text-muted-foreground">{course.shortCode}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {chapters.map((ch) => {
                  const problemIds = SOURCE_PROBLEMS.filter((p) => p.chapter_id === ch.id).map((p) => p.id);
                  const ceqCount = ceqs.filter((c) => problemIds.includes(c.source_problem_id)).length;
                  const published = ceqs.filter(
                    (c) => problemIds.includes(c.source_problem_id) && c.status === "published",
                  ).length;
                  return (
                    <Link key={ch.id} to={`/ceq/course/${course.id}/chapter/${ch.id}`}>
                      <Card className="p-4 transition-colors hover:border-primary">
                        <div className="text-xs text-muted-foreground">Chapter {ch.chapter_number}</div>
                        <div className="mt-1 font-medium">{ch.title}</div>
                        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                          <span>{ceqCount} CEQs</span>
                          <span>{published} published</span>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </CeqLayout>
  );
}
