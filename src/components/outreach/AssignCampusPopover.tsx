import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Crown, User, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type Campus = {
  id: string;
  name: string;
  assigned_to: string | null;
  due_date: string | null;
};

type Props = {
  campus: Campus;
  children: React.ReactNode; // trigger element (the badge)
  meLabel?: string; // display label for "me", e.g. user's name
  meValue?: string; // stored value for "me", e.g. "lee"
};

function todayManila(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

export default function AssignCampusPopover({
  campus, children, meLabel = "Me", meValue = "lee",
}: Props) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const currentAssignee = (campus.assigned_to ?? "").toLowerCase();
  const initialChoice: "me" | "king" =
    currentAssignee === "king" ? "king" : "me";
  const [choice, setChoice] = useState<"me" | "king">(initialChoice);
  const [dueDate, setDueDate] = useState<string>(campus.due_date ?? "");

  useEffect(() => {
    if (open) {
      setChoice(currentAssignee === "king" ? "king" : "me");
      setDueDate(campus.due_date ?? "");
    }
  }, [open, currentAssignee, campus.due_date]);

  const save = useMutation({
    mutationFn: async () => {
      const assignee = choice === "king" ? "king" : meValue;
      const update: Record<string, any> = {
        assigned_to: assignee,
        assignment_status: "assigned",
        assigned_at: new Date().toISOString(),
        due_date: dueDate || null,
      };
      const { error: updErr } = await (supabase as any)
        .from("campuses")
        .update(update)
        .eq("id", campus.id);
      if (updErr) throw updErr;

      // If assigning to King with a due date, pin to King's day grid (dedupe).
      if (choice === "king" && dueDate) {
        const { data: king, error: kErr } = await (supabase as any)
          .from("va_accounts")
          .select("id")
          .eq("role", "lead_va")
          .order("full_name")
          .limit(1);
        if (kErr) throw kErr;
        const kingId = king?.[0]?.id;
        if (kingId) {
          const { data: existing } = await (supabase as any)
            .from("outreach_va_campus_assignments")
            .select("id")
            .eq("va_account_id", kingId)
            .eq("assigned_for_date", dueDate)
            .eq("campus_id", campus.id);
          if (!existing || existing.length === 0) {
            const { error: insErr } = await (supabase as any)
              .from("outreach_va_campus_assignments")
              .insert({
                va_account_id: kingId,
                campus_id: campus.id,
                assigned_for_date: dueDate,
              });
            if (insErr) throw insErr;
          }
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
      qc.invalidateQueries({ queryKey: ["outreach-assigned-school-ids"] });
      qc.invalidateQueries({ queryKey: ["king-campuses-for-date"] });
      qc.invalidateQueries({ queryKey: ["king-week-counts"] });
      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
      toast.success(`Assigned to ${choice === "king" ? "King" : meLabel}${dueDate ? ` · due ${dueDate}` : ""}`);
      setOpen(false);
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to assign"),
  });

  const unassign = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any)
        .from("campuses")
        .update({
          assigned_to: null,
          assignment_status: "not_assigned",
          assigned_at: null,
          due_date: null,
        })
        .eq("id", campus.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach-schools"] });
      qc.invalidateQueries({ queryKey: ["outreach-assigned-school-ids"] });
      qc.invalidateQueries({ queryKey: ["king-campuses-for-date"] });
      qc.invalidateQueries({ queryKey: ["king-week-counts"] });
      toast.success("Unassigned");
      setOpen(false);
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to unassign"),
  });

  const isAssigned = !!campus.assigned_to;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {isAssigned ? "Edit assignment" : "Assign campus"}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setChoice("me")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-sm transition",
              choice === "me"
                ? "border-[#14213D] bg-[#14213D] text-white"
                : "border-border bg-background hover:bg-muted"
            )}
          >
            <User className="h-3.5 w-3.5" /> {meLabel}
          </button>
          <button
            type="button"
            onClick={() => setChoice("king")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-sm transition",
              choice === "king"
                ? "border-[#14213D] bg-[#14213D] text-white"
                : "border-border bg-background hover:bg-muted"
            )}
          >
            <Crown className="h-3.5 w-3.5" /> King
          </button>
        </div>

        <div className="mt-3">
          <Label className="text-[11px]">Due by (optional)</Label>
          <Input
            type="date"
            value={dueDate}
            min={todayManila()}
            onChange={(e) => setDueDate(e.target.value)}
            className="h-8 text-sm"
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          {isAssigned ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => unassign.mutate()}
              disabled={unassign.isPending}
            >
              <X className="h-3.5 w-3.5" /> Unassign
            </Button>
          ) : <span />}
          <Button
            size="sm"
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="bg-[#14213D] hover:bg-[#14213D]/90 text-white"
          >
            {save.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Save
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
