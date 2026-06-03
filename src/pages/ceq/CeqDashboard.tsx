import { Link } from "react-router-dom";
import { CeqLayout } from "@/ceq/CeqLayout";
import { useAllCEQs, useChapters, useCourses } from "@/ceq/store";
import { STATUS_LABEL } from "@/ceq/types";
import { ceqChapterUrl, COURSE_SLUG_BY_ID } from "@/ceq/slugs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function CeqDashboard() {
  const { data: courses = [] } = useCourses();
  const { data: chapters = [] } = useChapters();
  const { data: ceqs = [] } = useAllCEQs();

  const ceqsByChapter = new Map<string, number>();
  // need chapter via teaching_asset — for now, just count totals; per-chapter shown elsewhere
  ceqs.forEach(() => { /* placeholder */ });

  const stats = {
    total: ceqs.length,
    drafted: ceqs.filter((c) => c.status === "drafted").length,
    approved: ceqs.filter((c) => c.status === "approved").length,
    readyTutor: ceqs.filter((c) => c.status === "ready_to_tutor").length,
    readyFilm: ceqs.filter((c) => c.status === "ready_to_film").length,
    published: ceqs.filter((c) => c.status === "published").length,
  };

  return (
    <CeqLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">CEQ Command Center</h1>
        <p className="text-sm text-muted-foreground">Build Common Exam Questions from textbook problems.</p>
      </div>

      {/* Status pills */}
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <StatPill label="Total" value={stats.total} />
        <StatPill label="Drafted" value={stats.drafted} tone="amber" />
        <StatPill label="Approved" value={stats.approved} tone="blue" />
        <StatPill label="Ready to Tutor" value={stats.readyTutor} tone="violet" />
        <StatPill label="Ready to Film" value={stats.readyFilm} tone="orange" />
        <StatPill label="Published" value={stats.published} tone="emerald" />
      </div>

      {/* Courses → chapters */}
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Courses</h2>
      <div className="mb-8 space-y-4">
        {courses.map((course) => {
          const courseChapters = chapters
            .filter((c) => c.course_id === course.id)
            .sort((a, b) => a.chapter_number - b.chapter_number);
          return (
            <Card key={course.id} className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{course.course_name}</h3>
                  <p className="text-xs text-muted-foreground">{course.code} · {courseChapters.length} chapters</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
                {courseChapters.map((ch) => (
                  <Link
                    key={ch.id}
                    to={ceqChapterUrl(course, ch)}
                    className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm hover:bg-accent/40"
                  >
                    <span className="truncate">
                      <span className="font-mono text-xs text-muted-foreground">Ch {ch.chapter_number}</span>{" "}
                      <span>{ch.chapter_name}</span>
                    </span>
                    <span className="ml-2 text-xs text-muted-foreground">→</span>
                  </Link>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Recent CEQs */}
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Recent CEQs</h2>
      {ceqs.length === 0 ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          No CEQs yet. Pick a chapter above, mark which textbook problems are core, then build CEQs from them.
        </Card>
      ) : (
        <Card className="divide-y divide-border">
          {ceqs.slice(0, 8).map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{c.title || "(untitled)"}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Updated {new Date(c.updated_at).toLocaleString()}
                </div>
              </div>
              <Badge variant="outline" className="text-[10px]">{STATUS_LABEL[c.status]}</Badge>
              <Link to={`/ceq/create/${c.teaching_asset_id}`} className="text-xs text-primary hover:underline">Edit</Link>
              <Link to={`/ceq/tutor/${c.id}`} className="text-xs text-primary hover:underline">Tutor</Link>
            </div>
          ))}
        </Card>
      )}
    </CeqLayout>
  );
}

function StatPill({ label, value, tone }: { label: string; value: number; tone?: "amber" | "blue" | "violet" | "orange" | "emerald" }) {
  const color =
    tone === "amber" ? "text-amber-600"
    : tone === "blue" ? "text-blue-600"
    : tone === "violet" ? "text-violet-600"
    : tone === "orange" ? "text-orange-600"
    : tone === "emerald" ? "text-emerald-600"
    : "text-foreground";
  return (
    <Card className="px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={`text-xl font-semibold ${color}`}>{value}</div>
    </Card>
  );
}
