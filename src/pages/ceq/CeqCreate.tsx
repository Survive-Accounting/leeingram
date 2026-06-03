import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronDown, ChevronRight, Plus, Trash2, Sparkles, Copy } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import { SOURCE_PROBLEMS, CHAPTERS, COURSES } from "@/ceq/mockData";
import { useCEQs, saveCEQ, deleteCEQ, newCEQ, duplicateCEQ } from "@/ceq/store";
import {
  CEQ_TYPE_LABEL,
  DIFFICULTY_LABEL,
  SOURCE_TYPE_LABEL,
  STATUS_LABEL,
  type CEQ,
  type CEQDifficulty,
  type CEQStatus,
  type CEQType,
  type MCChoice,
} from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const CEQ_TYPES: CEQType[] = [
  "multiple_choice", "short_answer", "matching", "true_false",
  "journal_entry", "calculation", "t_account", "fill_in_blank",
];
const DIFFICULTIES: CEQDifficulty[] = ["easy", "medium", "hard"];
const STATUSES: Exclude<CEQStatus, "no_ceq">[] = [
  "drafted", "approved", "ready_to_tutor", "ready_to_film", "published",
];

const THINKING_PROMPTS: Array<{ key: keyof CEQ["thinking"]; label: string; placeholder: string }> = [
  { key: "professor_testing", label: "What are professors REALLY testing here?", placeholder: "The core skill being assessed beneath the surface…" },
  { key: "common_mistakes", label: "What mistakes do students commonly make?", placeholder: "Where do students consistently slip up?" },
  { key: "confusing_wording", label: "What wording confuses students?", placeholder: "Phrases, terms, or instructions that trip them up…" },
  { key: "simple_explanation", label: "How would Lee explain this simply?", placeholder: "The one-paragraph human version…" },
  { key: "shortcut_framework", label: "What shortcut or framework works best?", placeholder: "A=L+E, mental model, decision tree…" },
  { key: "exam_memory", label: "What should students remember for the exam?", placeholder: "The non-negotiable takeaway…" },
  { key: "teaching_phrase", label: "What teaching phrase or script would work well?", placeholder: "A quote-worthy line for the tutor video…" },
];

export default function CeqCreate() {
  const { sourceProblemId } = useParams();
  const navigate = useNavigate();
  const allCeqs = useCEQs();

  const problem = SOURCE_PROBLEMS.find((p) => p.id === sourceProblemId);
  const chapter = problem ? CHAPTERS.find((c) => c.id === problem.chapter_id) : null;
  const course = chapter ? COURSES.find((c) => c.id === chapter.course_id) : null;

  const myCeqs = useMemo(
    () => allCeqs.filter((c) => c.source_problem_id === sourceProblemId),
    [allCeqs, sourceProblemId],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CEQ | null>(null);

  // Auto-select first existing CEQ, or open a fresh draft
  useEffect(() => {
    if (!problem) return;
    if (selectedId) {
      const found = allCeqs.find((c) => c.id === selectedId);
      if (found) setDraft({ ...found });
      return;
    }
    if (myCeqs.length > 0) {
      setSelectedId(myCeqs[0].id);
      setDraft({ ...myCeqs[0] });
    } else {
      setDraft(newCEQ(problem.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceProblemId]);

  if (!problem || !chapter || !course) {
    return <CeqLayout><p>Problem not found.</p></CeqLayout>;
  }
  if (!draft) return <CeqLayout><p>Loading…</p></CeqLayout>;

  const update = <K extends keyof CEQ>(key: K, value: CEQ[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const updateThinking = (key: keyof CEQ["thinking"], value: string) =>
    setDraft((d) => (d ? { ...d, thinking: { ...d.thinking, [key]: value } } : d));

  const persist = (overrides: Partial<CEQ> = {}, successMsg = "Saved") => {
    if (!draft) return;
    if (!draft.title.trim()) {
      toast.error("Title is required");
      return;
    }
    const merged = { ...draft, ...overrides };
    saveCEQ(merged);
    setSelectedId(merged.id);
    setDraft(merged);
    toast.success(successMsg);
  };

  const handleNew = () => {
    const fresh = newCEQ(problem.id);
    setSelectedId(null);
    setDraft(fresh);
  };

  const handleDuplicate = () => {
    if (!draft) return;
    const copy = duplicateCEQ(draft);
    saveCEQ(copy);
    setSelectedId(copy.id);
    setDraft(copy);
    toast.success("CEQ duplicated");
  };

  const handleSelect = (id: string) => {
    const found = allCeqs.find((c) => c.id === id);
    if (!found) return;
    setSelectedId(id);
    setDraft({ ...found });
  };

  const handleDelete = () => {
    if (!selectedId) return;
    if (!confirm("Delete this CEQ?")) return;
    deleteCEQ(selectedId);
    setSelectedId(null);
    setDraft(newCEQ(problem.id));
    toast.success("Deleted");
  };

  // Lightweight AI assist stubs
  const aiAssist = (label: string) => {
    toast.info(`${label} — AI assist will be wired up next.`);
  };

  return (
    <CeqLayout>
      {/* Breadcrumb + sibling CEQs */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/ceq/course/${course.id}/chapter/${chapter.id}`}
          className="text-xs text-muted-foreground hover:text-foreground"
        >
          ← Back to Ch {chapter.chapter_number} · {chapter.title}
        </Link>
        <div className="flex items-center gap-2">
          {myCeqs.map((c) => (
            <button
              key={c.id}
              onClick={() => handleSelect(c.id)}
              className={
                "rounded-md border px-2 py-1 text-xs transition-colors " +
                (selectedId === c.id
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:text-foreground")
              }
            >
              {c.title || "(untitled)"}
            </button>
          ))}
          <Button size="sm" variant="outline" onClick={handleNew}>
            <Plus className="h-3.5 w-3.5" /> New
          </Button>
        </div>
      </div>

      {/* SECTION 1 — Source Problem Panel */}
      <Card className="mb-6 border-l-4 border-l-primary bg-muted/30 p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <span>{course.name}</span>
          <span>·</span>
          <span>Ch {chapter.chapter_number} {chapter.title}</span>
          <span>·</span>
          <span>{SOURCE_TYPE_LABEL[problem.type]}</span>
          <span>·</span>
          <span className="font-mono">{problem.problem_number}</span>
        </div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Source Problem
        </div>
        <p className="mt-1 text-sm leading-relaxed">{problem.source_text}</p>
      </Card>

      {/* SECTION 2 — Metadata */}
      <SectionHeader title="CEQ Metadata" />
      <Card className="mb-6 p-4">
        <div className="space-y-3">
          <Field label="CEQ Title">
            <Input value={draft.title} onChange={(e) => update("title", e.target.value)} placeholder="e.g., Recording stock issuance above par" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="CEQ Type">
              <Select value={draft.ceq_type} onChange={(v) => update("ceq_type", v as CEQType)} options={CEQ_TYPES} labels={CEQ_TYPE_LABEL} />
            </Field>
            <Field label="Difficulty">
              <Select value={draft.difficulty} onChange={(v) => update("difficulty", v as CEQDifficulty)} options={DIFFICULTIES} labels={DIFFICULTY_LABEL} />
            </Field>
            <Field label="Status">
              <Select value={draft.status} onChange={(v) => update("status", v as Exclude<CEQStatus, "no_ceq">)} options={STATUSES} labels={STATUS_LABEL} />
            </Field>
          </div>
        </div>
      </Card>

      {/* SECTION 4 — Thinking / Journaling */}
      <SectionHeader
        title="Lee's Teaching Notebook"
        subtitle="Capture the professor-brain before drafting the CEQ. Skip what doesn't apply."
      />
      <Card className="mb-6 space-y-4 p-4">
        {THINKING_PROMPTS.map((p) => (
          <Field key={p.key} label={p.label}>
            <Textarea
              value={draft.thinking[p.key]}
              onChange={(v) => updateThinking(p.key, v)}
              placeholder={p.placeholder}
              rows={2}
            />
          </Field>
        ))}
      </Card>

      {/* SECTION 5 — CEQ Content */}
      <SectionHeader title="CEQ Content" />
      <Card className="mb-6 space-y-4 p-4">
        <Field label="Student Prompt">
          <Textarea value={draft.student_prompt} onChange={(v) => update("student_prompt", v)} rows={3} />
        </Field>

        {draft.ceq_type === "multiple_choice" && (
          <MultipleChoiceEditor value={draft.mc_choices} onChange={(v) => update("mc_choices", v)} />
        )}

        <Field label="Correct Answer">
          <Textarea value={draft.answer} onChange={(v) => update("answer", v)} rows={2} />
        </Field>
        <Field label="Explanation">
          <Textarea value={draft.explanation} onChange={(v) => update("explanation", v)} rows={4} />
        </Field>

        {/* SECTION 6 — AI Assist */}
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" /> AI assist:
          </span>
          {["Improve My Draft", "Simplify Explanation", "Make More Exam-Like", "Make More Student-Friendly"].map((label) => (
            <Button key={label} size="sm" variant="outline" onClick={() => aiAssist(label)}>
              {label}
            </Button>
          ))}
        </div>
      </Card>

      {/* SECTION 3 — Optional Teaching Blocks */}
      <SectionHeader title="Optional Teaching Blocks" subtitle="Expand only what this CEQ needs." />
      <div className="mb-6 space-y-2">
        <CollapsibleBlock label="Formula Block">
          <Textarea value={draft.formula_block} onChange={(v) => update("formula_block", v)} rows={3} placeholder="Formula + variables explained…" />
        </CollapsibleBlock>
        <CollapsibleBlock label="Journal Entry Block">
          <Textarea value={draft.je_block} onChange={(v) => update("je_block", v)} rows={4} placeholder="Dr / Cr lines, then a one-line why…" />
        </CollapsibleBlock>
        <CollapsibleBlock label="T-Account Block">
          <Textarea value={draft.t_account_block} onChange={(v) => update("t_account_block", v)} rows={4} placeholder="Account names + side/amount…" />
        </CollapsibleBlock>
        <CollapsibleBlock label="Teaching Script">
          <Textarea value={draft.teaching_script} onChange={(v) => update("teaching_script", v)} rows={4} placeholder="How you'd actually say it on a tutor call…" />
        </CollapsibleBlock>
        <CollapsibleBlock label="Common Mistake">
          <Textarea value={draft.common_mistake} onChange={(v) => update("common_mistake", v)} rows={3} />
        </CollapsibleBlock>
        <CollapsibleBlock label="Student-Facing Explanation">
          <Textarea value={draft.student_explanation} onChange={(v) => update("student_explanation", v)} rows={3} />
        </CollapsibleBlock>
        <CollapsibleBlock label="Admin Notes">
          <Textarea value={draft.admin_notes} onChange={(v) => update("admin_notes", v)} rows={3} placeholder="Internal only…" />
        </CollapsibleBlock>
      </div>

      {/* SECTION 7 — Whiteboard placeholders */}
      <SectionHeader title="Tutor / Whiteboard (placeholders)" subtitle="Stored only — rendering comes later." />
      <Card className="mb-6 space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Toggle label="Include Formula" checked={draft.include_formula} onChange={(v) => update("include_formula", v)} />
          <Toggle label="Include Journal Entries" checked={draft.include_je} onChange={(v) => update("include_je", v)} />
          <Toggle label="Include T-Accounts" checked={draft.include_t_accounts} onChange={(v) => update("include_t_accounts", v)} />
          <Toggle label="Progressive Reveal Enabled" checked={draft.progressive_reveal} onChange={(v) => update("progressive_reveal", v)} />
        </div>
        <Field label="Preferred Teaching Flow Notes">
          <Textarea
            value={draft.teaching_flow_notes}
            onChange={(v) => update("teaching_flow_notes", v)}
            rows={3}
            placeholder="Order to reveal, pause points, what to write first…"
          />
        </Field>
      </Card>

      {/* SECTION 8 — Save Actions */}
      <Card className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 border-primary/30 bg-card p-4 shadow-lg">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{STATUS_LABEL[draft.status]}</Badge>
          <Badge variant="outline">{CEQ_TYPE_LABEL[draft.ceq_type]}</Badge>
          <Badge variant="outline">{DIFFICULTY_LABEL[draft.difficulty]}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedId && (
            <>
              <Button size="sm" variant="ghost" onClick={handleDuplicate}>
                <Copy className="h-3.5 w-3.5" /> Duplicate
              </Button>
              <Button size="sm" variant="ghost" onClick={handleDelete}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
              <Link to={`/ceq/tutor/${selectedId}`}>
                <Button size="sm" variant="outline">Open Tutor Mode</Button>
              </Link>
            </>
          )}
          <Button size="sm" variant="outline" onClick={() => persist({}, "Draft saved")}>
            Save Draft
          </Button>
          <Button size="sm" variant="outline" onClick={() => persist({ status: "approved" }, "Approved")}>
            Save + Approve
          </Button>
          <Button size="sm" onClick={() => persist({ status: "ready_to_tutor" }, "Ready to tutor")}>
            Save + Ready to Tutor
          </Button>
        </div>
      </Card>
    </CeqLayout>
  );
}

/* ---------- Subcomponents ---------- */

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-2 mt-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {subtitle && <p className="text-xs text-muted-foreground/80">{subtitle}</p>}
    </div>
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

function Textarea({
  value, onChange, rows = 3, placeholder,
}: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-accent/40">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function CollapsibleBlock({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium hover:bg-accent/40"
      >
        <span className="flex items-center gap-2">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          {label}
        </span>
      </button>
      {open && <div className="border-t border-border px-4 py-3">{children}</div>}
    </Card>
  );
}

function MultipleChoiceEditor({
  value, onChange,
}: { value: MCChoice[]; onChange: (v: MCChoice[]) => void }) {
  const add = () => onChange([...value, { id: `c-${Date.now()}`, text: "", correct: false }]);
  const remove = (id: string) => onChange(value.filter((c) => c.id !== id));
  const patch = (id: string, p: Partial<MCChoice>) =>
    onChange(value.map((c) => (c.id === id ? { ...c, ...p } : c)));

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">Answer Choices</span>
        <Button size="sm" variant="ghost" onClick={add}>
          <Plus className="h-3.5 w-3.5" /> Add choice
        </Button>
      </div>
      <div className="space-y-2">
        {value.length === 0 && (
          <p className="text-xs text-muted-foreground">No choices yet.</p>
        )}
        {value.map((c, i) => (
          <div key={c.id} className="flex items-center gap-2">
            <span className="w-5 text-xs font-mono text-muted-foreground">{String.fromCharCode(65 + i)}.</span>
            <Input
              value={c.text}
              onChange={(e) => patch(c.id, { text: e.target.value })}
              placeholder="Choice text…"
            />
            <label className="flex items-center gap-1 text-xs text-muted-foreground">
              <input type="checkbox" checked={c.correct} onChange={(e) => patch(c.id, { correct: e.target.checked })} />
              correct
            </label>
            <Button size="sm" variant="ghost" onClick={() => remove(c.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
