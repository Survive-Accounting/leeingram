import { Link, useParams } from "react-router-dom";
import { CeqLayout } from "@/ceq/CeqLayout";
import { useCEQs } from "@/ceq/store";
import { SOURCE_PROBLEMS } from "@/ceq/mockData";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STATUS_LABEL } from "@/ceq/types";

export default function CeqTutor() {
  const { ceqId } = useParams();
  const ceqs = useCEQs();
  const ceq = ceqs.find((c) => c.id === ceqId);
  const problem = ceq ? SOURCE_PROBLEMS.find((p) => p.id === ceq.source_problem_id) : null;

  if (!ceq) return <CeqLayout><p>CEQ not found.</p></CeqLayout>;

  return (
    <CeqLayout>
      <div className="mb-6">
        {problem && (
          <Link to={`/ceq/create/${problem.id}`} className="text-xs text-muted-foreground hover:text-foreground">
            ← Back to source
          </Link>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{ceq.title}</h1>
          <Badge variant="outline">{ceq.ceq_type}</Badge>
          <Badge variant="outline">{ceq.difficulty}</Badge>
          <Badge variant="outline">{STATUS_LABEL[ceq.status]}</Badge>
        </div>
      </div>

      <div className="space-y-4">
        <Block label="Prompt">{ceq.student_prompt}</Block>
        <Block label="Answer">{ceq.answer}</Block>
        <Block label="Explanation">{ceq.explanation}</Block>
        {ceq.teaching_script && <Block label="Teaching Script">{ceq.teaching_script}</Block>}
        {ceq.common_mistake && <Block label="Common Mistake">{ceq.common_mistake}</Block>}
        {ceq.student_explanation && <Block label="Student-Facing Explanation">{ceq.student_explanation}</Block>}

        {(ceq.include_formula || ceq.include_je || ceq.include_t_accounts || ceq.progressive_reveal) && (
          <Card className="p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Teaching Blocks
            </div>
            <div className="flex flex-wrap gap-2">
              {ceq.include_formula && <Badge>Formula</Badge>}
              {ceq.include_je && <Badge>Journal Entry</Badge>}
              {ceq.include_t_accounts && <Badge>T-Accounts</Badge>}
              {ceq.progressive_reveal && <Badge variant="secondary">Progressive Reveal</Badge>}
            </div>
          </Card>
        )}
      </div>
    </CeqLayout>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <Card className="p-4">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{children}</p>
    </Card>
  );
}
