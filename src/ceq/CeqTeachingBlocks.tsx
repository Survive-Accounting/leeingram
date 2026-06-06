import { useMemo, useState } from "react";
import {
  Calculator,
  Grid3x3,
  Sigma,
  Lightbulb,
  Globe2,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  X,
  Save,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  useChapterBlocks,
  useCreateBlock,
  useUpdateBlock,
  useDeleteBlock,
  type BlockType,
  type TeachingBlock,
} from "./teachingBlocks";

type CardSpec = {
  type: BlockType;
  label: string;
  icon: typeof Calculator;
  description: string;
  placeholder?: boolean;
  placeholderNote?: string;
  preserveLineBreaks?: boolean;
  hideTitle?: boolean;
};

const CARDS: CardSpec[] = [
  {
    type: "journal_entry",
    label: "Journal Entries",
    icon: Calculator,
    description: "Reusable JEs students need to memorize for this chapter.",
    placeholder: true,
    placeholderNote: "Structured JE builder coming soon. We'll pre-fill from the entries you log here.",
  },
  {
    type: "t_account",
    label: "T-Accounts",
    icon: Grid3x3,
    description: "Auto-derived from Journal Entries.",
    placeholder: true,
    placeholderNote: "Coming soon — T-Accounts will be generated from your Journal Entry blocks.",
  },
  {
    type: "formula",
    label: "Formulas to Memorize",
    icon: Sigma,
    description: "One formula per block — line breaks preserved (top/down).",
    preserveLineBreaks: true,
  },
  {
    type: "concept",
    label: "Concepts to Discuss",
    icon: Lightbulb,
    description: "Big ideas, definitions, and 'why this matters' angles.",
  },
  {
    type: "real_world",
    label: "Real World Examples",
    icon: Globe2,
    description: "Stories, companies, scenarios that bring the chapter to life.",
  },
  {
    type: "common_mistake",
    label: "Common Mistakes",
    icon: AlertTriangle,
    description: "Traps you've seen students fall into, repeatedly.",
  },
];

export function CeqTeachingBlocks({ chapterId }: { chapterId: string }) {
  const { data: blocks = [], isLoading } = useChapterBlocks(chapterId);

  const grouped = useMemo(() => {
    const m = new Map<BlockType, TeachingBlock[]>();
    for (const c of CARDS) m.set(c.type, []);
    blocks.forEach((b) => {
      if (!m.has(b.block_type)) m.set(b.block_type, []);
      m.get(b.block_type)!.push(b);
    });
    return m;
  }, [blocks]);

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        These accumulate across the <strong>whole chapter</strong>. As you review each textbook problem or tutoring note,
        add to this growing library. Blocks here feed CEQ dictation in Stage 2.
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading teaching blocks…
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {CARDS.map((spec) => (
            <BlockCard
              key={spec.type}
              spec={spec}
              chapterId={chapterId}
              items={grouped.get(spec.type) ?? []}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BlockCard({
  spec,
  chapterId,
  items,
}: {
  spec: CardSpec;
  chapterId: string;
  items: TeachingBlock[];
}) {
  const Icon = spec.icon;
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const createMut = useCreateBlock();
  const updateMut = useUpdateBlock();
  const deleteMut = useDeleteBlock();

  return (
    <Card className={cn("flex flex-col overflow-hidden", spec.placeholder && "opacity-80")}>
      <div className="flex items-start justify-between gap-2 border-b border-border bg-muted/20 px-4 py-3">
        <div className="flex items-start gap-2">
          <Icon className="mt-0.5 h-4 w-4 text-primary" />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">{spec.label}</h3>
              {spec.placeholder ? (
                <Badge variant="outline" className="text-[9px] uppercase tracking-wide">Coming soon</Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">{items.length}</Badge>
              )}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{spec.description}</p>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={spec.placeholder || adding}
          onClick={() => setAdding(true)}
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </Button>
      </div>

      <div className="flex-1 divide-y divide-border">
        {spec.placeholder ? (
          <div className="px-4 py-6 text-center text-xs text-muted-foreground">
            {spec.placeholderNote}
          </div>
        ) : (
          <>
            {adding && (
              <BlockForm
                hideTitle={spec.hideTitle}
                placeholder={
                  spec.preserveLineBreaks
                    ? "Type the formula. Line breaks preserved.\nExample:\nGross Profit\n= Net Sales\n− Cost of Goods Sold"
                    : "Type the block content…"
                }
                onCancel={() => setAdding(false)}
                onSave={async (title, body) => {
                  try {
                    await createMut.mutateAsync({
                      chapter_id: chapterId,
                      block_type: spec.type,
                      title: title || null,
                      body,
                    });
                    setAdding(false);
                    toast.success("Added");
                  } catch (e: any) {
                    toast.error(e?.message ?? "Failed to add");
                  }
                }}
                saving={createMut.isPending}
              />
            )}

            {items.length === 0 && !adding ? (
              <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                Nothing here yet. Hit <strong>+ Add</strong> to start the library.
              </div>
            ) : (
              items.map((b) =>
                editingId === b.id ? (
                  <BlockForm
                    key={b.id}
                    initialTitle={b.title ?? ""}
                    initialBody={b.body}
                    hideTitle={spec.hideTitle}
                    onCancel={() => setEditingId(null)}
                    onSave={async (title, body) => {
                      try {
                        await updateMut.mutateAsync({
                          id: b.id,
                          chapter_id: chapterId,
                          title: title || null,
                          body,
                        });
                        setEditingId(null);
                        toast.success("Updated");
                      } catch (e: any) {
                        toast.error(e?.message ?? "Failed to update");
                      }
                    }}
                    saving={updateMut.isPending}
                  />
                ) : (
                  <BlockRow
                    key={b.id}
                    block={b}
                    preserveLineBreaks={spec.preserveLineBreaks}
                    onEdit={() => setEditingId(b.id)}
                    onDelete={async () => {
                      if (!confirm("Delete this block?")) return;
                      try {
                        await deleteMut.mutateAsync({ id: b.id, chapter_id: chapterId });
                        toast.success("Deleted");
                      } catch (e: any) {
                        toast.error(e?.message ?? "Failed to delete");
                      }
                    }}
                  />
                ),
              )
            )}
          </>
        )}
      </div>
    </Card>
  );
}

function BlockRow({
  block,
  preserveLineBreaks,
  onEdit,
  onDelete,
}: {
  block: TeachingBlock;
  preserveLineBreaks?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const title = block.title?.trim() || block.body.split("\n")[0].slice(0, 80);
  return (
    <div className="group flex items-start gap-2 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{title}</div>
        {block.body && (
          <pre
            className={cn(
              "mt-1 whitespace-pre-wrap text-xs leading-snug text-muted-foreground",
              preserveLineBreaks ? "font-mono" : "font-sans",
            )}
          >
            {block.body}
          </pre>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
        <Button size="sm" variant="ghost" onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button size="sm" variant="ghost" onClick={onDelete} className="text-destructive">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function BlockForm({
  initialTitle = "",
  initialBody = "",
  hideTitle,
  placeholder,
  onSave,
  onCancel,
  saving,
}: {
  initialTitle?: string;
  initialBody?: string;
  hideTitle?: boolean;
  placeholder?: string;
  onSave: (title: string, body: string) => void | Promise<void>;
  onCancel: () => void;
  saving?: boolean;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);

  return (
    <div className="space-y-2 bg-muted/10 px-4 py-3">
      {!hideTitle && (
        <div>
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Title (optional)</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short label" />
        </div>
      )}
      <div>
        <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Body</Label>
        <Textarea
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={placeholder ?? "Type the block content…"}
          className="font-mono text-xs"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel}>
          <X className="h-3.5 w-3.5" /> Cancel
        </Button>
        <Button
          size="sm"
          disabled={saving || !body.trim()}
          onClick={() => onSave(title.trim(), body.trim())}
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save
        </Button>
      </div>
    </div>
  );
}
