import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CeqLayout } from "@/ceq/CeqLayout";
import { SOURCE_PROBLEMS, CHAPTERS } from "@/ceq/mockData";
import { useCEQs, saveCEQ, deleteCEQ, newCEQ } from "@/ceq/store";
import { STATUS_LABEL, type CEQ, type CEQDifficulty, type CEQType, type CEQStatus } from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const CEQ_TYPES: CEQType[] = ["concept", "calculation", "journal_entry", "analysis"];
const DIFFICULTIES: CEQDifficulty[] = ["easy", "medium", "hard"];
const STATUSES: Exclude<CEQStatus, "no_ceq">[] = [
  "drafted", "approved", "ready_to_tutor", "ready_to_film", "published",
];

export default function CeqCreate() {
  const { sourceProblemId } = useParams();
  const allCeqs = useCEQs();
  const problem = SOURCE_PROBLEMS.find((p) => p.id === sourceProblemId);
  const chapter = problem ? CHAPTERS.find((c) => c.id === problem.chapter_id) : null;
  const myCeqs = useMemo(
    () => allCeqs.filter((c) => c.source_problem_id === sourceProblemId),
    [allCeqs, sourceProblemId],
  );

  const [draft, setDraft] = useState<CEQ | null>(null);

  if (!problem) {
    return <CeqLayout><p>Problem not found.</p></CeqLayout>;
  }

  const startNew = () => setDraft(newCEQ(problem.id));
  const editExisting = (c: CEQ) => setDraft({ ...c });

  const handleSave = () => {
    if (!draft) return;
    if (!draft.title.trim()) {
      toast.error("Title is required");
      return;
    }
    saveCEQ(draft);
    toast.success("CEQ saved");
    setDraft(null);
  };

  const update = <K extends keyof CEQ>(key: K, value: CEQ[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  return (
    <CeqLayout>
      <div className="mb-6">
        <Link
          to={chapter ? `/ceq/course/${chapter.course_id}/chapter/${chapter.id}` : "/ceq"}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          ← Chapter
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Source: {problem.problem_number}</h1>
      </div>

      <Card className="mb-6 p-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Source Problem
        </div>
        <p className="mt-2 text-sm leading-relaxed">{problem.source_text}</p>
      </Card>

      {/* Existing CEQs */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            CEQs ({myCeqs.length})
          </h2>
          {!draft && <Button size="sm" onClick={startNew}>+ New CEQ</Button>}
        </div>
        {myCeqs.length === 0 && !draft && (
          <p className="text-sm text-muted-foreground">No CEQs yet for this problem.</p>
        )}
        <div className="space-y-2">
          {myCeqs.map((c) => (
            <Card key={c.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{c.title || "(untitled)"}</span>
                  <Badge variant="outline">{c.ceq_type}</Badge>
                  <Badge variant="outline">{c.difficulty}</Badge>
                  <Badge variant="outline">{STATUS_LABEL[c.status]}</Badge>
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{c.student_prompt}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link to={`/ceq/tutor/${c.id}`}>
                  <Button size="sm" variant="outline">Tutor</Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={() => editExisting(c)}>Edit</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (confirm("Delete this CEQ?")) {
                      deleteCEQ(c.id);
                      toast.success("Deleted");
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Editor */}
      {draft && (
        <Card className="p-4">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {myCeqs.find((c) => c.id === draft.id) ? "Edit CEQ" : "New CEQ"}
          </h2>

          <div className="space-y-4">
            <Field label="Title">
              <Input value={draft.title} onChange={(e) => update("title", e.target.value)} />
            </Field>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Type">
                <Select value={draft.ceq_type} onChange={(v) => update("ceq_type", v as CEQType)} options={CEQ_TYPES} />
              </Field>
              <Field label="Difficulty">
                <Select value={draft.difficulty} onChange={(v) => update("difficulty", v as CEQDifficulty)} options={DIFFICULTIES} />
              </Field>
              <Field label="Status">
                <Select value={draft.status} onChange={(v) => update("status", v as Exclude<CEQStatus, "no_ceq">)} options={STATUSES} labels={STATUS_LABEL} />
              </Field>
            </div>

            <Field label="Student Prompt">
              <Textarea value={draft.student_prompt} onChange={(v) => update("student_prompt", v)} />
            </Field>
            <Field label="Answer">
              <Textarea value={draft.answer} onChange={(v) => update("answer", v)} />
            </Field>
            <Field label="Explanation">
              <Textarea value={draft.explanation} onChange={(v) => update("explanation", v)} />
            </Field>
            <Field label="Teaching Script">
              <Textarea value={draft.teaching_script} onChange={(v) => update("teaching_script", v)} />
            </Field>
            <Field label="Common Mistake">
              <Textarea value={draft.common_mistake} onChange={(v) => update("common_mistake", v)} />
            </Field>
            <Field label="Student-Facing Explanation">
              <Textarea value={draft.student_explanation} onChange={(v) => update("student_explanation", v)} />
            </Field>
            <Field label="Admin Notes">
              <Textarea value={draft.admin_notes} onChange={(v) => update("admin_notes", v)} />
            </Field>

            <div className="grid grid-cols-2 gap-2">
              <Toggle label="Include Formula" checked={draft.include_formula} onChange={(v) => update("include_formula", v)} />
              <Toggle label="Include Journal Entry" checked={draft.include_je} onChange={(v) => update("include_je", v)} />
              <Toggle label="Include T-Accounts" checked={draft.include_t_accounts} onChange={(v) => update("include_t_accounts", v)} />
              <Toggle label="Progressive Reveal" checked={draft.progressive_reveal} onChange={(v) => update("progressive_reveal", v)} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
              <Button onClick={handleSave}>Save CEQ</Button>
            </div>
          </div>
        </Card>
      )}
    </CeqLayout>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Textarea({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={3}
      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    />
  );
}

function Select({
  value, onChange, options, labels,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  labels?: Record<string, string>;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {options.map((o) => (
        <option key={o} value={o}>{labels?.[o] ?? o}</option>
      ))}
    </select>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
