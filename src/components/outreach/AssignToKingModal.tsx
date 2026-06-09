import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SelectedCampus = { id: string; name: string };

type Props = {
  open: boolean;
  onClose: () => void;
  campuses: SelectedCampus[];
  onAssigned?: () => void;
};

function startOfTodayLocal(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function fmtDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function AssignToKingModal({ open, onClose, campuses, onAssigned }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [date, setDate] = useState<Date | undefined>(undefined);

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

  const today = useMemo(() => startOfTodayLocal(), []);

  const assign = useMutation({
    mutationFn: async () => {
      if (!kingId) throw new Error("King's VA account not found");
      if (!date) throw new Error("Pick a date first");
      const iso = fmtDateOnly(date);

      // Find existing assignments for this VA + date to skip duplicates.
      const { data: existing, error: existErr } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .select("campus_id")
        .eq("va_account_id", kingId)
        .eq("assigned_for_date", iso)
        .in("campus_id", campuses.map((c) => c.id));
      if (existErr) throw existErr;
      const taken = new Set<string>((existing ?? []).map((r: any) => r.campus_id));
      const toInsert = campuses.filter((c) => !taken.has(c.id));

      if (toInsert.length === 0) {
        return { insertedIds: [] as string[], iso };
      }

      const rows = toInsert.map((c) => ({
        va_account_id: kingId,
        campus_id: c.id,
        assigned_for_date: iso,
        assigned_by_email: user?.email?.toLowerCase() ?? null,
      }));
      const { data, error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .insert(rows)
        .select("id");
      if (error) throw error;
      return { insertedIds: (data ?? []).map((r: any) => r.id), iso };
    },
    onSuccess: ({ insertedIds, iso }) => {
      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
      qc.invalidateQueries({ queryKey: ["outreach-assigned-school-ids"] });
      const label = date ? format(date, "EEE, MMM d") : iso;
      const n = insertedIds.length;
      const skipped = campuses.length - n;
      toast.success(
        `Assigned ${n} campus${n === 1 ? "" : "es"} to King for ${label}` +
          (skipped > 0 ? ` (${skipped} already on that day)` : ""),
        {
          action:
            n > 0
              ? {
                  label: "Undo",
                  onClick: async () => {
                    const { error } = await (supabase as any)
                      .from("outreach_va_campus_assignments")
                      .delete()
                      .in("id", insertedIds);
                    if (error) toast.error(error.message);
                    else {
                      toast.success("Undone");
                      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
                      qc.invalidateQueries({ queryKey: ["outreach-assigned-school-ids"] });
                    }
                  },
                }
              : undefined,
        }
      );
      setDate(undefined);
      onAssigned?.();
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to assign"),
  });

  const disabledDays = (d: Date) => {
    const dow = d.getDay();
    if (dow === 0 || dow === 1) return true; // Sunday or Monday
    if (d < today) return true;
    return false;
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Assign {campuses.length} campus{campuses.length === 1 ? "" : "es"} to King
          </DialogTitle>
          <DialogDescription>
            Sundays and Mondays are off-days. Pick any Tue–Sat.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="max-h-32 overflow-auto rounded border border-border bg-muted/30 p-2 text-xs">
            <ul className="space-y-0.5">
              {campuses.map((c) => (
                <li key={c.id} className="truncate">• {c.name}</li>
              ))}
            </ul>
          </div>

          <div className="flex justify-center">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              disabled={disabledDays}
              initialFocus
              className="pointer-events-auto rounded-md border"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={assign.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => assign.mutate()}
            disabled={!date || !kingId || assign.isPending || loadingKing}
            className="bg-[#14213D] hover:bg-[#14213D]/90 text-white"
          >
            {assign.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CalendarIcon className="h-3.5 w-3.5" />
            )}
            {date ? `Assign to ${format(date, "EEE, MMM d")}` : "Pick a date"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
