import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Loader2, Sparkles, Save, Copy, Trash2, Play } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import { useCEQsForAsset, useCreateCEQ, useDeleteCEQ, useDuplicateCEQ, useSaveCEQ, usePartFocus } from "@/ceq/store";
import { useCeqResolve } from "@/ceq/useCeqResolve";
import { ceqChapterUrl } from "@/ceq/slugs";
import { generateCEQDraft } from "@/ceq/api";
import { getInstructions, partLabel } from "@/ceq/instructions";
import { CEQ_TYPE_LABEL, DIFFICULTY_LABEL, STATUS_LABEL, type CEQ, type CEQDifficulty, type CEQStatus, type CEQType } from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

type Draft = Partial<CEQ> & { teaching_asset_id: string };

const BLANK_DRAFT = (assetId: string): Draft => ({
  teaching_asset_id: assetId,
  title: "",
  ceq_type: "short_answer",
  difficulty: "medium",
  status: "drafted",
  draft_instruction: "",
  student_prompt: "",
  answer: "",
  explanation: "",
  mc_choices: [],
  formula_block: "",
  je_block: "",
  t_account_block: "",
  teaching_script: "",
  common_mistake: "",
  student_explanation: "",
  admin_notes: "",
  include_formula: false,
  include_je: false,
  include_t_accounts: false,
  include_teaching_script: true,
  include_common_mistake: false,
  include_student_explanation: false,
  progressive_reveal: false,
});

export default function CeqCreate() {
  const { courseSlug, chapterSlug, assetSlug } = useParams();
  const navigate = useNavigate();

  const { course, chapter, asset, isLoading: resolveLoading } = useCeqResolve({ courseSlug, chapterSlug, assetSlug });
  const teachingAssetId = asset?.id;
  const { data: existing = [] } = useCEQsForAsset(teachingAssetId);
  const { data: allFocus = [] } = usePartFocus(chapter?.id);

  // Build focus parts for this asset by mapping focused indexes onto the parsed instruction list
  const focusParts = useMemo(() => {
    if (!asset) return [] as { index: number; label: string; text: string }[];
    const focused = new Set(
      allFocus.filter((f) => f.teaching_asset_id === asset.id).map((f) => f.part_index),
    );
    if (focused.size === 0) return [];
    const instructions = getInstructions(asset as any);
    return instructions
      .map((text, index) => ({ index, label: partLabel(text, index), text }))
      .filter((p) => focused.has(p.index));
  }, [asset, allFocus]);

  const createMut = useCreateCEQ();
  const saveMut = useSaveCEQ();
  const dupMut = useDuplicateCEQ();
  const delMut = useDeleteCEQ();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(BLANK_DRAFT(teachingAssetId ?? ""));
  const [generating, setGenerating] = useState(false);

  // Load active ceq into draft; for new drafts, prefill with focus parts when present
  useEffect(() => {
    if (activeId) {
      const found = existing.find((c) => c.id === activeId);
      if (found) setDraft(found);
    } else if (teachingAssetId) {
      const blank = BLANK_DRAFT(teachingAssetId);
      if (focusParts.length > 0 && !blank.draft_instruction) {
        blank.draft_instruction =
          "Focus on:\n" + focusParts.map((p) => `${p.label} ${p.text}`).join("\n");
      }
      setDraft(blank);
    }
  }, [activeId, existing, teachingAssetId, focusParts]);

  if (resolveLoading) {
    return <CeqLayout><div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading source problem…</div></CeqLayout>;
  }
  if (!asset) {
    return <CeqLayout><p className="text-sm text-muted-foreground">Source problem not found.</p></CeqLayout>;
  }

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const includeBlocks = {
    formula: !!draft.include_formula,
    je: !!draft.include_je,
    t_accounts: !!draft.include_t_accounts,
    teaching_script: !!draft.include_teaching_script,
    common_mistake: !!draft.include_common_mistake,
    student_explanation: !!draft.include_student_explanation,
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const result = await generateCEQDraft({
        teachingAssetId: asset.id,
        ceqType: draft.ceq_type ?? "short_answer",
        difficulty: draft.difficulty ?? "medium",
        draftInstruction: draft.draft_instruction ?? "",
        title: draft.title,
        includeBlocks,
        focusParts: focusParts.length > 0 ? focusParts : undefined,
      });
      setDraft((d) => ({ ...d, ...result }));
      toast.success(
        focusParts.length > 0
          ? `AI draft generated — scoped to ${focusParts.map((p) => p.label).join(", ")}`
          : "AI draft generated — refine as needed",
      );
    } catch (e: any) {
      toast.error(e?.message ?? "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (afterAction?: "tutor") => {
    try {
      if (activeId) {
        await saveMut.mutateAsync({ ...draft, id: activeId });
        toast.success("Saved");
        if (afterAction === "tutor") navigate(`/ceq/tutor/${activeId}`);
      } else {
        const created = await createMut.mutateAsync({ teachingAssetId: asset.id, partial: draft });
        setActiveId(created.id);
        toast.success("CEQ created");
        if (afterAction === "tutor") navigate(`/ceq/tutor/${created.id}`);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Save failed");
    }
  };

  const handleDuplicate = async () => {
    if (!activeId) return;
    const copy = await dupMut.mutateAsync(activeId);
    setActiveId(copy.id);
    toast.success("Duplicated");
  };

  const handleDelete = async () => {
    if (!activeId) return;
    if (!confirm("Delete this CEQ?")) return;
    await delMut.mutateAsync(activeId);
    setActiveId(null);
    setDraft(BLANK_DRAFT(asset.id));
    toast.success("Deleted");
  };

  return (
    <CeqLayout>
      <div className="mb-4">
        {chapter && course ? (
          <Link to={ceqChapterUrl(course, chapter)} className="text-xs text-muted-foreground hover:text-foreground">
            ← Ch {chapter.chapter_number} · {chapter.chapter_name}
          </Link>
        ) : (
          <Link to="/ceq" className="text-xs text-muted-foreground hover:text-foreground">← Dashboard</Link>
        )}
        <h1 className="mt-1 font-mono text-lg font-semibold">{asset.source_number || asset.asset_name}</h1>
        {focusParts.length > 0 && (
          <div className="mt-2 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            <span className="font-semibold">CEQ scoped to focused parts:</span>{" "}
            {focusParts.map((p) => p.label).join(", ")}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* LEFT — source */}
        <Card className="p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Textbook Source</h2>
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Instruction</div>
              <p className="whitespace-pre-wrap">{asset.survive_problem_text}</p>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Solution</div>
              <p className="whitespace-pre-wrap font-mono text-xs">{asset.survive_solution_text}</p>
            </div>
            {asset.journal_entry_block && (
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">JE Block</div>
                <pre className="whitespace-pre-wrap rounded bg-muted p-2 font-mono text-xs">{asset.journal_entry_block}</pre>
              </div>
            )}
          </div>
        </Card>

        {/* RIGHT — CEQ form */}
        <div className="space-y-4">
          {/* CEQ switcher */}
          {existing.length > 0 && (
            <Card className="p-3">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Existing CEQs for this problem</div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setActiveId(null)}
                  className={`rounded border px-2 py-1 text-xs ${!activeId ? "border-primary bg-primary/10" : "border-border text-muted-foreground"}`}
                >
                  + New
                </button>
                {existing.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveId(c.id)}
                    className={`rounded border px-2 py-1 text-xs ${activeId === c.id ? "border-primary bg-primary/10" : "border-border text-muted-foreground"}`}
                  >
                    {c.title || "(untitled)"} · {STATUS_LABEL[c.status]}
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Form */}
          <Card className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={draft.ceq_type} onValueChange={(v) => set("ceq_type", v as CEQType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(CEQ_TYPE_LABEL) as CEQType[]).map((t) => (
                      <SelectItem key={t} value={t}>{CEQ_TYPE_LABEL[t]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Difficulty</Label>
                <Select value={draft.difficulty} onValueChange={(v) => set("difficulty", v as CEQDifficulty)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(DIFFICULTY_LABEL) as CEQDifficulty[]).map((d) => (
                      <SelectItem key={d} value={d}>{DIFFICULTY_LABEL[d]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Title (optional)</Label>
              <Input value={draft.title ?? ""} onChange={(e) => set("title", e.target.value)} placeholder="Short title for this CEQ" />
            </div>

            <div>
              <Label>Draft instruction <span className="text-muted-foreground">(what you want the CEQ to test)</span></Label>
              <Textarea
                rows={3}
                value={draft.draft_instruction ?? ""}
                onChange={(e) => set("draft_instruction", e.target.value)}
                placeholder="e.g. Issue 2,000 shares of $5 par common at $18. Test that they split par vs APIC correctly."
              />
            </div>

            <div>
              <Label>Teaching blocks to include</Label>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-sm">
                <BlockToggle label="Formula" checked={!!draft.include_formula} onChange={(v) => set("include_formula", v)} />
                <BlockToggle label="Journal Entry" checked={!!draft.include_je} onChange={(v) => set("include_je", v)} />
                <BlockToggle label="T-Accounts" checked={!!draft.include_t_accounts} onChange={(v) => set("include_t_accounts", v)} />
                <BlockToggle label="Teaching Script" checked={!!draft.include_teaching_script} onChange={(v) => set("include_teaching_script", v)} />
                <BlockToggle label="Common Mistake" checked={!!draft.include_common_mistake} onChange={(v) => set("include_common_mistake", v)} />
                <BlockToggle label="Student Explanation" checked={!!draft.include_student_explanation} onChange={(v) => set("include_student_explanation", v)} />
                <BlockToggle label="Progressive Reveal" checked={!!draft.progressive_reveal} onChange={(v) => set("progressive_reveal", v)} />
              </div>
            </div>

            <Button onClick={handleGenerate} disabled={generating} className="w-full">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? "Generating…" : "Generate with AI"}
            </Button>
          </Card>

          {/* AI output / refine */}
          <Card className="space-y-3 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">CEQ Content</h3>

            <FieldArea label="Student Prompt" value={draft.student_prompt ?? ""} onChange={(v) => set("student_prompt", v)} rows={4} />
            <FieldArea label="Answer" value={draft.answer ?? ""} onChange={(v) => set("answer", v)} rows={3} />
            <FieldArea label="Explanation" value={draft.explanation ?? ""} onChange={(v) => set("explanation", v)} rows={6} mono />

            {draft.include_formula && <FieldArea label="Formula Block" value={draft.formula_block ?? ""} onChange={(v) => set("formula_block", v)} rows={3} />}
            {draft.include_je && <FieldArea label="Journal Entry Block" value={draft.je_block ?? ""} onChange={(v) => set("je_block", v)} rows={4} mono />}
            {draft.include_t_accounts && <FieldArea label="T-Account Block" value={draft.t_account_block ?? ""} onChange={(v) => set("t_account_block", v)} rows={4} mono />}
            {draft.include_teaching_script && <FieldArea label="Teaching Script" value={draft.teaching_script ?? ""} onChange={(v) => set("teaching_script", v)} rows={3} />}
            {draft.include_common_mistake && <FieldArea label="Common Mistake" value={draft.common_mistake ?? ""} onChange={(v) => set("common_mistake", v)} rows={3} />}
            {draft.include_student_explanation && <FieldArea label="Student Explanation" value={draft.student_explanation ?? ""} onChange={(v) => set("student_explanation", v)} rows={3} />}

            <FieldArea label="Admin Notes (internal)" value={draft.admin_notes ?? ""} onChange={(v) => set("admin_notes", v)} rows={2} />
          </Card>

          {/* Status + actions */}
          <Card className="flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <Select value={draft.status} onValueChange={(v) => set("status", v as CEQStatus)}>
                <SelectTrigger className="h-8 w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(STATUS_LABEL) as CEQStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeId && (
                <>
                  <Button size="sm" variant="ghost" onClick={handleDuplicate}><Copy className="h-3.5 w-3.5" /> Duplicate</Button>
                  <Button size="sm" variant="ghost" onClick={handleDelete} className="text-destructive"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
                </>
              )}
              <Button size="sm" variant="outline" onClick={() => handleSave()}><Save className="h-3.5 w-3.5" /> Save</Button>
              <Button size="sm" onClick={() => handleSave("tutor")}><Play className="h-3.5 w-3.5" /> Save & Tutor</Button>
            </div>
          </Card>
        </div>
      </div>
    </CeqLayout>
  );
}

function BlockToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 rounded border border-border px-2 py-1.5 hover:bg-accent/40">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(!!v)} />
      <span>{label}</span>
    </label>
  );
}

function FieldArea({ label, value, onChange, rows = 3, mono }: { label: string; value: string; onChange: (v: string) => void; rows?: number; mono?: boolean }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className={mono ? "font-mono text-xs" : ""} />
    </div>
  );
}
