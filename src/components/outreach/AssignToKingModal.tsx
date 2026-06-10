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

type Assignee = "king" | "self";

type Props = {
  open: boolean;
  onClose: () => void;
  campuses: SelectedCampus[];
  onAssigned?: () => void;
  assignee?: Assignee;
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
  const [y, m, d] = manilaDateOnly().split("-").map(Number);
  return new Date(y, m - 1, d);
}

function fmtDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function AssignToKingModal({ open, onClose, campuses, onAssigned, assignee = "king" }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
  const [batchName, setBatchName] = useState("");
  const [notes, setNotes] = useState("");

  const assigneeLabel = assignee === "king" ? "King" : "Me";
  const assignedToValue = assignee === "king" ? "king" : "lee";

  const { data: vaId, isLoading: loadingVa } = useQuery({
    enabled: open,
    queryKey: ["assign-va-id", assignee],
    queryFn: async (): Promise<string | null> => {
      if (assignee === "king") {
        const { data, error } = await (supabase as any)
          .from("va_accounts")
          .select("id")
          .eq("role", "lead_va")
          .order("full_name")
          .limit(1);
        if (error) throw error;
        return data?.[0]?.id ?? null;
      }
      const { data, error } = await (supabase as any)
        .from("va_accounts")
        .select("id")
        .eq("role", "lee_admin")
        .limit(1);
      if (error) throw error;
      return data?.[0]?.id ?? null;
    },
  });

  // Dates already scheduled for this assignee — used to show dots on calendar.
  const { data: scheduledDates = [] } = useQuery({
    enabled: open && !!vaId,
    queryKey: ["assigned-dates", vaId],
    queryFn: async (): Promise<Date[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .select("assigned_for_date")
        .eq("va_account_id", vaId)
        .not("assigned_for_date", "is", null);
      if (error) throw error;
      const unique = Array.from(
        new Set(((data ?? []) as any[]).map((r) => r.assigned_for_date as string))
      );
      return unique.map((iso) => {
        const [y, m, d] = iso.split("-").map(Number);
        return new Date(y, m - 1, d);
      });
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
      if (!vaId) throw new Error(`${assigneeLabel}'s VA account not found`);
      const ids = campuses.map((c) => c.id);

      const update: Record<string, any> = {
        assigned_to: assignedToValue,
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

      let insertedIds: string[] = [];
      let iso: string | null = null;
      if (dueDate) {
        iso = fmtDateOnly(dueDate);
        const { data: existing, error: existErr } = await (supabase as any)
          .from("outreach_va_campus_assignments")
          .select("campus_id")
          .eq("va_account_id", vaId)
          .eq("assigned_for_date", iso)
          .in("campus_id", ids);
        if (existErr) throw existErr;
        const taken = new Set<string>((existing ?? []).map((r: any) => r.campus_id));
        const toInsert = ids.filter((id) => !taken.has(id));
        if (toInsert.length > 0) {
          const rows = toInsert.map((id) => ({
            va_account_id: vaId,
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
    onSuccess: ({ count, insertedIds }) => {
      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
      qc.invalidateQueries({ queryKey: ["outreach-assigned-school-ids"] });
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
      qc.invalidateQueries({ queryKey: ["campus-assignment-batches"] });
      qc.invalidateQueries({ queryKey: ["king-campuses-for-date"] });
      qc.invalidateQueries({ queryKey: ["king-week-counts"] });
      qc.invalidateQueries({ queryKey: ["assigned-dates"] });
      const dateLabel = dueDate ? format(dueDate, "EEE, MMM d") : null;
      toast.success(
        `Assigned ${count} campus${count === 1 ? "" : "es"} to ${assigneeLabel}` +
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
                      qc.invalidateQueries({ queryKey: ["assigned-dates"] });
                    }
                  },
                }
              : undefined,
        }
      );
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
            Assign {campuses.length} campus{campuses.length === 1 ? "" : "es"} to {assigneeLabel}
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
                  modifiers={{ scheduled: scheduledDates }}
                  modifiersClassNames={{
                    scheduled:
                      "relative after:content-[''] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-1 after:rounded-full after:bg-[#CE1126]",
                  }}
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Pins these campuses to {assigneeLabel}'s queue for that day. Red dot = day already has assignments.
            </p>
          </div>

          <div>
            <Label>Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={`Context for ${assigneeLabel}…`}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={assign.isPending}>Cancel</Button>
          <Button
            onClick={() => assign.mutate()}
            disabled={!vaId || assign.isPending || loadingVa || campuses.length === 0}
            className="bg-[#14213D] hover:bg-[#14213D]/90 text-white"
          >
            {assign.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CalendarIcon className="h-3.5 w-3.5" />}
            Assign {campuses.length} to {assigneeLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
