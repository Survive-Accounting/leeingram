import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Loader2, Save, Copy, Trash2, Play, Wand2, BookOpen } from "lucide-react";
import { CeqLayout } from "@/ceq/CeqLayout";
import { useCEQsForAsset, useCreateCEQ, useDeleteCEQ, useDuplicateCEQ, useSaveCEQ, usePartFocus } from "@/ceq/store";
import { useChapterNotes } from "@/ceq/notes";
import { useChapterBlocks } from "@/ceq/teachingBlocks";
import { useCeqResolve } from "@/ceq/useCeqResolve";
import { ceqChapterUrl } from "@/ceq/slugs";
import { generateCEQVariants, generateCEQFromDictation, type VariantStyle } from "@/ceq/api";
import { CeqDictation } from "@/ceq/CeqDictation";
import { getInstructions, partLabel } from "@/ceq/instructions";
import { CEQ_TYPE_LABEL, DIFFICULTY_LABEL, STATUS_LABEL, type CEQ, type CEQDifficulty, type CEQStatus, type CEQType } from "@/ceq/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

// Fields the AI can fill. Used for fill-blanks-only merge.
const AI_FIELDS: (keyof Draft)[] = [
  "title",
  "student_prompt",
  "answer",
  "explanation",
  "formula_block",
  "je_block",
  "t_account_block",
  "teaching_script",
  "common_mistake",
  "student_explanation",
];

function isBlank(v: unknown): boolean {
  if (v == null) return true;
  if (typeof v === "string") return v.trim() === "";
  if (Array.isArray(v)) return v.length === 0;
  return false;
}

type MergeMode = "fill_blanks" | "overwrite";

function mergeAi(draft: Draft, ai: Partial<CEQ>, mode: MergeMode): { merged: Draft; kept: string[]; filled: string[] } {
  const merged: Draft = { ...draft };
  const kept: string[] = [];
  const filled: string[] = [];
  for (const key of AI_FIELDS) {
    const aiVal = (ai as any)[key];
    if (aiVal === undefined) continue;
    const currentBlank = isBlank((draft as any)[key]);
    if (mode === "overwrite" || currentBlank) {
      (merged as any)[key] = aiVal;
      if (!isBlank(aiVal)) filled.push(key);
    } else {
      kept.push(key);
    }
  }
  // mc_choices: only set if overwriting or currently empty
  if (Array.isArray(ai.mc_choices)) {
    const cur = (draft.mc_choices ?? []) as unknown[];
    if (mode === "overwrite" || cur.length === 0) {
      merged.mc_choices = ai.mc_choices;
    } else {
      kept.push("mc_choices");
    }
  }
  return { merged, kept, filled };
}

const VARIANT_STYLE_LABEL: Record<VariantStyle, string> = {
  same_concept_diff_numbers: "Same concept, different numbers",
  diff_ceq_type: "Same concept, different CEQ type",
  adjacent_concept: "Adjacent concept (from your common mistake/notes)",
  harder: "Harder version",
  easier: "Easier version",
};

const ALL_STYLES: VariantStyle[] = [
  "same_concept_diff_numbers",
  "diff_ceq_type",
  "adjacent_concept",
  "harder",
  "easier",
];

export default function CeqCreate() {
  const { courseSlug, chapterSlug, assetSlug } = useParams();
  const navigate = useNavigate();

  const { course, chapter, asset, isLoading: resolveLoading } = useCeqResolve({ courseSlug, chapterSlug, assetSlug });
  const teachingAssetId = asset?.id;
  const { data: existing = [] } = useCEQsForAsset(teachingAssetId);
  const { data: allFocus = [] } = usePartFocus(chapter?.id);
  const { data: chapterNotesRows = [] } = useChapterNotes(chapter?.id);
  const chapterNotes = useMemo(
    () => chapterNotesRows.filter((n) => n.ocr_status === "ready" && n.ocr_text).map((n) => n.ocr_text as string),
    [chapterNotesRows],
  );
  const { data: chapterBlocks = [] } = useChapterBlocks(chapter?.id);
  const teachingBlocksPayload = useMemo(
    () =>
      chapterBlocks
        .filter((b) => b.body && b.body.trim())
        .map((b) => ({ type: b.block_type, title: b.title, body: b.body })),
    [chapterBlocks],
  );
  const [blocksOpen, setBlocksOpen] = useState(false);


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
  const [generatingVariants, setGeneratingVariants] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [mergeMode, setMergeMode] = useState<MergeMode>("fill_blanks");

  // Variants config
  const [variantCount, setVariantCount] = useState<number>(3);
  const [variantStyles, setVariantStyles] = useState<Set<VariantStyle>>(new Set(ALL_STYLES));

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
      const { merged, kept, filled } = mergeAi(draft, result, mergeMode);
      setDraft(merged);
      if (mergeMode === "overwrite") {
        toast.success("AI draft generated — all fields overwritten");
      } else {
        const keptStr = kept.length ? `Kept: ${kept.join(", ")}` : "Nothing to preserve";
        const filledStr = filled.length ? `Filled: ${filled.join(", ")}` : "No new fields filled";
        toast.success(`AI draft merged. ${keptStr}. ${filledStr}.`);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const canGenerateVariants =
    !!activeId &&
    !isBlank(draft.student_prompt) &&
    (!isBlank(draft.teaching_script) || !isBlank(draft.common_mistake) || !isBlank(draft.student_explanation));

  const handleGenerateVariants = async () => {
    if (!activeId) {
      toast.error("Save this CEQ first, then spin off variants.");
      return;
    }
    if (variantStyles.size === 0) {
      toast.error("Pick at least one variation style.");
      return;
    }
    setGeneratingVariants(true);
    try {
      const items = await generateCEQVariants({
        teachingAssetId: asset.id,
        count: variantCount,
        styles: Array.from(variantStyles),
        seedCeq: draft,
        focusParts: focusParts.length > 0 ? focusParts : undefined,
      });
      if (!items.length) {
        toast.error("AI returned no variants. Try again.");
        return;
      }
      // Persist each as a new drafted CEQ
      for (const item of items) {
        await createMut.mutateAsync({
          teachingAssetId: asset.id,
          partial: { ...item, status: "drafted" },
        });
      }
      toast.success(`Created ${items.length} new CEQ drafts — review in the switcher above.`);
    } catch (e: any) {
      toast.error(e?.message ?? "Variant generation failed");
    } finally {
      setGeneratingVariants(false);
    }
  };

  const handleDictation = async ({
    transcript,
    mode,
    splitInto,
  }: { transcript: string; mode: "focused" | "brainstorm"; splitInto: number }) => {
    setDictating(true);
    try {
      const result = await generateCEQFromDictation({
        teachingAssetId: asset.id,
        dictation: transcript,
        splitInto: mode === "focused" ? 1 : splitInto,
        focusParts: focusParts.length > 0 ? focusParts : undefined,
        currentDraft: mode === "focused" ? draft : undefined,
        includeBlocks,
        chapterNotes: chapterNotes.length > 0 ? chapterNotes : undefined,
      });
      if (mode === "focused") {
        const ceq = (result.ceq ?? {}) as Partial<CEQ>;
        const { merged, kept, filled } = mergeAi(draft, ceq, mergeMode);
        setDraft(merged);
        toast.success(
          mergeMode === "overwrite"
            ? "Dictation applied — all fields overwritten"
            : `Dictation merged. Filled: ${filled.length ? filled.join(", ") : "none"}. Kept: ${kept.length ? kept.join(", ") : "none"}.`,
        );
      } else {
        const items = (result.ceqs ?? []) as Partial<CEQ>[];
        if (!items.length) {
          toast.error("AI returned no CEQs from the dictation.");
          return;
        }
        for (const item of items) {
          await createMut.mutateAsync({
            teachingAssetId: asset.id,
            partial: { ...item, status: "drafted" },
          });
        }
        toast.success(`Created ${items.length} new CEQ drafts from your dictation.`);
      }
    } catch (e: any) {
      toast.error(e?.message ?? "Dictation failed");
    } finally {
      setDictating(false);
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

  const toggleStyle = (s: VariantStyle) => {
    setVariantStyles((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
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

            <div className="rounded border border-border bg-muted/30 p-2">
              <Label className="text-xs">Generate mode</Label>
              <div className="mt-1 flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    checked={mergeMode === "fill_blanks"}
                    onChange={() => setMergeMode("fill_blanks")}
                  />
                  <span><strong>Fill blanks only</strong> — keeps your notes</span>
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    checked={mergeMode === "overwrite"}
                    onChange={() => setMergeMode("overwrite")}
                  />
                  <span>Overwrite everything</span>
                </label>
              </div>
            </div>

            <Button onClick={handleGenerate} disabled={generating} className="w-full">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? "Generating…" : "Generate with AI"}
            </Button>
          </Card>

          {/* Dictation */}
          <CeqDictation onUseDictation={handleDictation} busy={dictating} />

          {/* AI output / refine */}
          <Card className="space-y-3 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">CEQ Content</h3>

            <FieldArea label="Student Prompt" value={draft.student_prompt ?? ""} onChange={(v) => set("student_prompt", v)} rows={4} />
            <FieldArea label="Answer" value={draft.answer ?? ""} onChange={(v) => set("answer", v)} rows={3} />
            <FieldArea label="Explanation" value={draft.explanation ?? ""} onChange={(v) => set("explanation", v)} rows={6} mono />

            {draft.include_formula && <FieldArea label="Formula Block" value={draft.formula_block ?? ""} onChange={(v) => set("formula_block", v)} rows={3} />}
            {draft.include_je && <FieldArea label="Journal Entry Block" value={draft.je_block ?? ""} onChange={(v) => set("je_block", v)} rows={4} mono />}
            {draft.include_t_accounts && <FieldArea label="T-Account Block" value={draft.t_account_block ?? ""} onChange={(v) => set("t_account_block", v)} rows={4} mono />}
            {draft.include_teaching_script && (
              <FieldArea
                label="Teaching Script"
                hint="30-sec verbal explanation you'd say live."
                value={draft.teaching_script ?? ""}
                onChange={(v) => set("teaching_script", v)}
                rows={3}
              />
            )}
            {draft.include_common_mistake && (
              <FieldArea
                label="Common Mistake"
                hint="The trap students fall into."
                value={draft.common_mistake ?? ""}
                onChange={(v) => set("common_mistake", v)}
                rows={3}
              />
            )}
            {draft.include_student_explanation && (
              <FieldArea
                label="Student Explanation"
                hint="Plain-English concept notes and reference lists (e.g. 'current assets include cash, A/R, inventory…'). Catch-all student-facing concept block."
                value={draft.student_explanation ?? ""}
                onChange={(v) => set("student_explanation", v)}
                rows={4}
              />
            )}

            <FieldArea
              label="Admin Notes (internal)"
              hint="Internal only — never shown to students."
              value={draft.admin_notes ?? ""}
              onChange={(v) => set("admin_notes", v)}
              rows={2}
            />
          </Card>

          {/* Variants — only when this CEQ has been saved at least once */}
          <Card className="space-y-3 p-4">
            <div className="flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold">Spin off more CEQs from this one</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Use this CEQ (including your teaching script, common mistake, and concept notes) as the seed.
              Each variant is saved as a new <strong>drafted</strong> CEQ — your seed is never touched. Approve or delete them afterward.
            </p>

            <div className="grid grid-cols-[auto_1fr] items-center gap-3">
              <Label className="text-xs">Count</Label>
              <Select value={String(variantCount)} onValueChange={(v) => setVariantCount(parseInt(v, 10))}>
                <SelectTrigger className="h-8 w-24"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 3, 5].map((n) => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Variation styles</Label>
              <div className="mt-1.5 grid grid-cols-1 gap-1 text-xs">
                {ALL_STYLES.map((s) => (
                  <label key={s} className="flex items-center gap-2 rounded border border-border px-2 py-1.5 hover:bg-accent/40">
                    <Checkbox checked={variantStyles.has(s)} onCheckedChange={() => toggleStyle(s)} />
                    <span>{VARIANT_STYLE_LABEL[s]}</span>
                  </label>
                ))}
              </div>
            </div>

            {!canGenerateVariants && (
              <p className="rounded bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
                Save this CEQ with a student prompt and at least one of: teaching script, common mistake, or student explanation. That gives the AI enough seed material to produce useful variants.
              </p>
            )}

            <Button
              onClick={handleGenerateVariants}
              disabled={generatingVariants || !canGenerateVariants}
              className="w-full"
              variant="secondary"
            >
              {generatingVariants ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {generatingVariants ? "Generating variants…" : `Generate ${variantCount} variant${variantCount === 1 ? "" : "s"}`}
            </Button>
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

function FieldArea({
  label,
  value,
  onChange,
  rows = 3,
  mono,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  mono?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      {hint && <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{hint}</p>}
      <Textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className={mono ? "font-mono text-xs" : ""} />
    </div>
  );
}
