import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CeqLayout } from "@/ceq/CeqLayout";
import { duplicateCEQ, saveCEQ, useCEQs } from "@/ceq/store";
import { CHAPTERS, COURSES, SOURCE_PROBLEMS } from "@/ceq/mockData";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { STATUS_LABEL, CEQ_TYPE_LABEL, DIFFICULTY_LABEL } from "@/ceq/types";
import { ArrowLeft, Copy, Eye, EyeOff, Maximize2, Minimize2, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

type BlockKey =
  | "answer"
  | "explanation"
  | "formula_block"
  | "je_block"
  | "t_account_block"
  | "teaching_script"
  | "common_mistake"
  | "student_explanation"
  | "admin_notes";

const TEACHING_BLOCKS: { key: BlockKey; label: string }[] = [
  { key: "teaching_script", label: "Teaching Script" },
  { key: "formula_block", label: "Formula" },
  { key: "je_block", label: "Journal Entry" },
  { key: "t_account_block", label: "T-Account" },
  { key: "common_mistake", label: "Common Mistake" },
  { key: "student_explanation", label: "Student-Facing Explanation" },
  { key: "admin_notes", label: "Admin Notes" },
];

const DEFAULT_VISIBLE: Record<BlockKey, boolean> = {
  answer: false,
  explanation: false,
  formula_block: false,
  je_block: false,
  t_account_block: false,
  teaching_script: true,
  common_mistake: false,
  student_explanation: false,
  admin_notes: false,
};

export default function CeqTutor() {
  const { ceqId } = useParams();
  const navigate = useNavigate();
  const ceqs = useCEQs();
  const ceq = ceqs.find((c) => c.id === ceqId);
  const problem = ceq ? SOURCE_PROBLEMS.find((p) => p.id === ceq.source_problem_id) : null;
  const chapter = problem ? CHAPTERS.find((c) => c.id === problem.chapter_id) : null;
  const course = chapter ? COURSES.find((c) => c.id === chapter.course_id) : null;

  const [visible, setVisible] = useState<Record<BlockKey, boolean>>(DEFAULT_VISIBLE);
  const [focusMode, setFocusMode] = useState(false);

  const toggle = (k: BlockKey) => setVisible((v) => ({ ...v, [k]: !v[k] }));

  const availableBlocks = useMemo(
    () => TEACHING_BLOCKS.filter((b) => {
      const enabled =
        (b.key === "formula_block" && ceq?.include_formula) ||
        (b.key === "je_block" && ceq?.include_je) ||
        (b.key === "t_account_block" && ceq?.include_t_accounts);
      const hasContent = ceq ? String(ceq[b.key] || "").trim().length > 0 : false;
      // Optional structural blocks need flag OR content; narrative blocks need content
      if (b.key === "formula_block" || b.key === "je_block" || b.key === "t_account_block") {
        return enabled || hasContent;
      }
      return hasContent;
    }),
    [ceq],
  );

  const showAllTeaching = () => {
    const next = { ...visible };
    availableBlocks.forEach((b) => (next[b.key] = true));
    setVisible(next);
  };
  const hideAllTeaching = () => {
    const next = { ...visible };
    availableBlocks.forEach((b) => (next[b.key] = false));
    setVisible(next);
  };

  const handleDuplicate = () => {
    if (!ceq) return;
    const copy = duplicateCEQ(ceq);
    saveCEQ(copy);
    navigate(`/ceq/create/${copy.source_problem_id}`);
  };

  if (!ceq) {
    return (
      <CeqLayout>
        <p className="text-sm text-muted-foreground">CEQ not found.</p>
      </CeqLayout>
    );
  }

  const content = (
    <div className={cn("mx-auto", focusMode ? "max-w-4xl" : "max-w-5xl")}>
      {/* Top bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {chapter && (
            <Button asChild variant="ghost" size="sm">
              <Link to={`/ceq/course/${chapter.course_id}/chapter/${chapter.id}`}>
                <ArrowLeft className="mr-1 h-4 w-4" />
                Back to Chapter
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link to={`/ceq/create/${ceq.source_problem_id}`}>
              <Pencil className="mr-1 h-4 w-4" />
              Edit CEQ
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={handleDuplicate}>
            <Copy className="mr-1 h-4 w-4" />
            Duplicate
          </Button>
        </div>
        <Button variant={focusMode ? "default" : "outline"} size="sm" onClick={() => setFocusMode((f) => !f)}>
          {focusMode ? <Minimize2 className="mr-1 h-4 w-4" /> : <Maximize2 className="mr-1 h-4 w-4" />}
          {focusMode ? "Exit Focus Mode" : "Focus Mode"}
        </Button>
      </div>

      {/* Title block */}
      <div className="mb-6">
        {!focusMode && course && chapter && (
          <div className="mb-1 text-xs text-muted-foreground">
            {course.shortCode} · Ch {chapter.chapter_number} · {chapter.title}
            {problem && ` · ${problem.problem_number}`}
          </div>
        )}
        <h1 className={cn("font-bold leading-tight", focusMode ? "text-3xl" : "text-2xl")}>
          {ceq.title || "Untitled CEQ"}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge>{STATUS_LABEL[ceq.status]}</Badge>
          <Badge variant="outline">{CEQ_TYPE_LABEL[ceq.ceq_type]}</Badge>
          <Badge variant="outline">{DIFFICULTY_LABEL[ceq.difficulty]}</Badge>
          {ceq.include_formula && <Badge variant="secondary">Formula</Badge>}
          {ceq.include_je && <Badge variant="secondary">Journal Entries</Badge>}
          {ceq.include_t_accounts && <Badge variant="secondary">T-Accounts</Badge>}
          {ceq.progressive_reveal && <Badge variant="secondary">Progressive Reveal</Badge>}
        </div>
      </div>

      {/* Reveal controls */}
      <Card className="mb-6 flex flex-wrap items-center gap-2 p-3">
        <Button variant={visible.answer ? "default" : "outline"} size="sm" onClick={() => toggle("answer")}>
          {visible.answer ? <EyeOff className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}
          {visible.answer ? "Hide Answer" : "Show Answer"}
        </Button>
        <Button variant={visible.explanation ? "default" : "outline"} size="sm" onClick={() => toggle("explanation")}>
          {visible.explanation ? <EyeOff className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}
          {visible.explanation ? "Hide Explanation" : "Show Explanation"}
        </Button>
        <div className="mx-1 h-5 w-px bg-border" />
        <Button variant="ghost" size="sm" onClick={showAllTeaching}>
          Show All Teaching Blocks
        </Button>
        <Button variant="ghost" size="sm" onClick={hideAllTeaching}>
          Hide All Teaching Blocks
        </Button>
      </Card>

      {/* Student Prompt — always visible */}
      <TutorSection title="Student Prompt" size={focusMode ? "lg" : "md"}>
        <p className="whitespace-pre-wrap leading-relaxed">{ceq.student_prompt || "(no prompt)"}</p>
        {ceq.ceq_type === "multiple_choice" && ceq.mc_choices.length > 0 && (
          <ol className="mt-4 space-y-2 pl-5" type="A">
            {ceq.mc_choices.map((c) => (
              <li key={c.id} className="leading-relaxed">
                {c.text}
                {visible.answer && c.correct && (
                  <Badge className="ml-2" variant="default">Correct</Badge>
                )}
              </li>
            ))}
          </ol>
        )}
      </TutorSection>

      {visible.answer && (
        <TutorSection title="Answer" size={focusMode ? "lg" : "md"}>
          <p className="whitespace-pre-wrap leading-relaxed">{ceq.answer || "(no answer)"}</p>
        </TutorSection>
      )}

      {visible.explanation && (
        <TutorSection title="Explanation" size={focusMode ? "lg" : "md"}>
          <p className="whitespace-pre-wrap leading-relaxed">{ceq.explanation || "(no explanation)"}</p>
        </TutorSection>
      )}

      {/* Optional teaching blocks */}
      {availableBlocks.length > 0 && (
        <div className="mt-6 space-y-3">
          {availableBlocks.map((b) => (
            <Card key={b.key} className="overflow-hidden">
              <button
                type="button"
                onClick={() => toggle(b.key)}
                className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/40"
              >
                <span className="text-sm font-semibold">{b.label}</span>
                <span className="text-xs text-muted-foreground">
                  {visible[b.key] ? "Hide" : "Show"}
                </span>
              </button>
              {visible[b.key] && (
                <div className="border-t border-border px-4 py-3">
                  <p className={cn("whitespace-pre-wrap leading-relaxed", focusMode ? "text-base" : "text-sm")}>
                    {String(ceq[b.key] || "").trim() || "(empty)"}
                  </p>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  if (focusMode) {
    return (
      <div className="min-h-screen bg-background px-6 py-8 text-foreground text-base">
        {content}
      </div>
    );
  }

  return <CeqLayout>{content}</CeqLayout>;
}

function TutorSection({
  title,
  size,
  children,
}: {
  title: string;
  size: "md" | "lg";
  children: React.ReactNode;
}) {
  return (
    <Card className="mb-4 p-5">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </div>
      <div className={size === "lg" ? "text-lg" : "text-sm"}>{children}</div>
    </Card>
  );
}
