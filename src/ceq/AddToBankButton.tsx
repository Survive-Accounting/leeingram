import { useState } from "react";
import { Plus, Loader2, Save, X, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useCreateBlock, type BlockType } from "./teachingBlocks";

type Option = { value: BlockType; label: string; disabled?: boolean; preserveLineBreaks?: boolean };

const OPTIONS: Option[] = [
  { value: "journal_entry", label: "Journal Entry (coming soon)", disabled: true },
  { value: "t_account", label: "T-Account (coming soon)", disabled: true },
  { value: "formula", label: "Formula to Memorize", preserveLineBreaks: true },
  { value: "concept", label: "Concept to Discuss" },
  { value: "real_world", label: "Real World Example" },
  { value: "common_mistake", label: "Common Mistake" },
];

export function AddToBankButton({
  chapterId,
  sourceAssetId,
  sourceNoteId,
  resourceLabel,
  disabled,
  size = "sm",
  variant = "default",
}: {
  chapterId: string;
  sourceAssetId?: string;
  sourceNoteId?: string;
  resourceLabel?: string;
  disabled?: boolean;
  size?: "sm" | "default";
  variant?: "default" | "outline" | "ghost";
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<BlockType>("formula");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const createMut = useCreateBlock();

  const reset = () => {
    setType("formula");
    setTitle("");
    setBody("");
  };

  const handleSave = async () => {
    if (!body.trim()) return;
    try {
      await createMut.mutateAsync({
        chapter_id: chapterId,
        block_type: type,
        title: title.trim() || null,
        body: body.trim(),
        source_asset_id: sourceAssetId ?? null,
        source_note_id: sourceNoteId ?? null,
      });
      toast.success("Added to bank");
      reset();
      setOpen(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to add");
    }
  };

  const selected = OPTIONS.find((o) => o.value === type);

  return (
    <>
      <Button
        size={size}
        variant={variant}
        disabled={disabled}
        onClick={() => setOpen(true)}
        title={disabled ? "Coming soon" : "Add to Bank"}
      >
        <Library className="h-3.5 w-3.5" />
        Add to Bank
      </Button>

      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4 text-primary" /> Add to Bank
              {resourceLabel && (
                <span className="ml-1 truncate font-mono text-xs font-normal text-muted-foreground">
                  — {resourceLabel}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Block type
              </Label>
              <Select value={type} onValueChange={(v) => setType(v as BlockType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Title (optional)
              </Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short label" />
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Body</Label>
              <Textarea
                rows={6}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={
                  selected?.preserveLineBreaks
                    ? "Type the formula. Line breaks preserved.\nExample:\nGross Profit\n= Net Sales\n− Cost of Goods Sold"
                    : "Type the block content…"
                }
                className="font-mono text-xs"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                <X className="h-3.5 w-3.5" /> Cancel
              </Button>
              <Button size="sm" disabled={createMut.isPending || !body.trim()} onClick={handleSave}>
                {createMut.isPending
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <Save className="h-3.5 w-3.5" />}
                Add to Bank
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
