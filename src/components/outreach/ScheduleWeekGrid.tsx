import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { addDays, format, startOfWeek } from "date-fns";
import {
  ChevronLeft, ChevronRight, Plus, X, Copy, Trash2, Loader2, Search,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// ============================================================
// TYPES
// ============================================================
type Va = { id: string; full_name: string; email: string; role: string };
type Campus = {
  id: string;
  slug: string;
  name: string;
  state: string | null;
  priority_tier: string | null;
};
type Assignment = {
  id: string;
  va_account_id: string;
  campus_id: string;
  assigned_for_date: string; // ISO yyyy-mm-dd
  notes: string | null;
  campus: Campus | null;
};

// ============================================================
// HELPERS
// ============================================================
function fmtDateOnly(d: Date): string {
  // local-time yyyy-mm-dd (avoid UTC drift)
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getWeekDays(anchor: Date): Date[] {
  // Monday-based; we surface Tue (1), Wed (2), Thu (3), Fri (4)
  const monday = startOfWeek(anchor, { weekStartsOn: 1 });
  return [1, 2, 3, 4].map((offset) => addDays(monday, offset));
}

const TIER_STYLES: Record<string, string> = {
  tier_1: "bg-red-500/15 text-red-700 border-red-500/30",
  tier_2: "bg-amber-500/15 text-amber-700 border-amber-500/30",
  tier_3: "bg-sky-500/15 text-sky-700 border-sky-500/30",
  tier_4: "bg-muted text-muted-foreground border-border",
};

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function ScheduleWeekGrid() {
  const qc = useQueryClient();
  const [anchor, setAnchor] = useState<Date>(() => new Date());
  const days = useMemo(() => getWeekDays(anchor), [anchor]);
  const startISO = fmtDateOnly(days[0]);
  const endISO = fmtDateOnly(days[days.length - 1]);

  // ----- VAs -----
  const { data: vas = [] } = useQuery({
    queryKey: ["schedule-vas"],
    queryFn: async (): Promise<Va[]> => {
      const { data, error } = await (supabase as any)
        .from("va_accounts")
        .select("id, full_name, email, role")
        .order("full_name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const defaultVaId = useMemo(() => {
    const king = vas.find((v) => v.role === "lead_va") ?? vas[0];
    return king?.id ?? "";
  }, [vas]);

  const [selectedVa, setSelectedVa] = useState<string>("");
  const vaId = selectedVa || defaultVaId;

  // ----- Assignments for the visible week -----
  const { data: assignments = [], isLoading } = useQuery({
    enabled: !!vaId,
    queryKey: ["schedule-assignments", vaId, startISO, endISO],
    queryFn: async (): Promise<Assignment[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .select("id, va_account_id, campus_id, assigned_for_date, notes, campus:campuses(id, slug, name, state, priority_tier)")
        .eq("va_account_id", vaId)
        .gte("assigned_for_date", startISO)
        .lte("assigned_for_date", endISO);
      if (error) throw error;
      return data ?? [];
    },
  });

  // ----- Pending-lead counts by campus_id (for the visible week's campuses) -----
  const campusIds = useMemo(() => assignments.map((a) => a.campus_id), [assignments]);
  const { data: pendingCounts = {} } = useQuery({
    enabled: campusIds.length > 0,
    queryKey: ["schedule-pending-counts", campusIds.sort().join(",")],
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await (supabase as any)
        .from("outreach_leads")
        .select("campus_id")
        .is("sent_at", null)
        .in("campus_id", campusIds);
      if (error) throw error;
      const out: Record<string, number> = {};
      (data ?? []).forEach((r: any) => {
        if (!r.campus_id) return;
        out[r.campus_id] = (out[r.campus_id] ?? 0) + 1;
      });
      return out;
    },
  });

  // ----- Mutations -----
  const addAssignment = useMutation({
    mutationFn: async ({ campusId, dateISO }: { campusId: string; dateISO: string }) => {
      const { error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .insert({ va_account_id: vaId, campus_id: campusId, assigned_for_date: dateISO });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["schedule-assignments"] }),
    onError: (e: any) => toast.error(e?.message ?? "Failed to add"),
  });

  const removeAssignment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["schedule-assignments"] }),
    onError: (e: any) => toast.error(e?.message ?? "Failed to remove"),
  });

  const clearWeek = useMutation({
    mutationFn: async () => {
      const ids = assignments.map((a) => a.id);
      if (!ids.length) return;
      const { error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .delete()
        .in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Week cleared");
      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to clear"),
  });

  const copyToNextWeek = useMutation({
    mutationFn: async () => {
      if (!assignments.length) return 0;
      const rows = assignments.map((a) => ({
        va_account_id: a.va_account_id,
        campus_id: a.campus_id,
        assigned_for_date: fmtDateOnly(addDays(new Date(a.assigned_for_date + "T12:00:00"), 7)),
        assigned_by_email: "lee@surviveaccounting.com",
        notes: a.notes,
      }));
      const { error } = await (supabase as any)
        .from("outreach_va_campus_assignments")
        .insert(rows);
      if (error && !/duplicate key/i.test(error.message)) throw error;
      return rows.length;
    },
    onSuccess: (n) => {
      toast.success(`Copied ${n ?? 0} assignment${n === 1 ? "" : "s"} to next week`);
      qc.invalidateQueries({ queryKey: ["schedule-assignments"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Copy failed"),
  });

  // ----- Picker dialog state -----
  const [pickerForDate, setPickerForDate] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // ----- Group assignments by day -----
  const byDay = useMemo(() => {
    const m: Record<string, Assignment[]> = {};
    days.forEach((d) => { m[fmtDateOnly(d)] = []; });
    assignments.forEach((a) => {
      if (m[a.assigned_for_date]) m[a.assigned_for_date].push(a);
    });
    Object.keys(m).forEach((k) => {
      m[k].sort((x, y) => (x.campus?.name ?? "").localeCompare(y.campus?.name ?? ""));
    });
    return m;
  }, [days, assignments]);

  const totalThisWeek = assignments.length;

  return (
    <Card className="p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setAnchor((d) => addDays(d, -7))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAnchor(new Date())}>
            Today
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAnchor((d) => addDays(d, 7))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <div className="ml-2 text-sm font-semibold">
            Week of {format(days[0], "MMM d, yyyy")}
          </div>
          <Badge variant="secondary" className="ml-2 text-xs">
            {totalThisWeek} campuses · ~{totalThisWeek * 10} emails
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-xs text-muted-foreground">VA</div>
          <Select value={vaId} onValueChange={setSelectedVa}>
            <SelectTrigger className="h-8 w-[180px]">
              <SelectValue placeholder="Pick a VA" />
            </SelectTrigger>
            <SelectContent>
              {vas.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.full_name} {v.role === "lead_va" ? "· Lead" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={() => copyToNextWeek.mutate()} disabled={!assignments.length || copyToNextWeek.isPending}>
            {copyToNextWeek.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
            Copy to next week
          </Button>
          <Button size="sm" variant="outline" className="text-destructive" onClick={() => setConfirmClearOpen(true)} disabled={!assignments.length}>
            <Trash2 className="h-4 w-4" /> Clear week
          </Button>
        </div>
      </div>

      {/* 4-column grid */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        {days.map((d) => {
          const iso = fmtDateOnly(d);
          const cards = byDay[iso] ?? [];
          return (
            <div key={iso} className="rounded-lg border border-border bg-muted/20 p-3">
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {format(d, "EEE")}
                  </div>
                  <div className="text-sm font-medium">{format(d, "MMM d")}</div>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  {cards.length} · ~{cards.length * 10}
                </Badge>
              </div>

              <div className="space-y-2">
                {isLoading && (
                  <div className="text-xs text-muted-foreground">Loading…</div>
                )}
                {!isLoading && cards.length === 0 && (
                  <div className="rounded border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                    No campuses assigned
                  </div>
                )}
                {cards.map((a) => (
                  <CampusCard
                    key={a.id}
                    assignment={a}
                    pending={a.campus ? (pendingCounts[a.campus.id] ?? 0) : 0}
                    onRemove={() => removeAssignment.mutate(a.id)}
                  />
                ))}
              </div>

              <Button
                size="sm"
                variant="ghost"
                className="mt-2 w-full justify-center text-xs"
                onClick={() => setPickerForDate(iso)}
              >
                <Plus className="h-3.5 w-3.5" /> Add campus
              </Button>
            </div>
          );
        })}
      </div>

      <CampusPickerDialog
        open={!!pickerForDate}
        onClose={() => setPickerForDate(null)}
        existingCampusIdsForDate={pickerForDate ? new Set((byDay[pickerForDate] ?? []).map((a) => a.campus_id)) : new Set()}
        onPick={(campusId) => {
          if (!pickerForDate) return;
          addAssignment.mutate({ campusId, dateISO: pickerForDate });
          setPickerForDate(null);
        }}
      />

      <AlertDialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear this week's schedule?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes all {totalThisWeek} campus assignments for the week of {format(days[0], "MMM d")} — {format(days[3], "MMM d")}.
              Past weeks are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { setConfirmClearOpen(false); clearWeek.mutate(); }}
            >
              Clear week
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

// ============================================================
// CARD
// ============================================================
function CampusCard({
  assignment,
  pending,
  onRemove,
}: {
  assignment: Assignment;
  pending: number;
  onRemove: () => void;
}) {
  const c = assignment.campus;
  if (!c) {
    return (
      <div className="rounded border border-destructive/30 bg-destructive/5 p-2 text-xs text-destructive">
        Campus missing
        <button onClick={onRemove} className="ml-2 underline">Remove</button>
      </div>
    );
  }
  return (
    <div className="group rounded border border-border bg-background p-2 text-xs hover:border-primary/40">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium" title={c.name}>{c.name}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {c.state && <Badge variant="outline" className="text-[10px]">{c.state}</Badge>}
            {c.priority_tier && (
              <Badge
                variant="outline"
                className={`text-[10px] ${TIER_STYLES[c.priority_tier] ?? ""}`}
              >
                {c.priority_tier.replace("_", " ")}
              </Badge>
            )}
            <span className="text-[10px] text-muted-foreground">
              {pending} pending
            </span>
          </div>
        </div>
        <button
          onClick={onRemove}
          aria-label="Remove campus"
          className="rounded p-1 text-muted-foreground opacity-0 hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

// ============================================================
// PICKER DIALOG
// ============================================================
function CampusPickerDialog({
  open,
  onClose,
  onPick,
  existingCampusIdsForDate,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (campusId: string) => void;
  existingCampusIdsForDate: Set<string>;
}) {
  const [q, setQ] = useState("");

  const { data: campuses = [], isLoading } = useQuery({
    enabled: open,
    queryKey: ["schedule-all-campuses"],
    queryFn: async (): Promise<Campus[]> => {
      const { data, error } = await (supabase as any)
        .from("campuses")
        .select("id, slug, name, state, priority_tier, priority_score")
        .order("priority_score", { ascending: false, nullsFirst: false })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return campuses;
    return campuses.filter((c) =>
      c.name.toLowerCase().includes(needle) ||
      (c.state ?? "").toLowerCase().includes(needle)
    );
  }, [campuses, q]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Add a campus to this day</DialogTitle>
          <DialogDescription>Sorted by priority score. Click to assign.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by campus name or state…"
              className="pl-8"
            />
          </div>
          <div className="max-h-[55vh] overflow-auto rounded border border-border">
            {isLoading && <div className="p-4 text-sm text-muted-foreground">Loading…</div>}
            {!isLoading && filtered.length === 0 && (
              <div className="p-4 text-sm text-muted-foreground">No matches.</div>
            )}
            <ul className="divide-y divide-border">
              {filtered.map((c) => {
                const taken = existingCampusIdsForDate.has(c.id);
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => !taken && onPick(c.id)}
                      disabled={taken}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">{c.name}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1">
                          {c.state && <span className="text-[10px] text-muted-foreground">{c.state}</span>}
                          {c.priority_tier && (
                            <Badge variant="outline" className={`text-[10px] ${TIER_STYLES[c.priority_tier] ?? ""}`}>
                              {c.priority_tier.replace("_", " ")}
                            </Badge>
                          )}
                        </div>
                      </div>
                      {taken ? (
                        <span className="text-[10px] text-muted-foreground">already on this day</span>
                      ) : (
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
