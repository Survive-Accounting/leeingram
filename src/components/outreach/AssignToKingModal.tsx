import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";

type SelectedCampus = { id: string; name: string };

type Props = {
  open: boolean;
  onClose: () => void;
  campuses: SelectedCampus[];
  onAssigned?: () => void;
};

function manilaDateOnly(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function startOfManilaTodayLocal(): Date {
  // Returns a local Date at midnight matching Manila's current calendar day,
  // used only for disabling past dates in the calendar picker.
  const [y, m, d] = manilaDateOnly().split("-").map(Number);
  return new Date(y, m - 1, d);
}

function fmtDateOnly(d: Date): string {
  // The calendar gives us a Date selected in the user's local zone; store the
  // displayed calendar day verbatim as the Philippine-time due date.
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function AssignToKingModal({ open, onClose, campuses, onAssigned }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [batchName, setBatchName] = useState("");
  const [notes, setNotes] = useState("");

  const { data: kingId, isLoading: loadingKing } = useQuery({
    enabled: open,
    queryKey: ["king-va-id"],
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await (supabase as any)
        .from("va_accounts")
        .select("id, full_name, role")
        .eq("role", "lead_va")
        .order("full_name")
        .limit(1);
      if (error) throw error;
      return data?.[0]?.id ?? null;
    },
  });

  const { data: existingBatches = [] } = useQuery({
    enabled: open,
    queryKey: ["campus-assignment-batches"],
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await (supabase as any)
        .from("campuses")
        .select("assignment_batch")
        .not("assignment_batch", "is", null);
      if (error) throw error;
      return Array.from(new Set(((data ?? []) as any[]).map((r) => r.assignment_batch).filter(Boolean))).sort();
    },
  });

  const today = useMemo(() => startOfManilaTodayLocal(), []);

  const assign = useMutation({
    mutationFn: async () => {
      if (!kingId) throw new Error("King's VA account not found");
      const ids = campuses.map((c) => c.id);

      // Always write assignment metadata to campuses rows.
      const update: Record<string, any> = {
        assigned_to: "king",
        assignment_status: "assigned",
        assigned_at: new Date().toISOString(),
      };
      if (batchName.trim()) update.assignment_batch = batchName.trim();
      if (dueDate) update.due_date = fmtDateOnly(dueDate);
      if (notes.trim()) update.assignment_notes = notes.trim();

      const { error: updErr } = await (supabase as any)
        .from("campuses")
        .update(update)
        .in("id", ids);
      if (updErr) throw updErr;

      // When a Due by date is set, also pin these campuses to King's schedule
      // grid for that day (dedupe against anything already on the grid).
      let insertedIds: string[] = [];
      let iso: string | null = null;
      if (dueDate) {
        iso = fmtDateOnly(dueDate);
        const { data: existing, error: existErr } = await (supabase as any)
          .from("outreach_va_campus_assignments")
          .select("campus_id")
          .eq("va_account_id", kingId)
          .eq("assigned_for_date", iso)
          .in("campus_id", ids);
        if (existErr) throw existErr;
        const taken = new Set<string>((existing ?? []).map((r: any) => r.campus_id));
        const toInsert = ids.filter((id) => !taken.has(id));
        if (toInsert.length > 0) {
          const rows = toInsert.map((id) => ({
            va_account_id: kingId,
            campus_id: id,
            assigned_for_date: iso,
            assigned_by_email: user?.email?.toLowerCase() ?? null,
            notes: notes.trim() || null,
          }));
          const { data, error } = await (supabase as any)
            .from("outreach_va_campus_assignments")
            .insert(rows)
            .select("id");
          if (error) throw error;
          insertedIds = (data ?? []).map((r: any) => r.id);
        }
      }
      return { count: ids.length, insertedIds, iso };
    },
    onSuccess: ({ count, insertedIds, iso }) => {
      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
      qc.invalidateQueries({ queryKey: ["outreach-assigned-school-ids"] });
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
      qc.invalidateQueries({ queryKey: ["campus-assignment-batches"] });
      qc.invalidateQueries({ queryKey: ["king-campuses-for-date"] });
      qc.invalidateQueries({ queryKey: ["king-week-counts"] });
      const dateLabel = dueDate ? format(dueDate, "EEE, MMM d") : null;
      toast.success(
        `Assigned ${count} campus${count === 1 ? "" : "es"} to King` +
          (dateLabel ? ` · due ${dateLabel}` : ""),
        {
          action:
            insertedIds.length > 0
              ? {
                  label: "Undo schedule",
                  onClick: async () => {
                    const { error } = await (supabase as any)
                      .from("outreach_va_campus_assignments")
                      .delete()
                      .in("id", insertedIds);
                    if (error) toast.error(error.message);
                    else {
                      toast.success("Schedule undone");
                      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
                      qc.invalidateQueries({ queryKey: ["outreach-assigned-school-ids"] });
                      qc.invalidateQueries({ queryKey: ["king-campuses-for-date"] });
                      qc.invalidateQueries({ queryKey: ["king-week-counts"] });
                    }
                  },
                }
              : undefined,
        }
      );
      void iso;
      setDueDate(undefined);
      setBatchName("");
      setNotes("");
      onAssigned?.();
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to assign"),
  });

  const disabledDueDays = (d: Date) => d < today;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Assign {campuses.length} campus{campuses.length === 1 ? "" : "es"} to King
          </DialogTitle>
          <DialogDescription>
            Add a batch name, optional due date, and notes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="max-h-24 overflow-auto rounded border border-border bg-muted/30 p-2 text-xs">
            <ul className="space-y-0.5">
              {campuses.map((c) => (
                <li key={c.id} className="truncate">• {c.name}</li>
              ))}
            </ul>
          </div>

          <div>
            <Label>Assignment batch name (optional)</Label>
            <Input
              list="campus-batch-suggestions"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="e.g. SEC October Wave"
              className="h-9"
            />
            <datalist id="campus-batch-suggestions">
              {existingBatches.map((b) => <option key={b} value={b} />)}
            </datalist>
          </div>

          <div>
            <Label>Due by (optional)</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("h-9 w-full justify-start font-normal", !dueDate && "text-muted-foreground")}>
                  <CalendarIcon className="h-3.5 w-3.5" />
                  {dueDate ? format(dueDate, "EEE, MMM d, yyyy") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={dueDate}
                  onSelect={setDueDate}
                  disabled={disabledDueDays}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Pins these campuses to King's queue for that day.
            </p>
          </div>

          <div>
            <Label>Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Context for King…"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={assign.isPending}>Cancel</Button>
          <Button
            onClick={() => assign.mutate()}
            disabled={!kingId || assign.isPending || loadingKing || campuses.length === 0}
            className="bg-[#14213D] hover:bg-[#14213D]/90 text-white"
          >
            {assign.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CalendarIcon className="h-3.5 w-3.5" />}
            Assign {campuses.length} to King
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
