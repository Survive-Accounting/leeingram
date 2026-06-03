import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Edit, Copy, Maximize2, Minimize2, Loader2 } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import { useAsset, useCEQ, useDuplicateCEQ } from "@/ceq/store";
import { CEQ_TYPE_LABEL, DIFFICULTY_LABEL, STATUS_LABEL } from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type BlockKey = "answer" | "explanation" | "formula" | "je" | "t_account" | "script" | "mistake" | "student_explanation";

const DEFAULT_VISIBLE: Record<BlockKey, boolean> = {
  answer: false,
  explanation: false,
  formula: false,
  je: false,
  t_account: false,
  script: true,
  mistake: false,
  student_explanation: false,
};

export default function CeqTutor() {
  const { ceqId } = useParams();
  const navigate = useNavigate();
  const { data: ceq, isLoading } = useCEQ(ceqId);
  const { data: asset } = useAsset(ceq?.teaching_asset_id);
  const dup = useDuplicateCEQ();

  const [visible, setVisible] = useState<Record<BlockKey, boolean>>(DEFAULT_VISIBLE);
  const [focus, setFocus] = useState(false);

  if (isLoading || !ceq) {
    return <CeqLayout><div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading CEQ…</div></CeqLayout>;
  }

  const toggle = (k: BlockKey) => setVisible((v) => ({ ...v, [k]: !v[k] }));
  const showAll = () => setVisible({ answer: true, explanation: true, formula: true, je: true, t_account: true, script: true, mistake: true, student_explanation: true });
  const hideAll = () => setVisible({ ...DEFAULT_VISIBLE, script: false });

  const handleDuplicate = async () => {
    const copy = await dup.mutateAsync(ceq.id);
    toast.success("Duplicated");
    navigate(`/ceq/create/${copy.teaching_asset_id}`);
  };

  const content = (
    <div className={cn("mx-auto space-y-4", focus ? "max-w-4xl text-lg" : "max-w-3xl")}>
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="outline">{CEQ_TYPE_LABEL[ceq.ceq_type]}</Badge>
          <Badge variant="outline">{DIFFICULTY_LABEL[ceq.difficulty]}</Badge>
          <Badge variant="outline">{STATUS_LABEL[ceq.status]}</Badge>
          {asset?.source_number && <span className="font-mono text-xs text-muted-foreground">from {asset.source_number}</span>}
        </div>
        <h1 className={cn("font-bold", focus ? "text-3xl" : "text-2xl")}>{ceq.title || "(untitled CEQ)"}</h1>
      </div>

      <Section title="Student Prompt">
        <p className="whitespace-pre-wrap">{ceq.student_prompt || "(no prompt)"}</p>
        {ceq.mc_choices?.length > 0 && (
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            {ceq.mc_choices.map((c) => <li key={c.id}>{c.text}</li>)}
          </ol>
        )}
      </Section>

      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="outline" onClick={() => toggle("answer")}>{visible.answer ? "Hide" : "Show"} Answer</Button>
        <Button size="sm" variant="outline" onClick={() => toggle("explanation")}>{visible.explanation ? "Hide" : "Show"} Explanation</Button>
        <Button size="sm" variant="ghost" onClick={showAll}>Show All Blocks</Button>
        <Button size="sm" variant="ghost" onClick={hideAll}>Hide All Blocks</Button>
      </div>

      {visible.answer && <Section title="Answer"><p className="whitespace-pre-wrap font-mono text-sm">{ceq.answer}</p></Section>}
      {visible.explanation && <Section title="Explanation"><p className="whitespace-pre-wrap font-mono text-sm">{ceq.explanation}</p></Section>}

      {ceq.include_formula && ceq.formula_block && (
        <BlockCard label="Formula" k="formula" visible={visible.formula} toggle={toggle}><pre className="whitespace-pre-wrap font-mono text-sm">{ceq.formula_block}</pre></BlockCard>
      )}
      {ceq.include_je && ceq.je_block && (
        <BlockCard label="Journal Entry" k="je" visible={visible.je} toggle={toggle}><pre className="whitespace-pre-wrap font-mono text-sm">{ceq.je_block}</pre></BlockCard>
      )}
      {ceq.include_t_accounts && ceq.t_account_block && (
        <BlockCard label="T-Accounts" k="t_account" visible={visible.t_account} toggle={toggle}><pre className="whitespace-pre-wrap font-mono text-sm">{ceq.t_account_block}</pre></BlockCard>
      )}
      {ceq.include_teaching_script && ceq.teaching_script && (
        <BlockCard label="Teaching Script" k="script" visible={visible.script} toggle={toggle}><p className="whitespace-pre-wrap">{ceq.teaching_script}</p></BlockCard>
      )}
      {ceq.include_common_mistake && ceq.common_mistake && (
        <BlockCard label="Common Mistake" k="mistake" visible={visible.mistake} toggle={toggle}><p className="whitespace-pre-wrap">{ceq.common_mistake}</p></BlockCard>
      )}
      {ceq.include_student_explanation && ceq.student_explanation && (
        <BlockCard label="Student Explanation" k="student_explanation" visible={visible.student_explanation} toggle={toggle}><p className="whitespace-pre-wrap">{ceq.student_explanation}</p></BlockCard>
      )}
    </div>
  );

  const topBar = (
    <div className="mb-4 flex items-center justify-between">
      <Link to={`/ceq/create/${ceq.teaching_asset_id}`}>
        <Button size="sm" variant="ghost"><ArrowLeft className="h-4 w-4" /> Back</Button>
      </Link>
      <div className="flex items-center gap-2">
        <Link to={`/ceq/create/${ceq.teaching_asset_id}`}><Button size="sm" variant="outline"><Edit className="h-3.5 w-3.5" /> Edit</Button></Link>
        <Button size="sm" variant="outline" onClick={handleDuplicate}><Copy className="h-3.5 w-3.5" /> Duplicate</Button>
        <Button size="sm" variant="ghost" onClick={() => setFocus((f) => !f)}>
          {focus ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          {focus ? "Exit Focus" : "Focus Mode"}
        </Button>
      </div>
    </div>
  );

  if (focus) {
    return (
      <div className="min-h-screen bg-background p-6">
        {topBar}
        {content}
      </div>
    );
  }
  return <CeqLayout>{topBar}{content}</CeqLayout>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</div>
      {children}
    </Card>
  );
}

function BlockCard({ label, k, visible, toggle, children }: { label: string; k: BlockKey; visible: boolean; toggle: (k: BlockKey) => void; children: React.ReactNode }) {
  return (
    <Card className="p-4">
      <button onClick={() => toggle(k)} className="mb-2 flex w-full items-center justify-between text-left">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">{visible ? "Hide" : "Show"}</span>
      </button>
      {visible && children}
    </Card>
  );
}
