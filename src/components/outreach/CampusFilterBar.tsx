import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkPlus, ChevronDown, Filter, X } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import type { CampusStatusFilter, AssignmentFilter } from "@/pages/ProfessorOutreach";

export type CampusFilters = {
  search: string;
  minTuition: number | null;
  maxTuition: number | null;
  minStudents: number | null;
  maxStudents: number | null;
  campusStatus: CampusStatusFilter;
  secOnly: boolean;
  state: string;
  region: string;
  assignment: AssignmentFilter;
  assignmentBatch: string;
  includeArchived: boolean;
};

export const DEFAULT_CAMPUS_FILTERS: CampusFilters = {
  search: "",
  minTuition: null,
  maxTuition: null,
  minStudents: null,
  maxStudents: null,
  campusStatus: "all",
  secOnly: false,
  state: "",
  region: "",
  assignment: "all",
  assignmentBatch: "",
  includeArchived: false,
};

const CAMPUS_STATUS_OPTIONS: { value: CampusStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "not_reviewed", label: "Not Reviewed" },
  { value: "needs_review", label: "Needs Review" },
  { value: "approved", label: "Approved" },
  { value: "ready_for_outreach", label: "Ready for Outreach" },
  { value: "assigned", label: "Assigned" },
];

const ASSIGNMENT_OPTIONS: { value: AssignmentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "assigned", label: "Assigned only" },
  { value: "unassigned", label: "Unassigned only" },
  { value: "king", label: "Assigned to King" },
];

type SavedView = {
  id: string;
  name: string;
  filters: Partial<CampusFilters> & Record<string, any>;
  is_shared: boolean;
  is_builtin: boolean;
  user_id: string | null;
};

type Props = {
  filters: CampusFilters;
  onChange: (next: CampusFilters) => void;
  states: string[];
  regions: string[];
  batches: string[];
  totalCount: number;
  filteredCount: number;
  archivedCount: number;
  studentsTotal?: number;
  studentsMissingCount?: number;
  rightSlot?: React.ReactNode;
};

export default function CampusFilterBar({
  filters, onChange, states, regions, batches, totalCount, filteredCount, archivedCount, studentsTotal, studentsMissingCount, rightSlot,
}: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const [saveShared, setSaveShared] = useState(false);

  const { data: views = [] } = useQuery({
    queryKey: ["outreach-saved-views"],
    queryFn: async (): Promise<SavedView[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_saved_views")
        .select("id,name,filters,is_shared,is_builtin,user_id,sort_order")
        .order("is_builtin", { ascending: false })
        .order("sort_order")
        .order("name");
      if (error) throw error;
      return (data ?? []) as SavedView[];
    },
  });

  const saveView = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any).from("outreach_saved_views").insert({
        name: saveName.trim(),
        filters: filters as any,
        is_shared: saveShared,
        user_id: user?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach-saved-views"] });
      toast.success("View saved");
      setSaveOpen(false);
      setSaveName("");
      setSaveShared(false);
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to save"),
  });

  const deleteView = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("outreach_saved_views").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach-saved-views"] });
      toast.success("View deleted");
    },
  });

  const applyView = (v: SavedView) => {
    const f = v.filters ?? {};
    // Coerce array-form campusStatuses (from seed data) into single value.
    let campusStatus: CampusStatusFilter = (f.campusStatus as CampusStatusFilter) ?? "all";
    if (Array.isArray(f.campusStatuses) && f.campusStatuses.length > 0) {
      campusStatus = f.campusStatuses[0] as CampusStatusFilter;
    }
    onChange({
      ...DEFAULT_CAMPUS_FILTERS,
      ...filters,
      search: f.search ?? "",
      minTuition: f.minTuition ?? null,
      maxTuition: f.maxTuition ?? null,
      minStudents: f.minStudents ?? null,
      maxStudents: f.maxStudents ?? null,
      campusStatus,
      secOnly: !!f.secOnly,
      state: f.state ?? "",
      region: f.region ?? "",
      assignment: (f.assignment as AssignmentFilter) ?? "all",
      assignmentBatch: f.assignmentBatch ?? "",
      includeArchived: !!f.includeArchived,
    });
    toast.success(`Applied "${v.name}"`);
  };

  const isDirty = useMemo(() => {
    return JSON.stringify(filters) !== JSON.stringify(DEFAULT_CAMPUS_FILTERS);
  }, [filters]);

  const num = (v: number | null) => (v == null ? "" : String(v));
  const setNum = (key: keyof CampusFilters) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.trim();
    onChange({ ...filters, [key]: raw === "" ? null : Number(raw) });
  };

  return (
    <div className="space-y-2 border-b border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-col">
          <div className="flex items-baseline gap-2">
            <h2 className="text-sm font-semibold">Campuses</h2>
            <span className="text-xs text-muted-foreground">
              {filteredCount} of {totalCount}
            </span>
          </div>
          {studentsTotal != null && (
            <span
              className="text-[11px] text-muted-foreground"
              title={`Sum of AI-estimated accounting-course enrollments (Intro 1 + Intro 2 + Int I + Int II) across the ${filteredCount} visible campuses. ${studentsMissingCount ?? 0} campuses have no estimate yet and are excluded.`}
            >
              ~{studentsTotal.toLocaleString()} students/yr
            </span>
          )}
        </div>

        <Input
          placeholder="Search…"
          className="h-9 max-w-[200px]"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
        />

        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" className="h-9">
              <Filter className="h-3.5 w-3.5" /> Filters
              {isDirty && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-[#CE1126]" />}
              <ChevronDown className="h-3 w-3 ml-0.5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[420px] p-4 space-y-4" align="start">
            <div>
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Tuition / yr</Label>
              <div className="mt-1 flex items-center gap-2">
                <Input type="number" placeholder="Min" value={num(filters.minTuition)} onChange={setNum("minTuition")} className="h-8" />
                <span className="text-xs text-muted-foreground">to</span>
                <Input type="number" placeholder="Max" value={num(filters.maxTuition)} onChange={setNum("maxTuition")} className="h-8" />
              </div>
            </div>

            <div>
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Students / yr</Label>
              <div className="mt-1 flex items-center gap-2">
                <Input type="number" placeholder="Min" value={num(filters.minStudents)} onChange={setNum("minStudents")} className="h-8" />
                <span className="text-xs text-muted-foreground">to</span>
                <Input type="number" placeholder="Max" value={num(filters.maxStudents)} onChange={setNum("maxStudents")} className="h-8" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Campus Status</Label>
                <Select value={filters.campusStatus} onValueChange={(v) => onChange({ ...filters, campusStatus: v as CampusStatusFilter })}>
                  <SelectTrigger className="h-8 mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CAMPUS_STATUS_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">Assignment</Label>
                <Select value={filters.assignment} onValueChange={(v) => onChange({ ...filters, assignment: v as AssignmentFilter })}>
                  <SelectTrigger className="h-8 mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ASSIGNMENT_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs uppercase tracking-wide text-muted-foreground">State</Label>
                <Select value={filters.state || "__all"} onValueChange={(v) => onChange({ ...filters, state: v === "__all" ? "" : v })}>
                  <SelectTrigger className="h-8 mt-1"><SelectValue placeholder="All states" /></SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="__all">All states</SelectItem>
                    {states.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {regions.length > 0 && (
                <div>
                  <Label className="text-xs uppercase tracking-wide text-muted-foreground">Region</Label>
                  <Select value={filters.region || "__all"} onValueChange={(v) => onChange({ ...filters, region: v === "__all" ? "" : v })}>
                    <SelectTrigger className="h-8 mt-1"><SelectValue placeholder="All regions" /></SelectTrigger>
                    <SelectContent className="max-h-64">
                      <SelectItem value="__all">All regions</SelectItem>
                      {regions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div>
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Assignment Batch</Label>
              <Select value={filters.assignmentBatch || "__all"} onValueChange={(v) => onChange({ ...filters, assignmentBatch: v === "__all" ? "" : v })}>
                <SelectTrigger className="h-8 mt-1"><SelectValue placeholder="All batches" /></SelectTrigger>
                <SelectContent className="max-h-64">
                  <SelectItem value="__all">All batches</SelectItem>
                  {batches.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox checked={filters.secOnly} onCheckedChange={(v) => onChange({ ...filters, secOnly: !!v })} />
                🏈 SEC only
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox checked={filters.includeArchived} onCheckedChange={(v) => onChange({ ...filters, includeArchived: !!v })} />
                Include archived ({archivedCount})
              </label>
            </div>

            <div className="flex justify-between pt-2 border-t border-border">
              <Button size="sm" variant="ghost" onClick={() => onChange(DEFAULT_CAMPUS_FILTERS)} disabled={!isDirty}>
                <X className="h-3.5 w-3.5" /> Clear all
              </Button>
              <Button size="sm" variant="outline" onClick={() => setSaveOpen(true)} disabled={!isDirty}>
                <BookmarkPlus className="h-3.5 w-3.5" /> Save as view
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline" className="h-9">
              <Bookmark className="h-3.5 w-3.5" /> Views
              <ChevronDown className="h-3 w-3 ml-0.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel className="text-[10px] uppercase tracking-wide text-muted-foreground">Built-in</DropdownMenuLabel>
            {views.filter((v) => v.is_builtin).map((v) => (
              <DropdownMenuItem key={v.id} onClick={() => applyView(v)}>{v.name}</DropdownMenuItem>
            ))}
            {views.some((v) => !v.is_builtin) && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[10px] uppercase tracking-wide text-muted-foreground">My views</DropdownMenuLabel>
                {views.filter((v) => !v.is_builtin).map((v) => (
                  <div key={v.id} className="flex items-center pr-1">
                    <DropdownMenuItem className="flex-1" onClick={() => applyView(v)}>
                      {v.name}{v.is_shared && <span className="ml-2 text-[10px] text-muted-foreground">(shared)</span>}
                    </DropdownMenuItem>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); if (confirm(`Delete view "${v.name}"?`)) deleteView.mutate(v.id); }}
                      className="text-muted-foreground hover:text-foreground px-1"
                      title="Delete"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setSaveOpen(true)} disabled={!isDirty}>
              <BookmarkPlus className="h-3.5 w-3.5" /> Save current as view…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {isDirty && (
          <Button size="sm" variant="ghost" className="h-9" onClick={() => onChange(DEFAULT_CAMPUS_FILTERS)}>
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}

        <div className="ml-auto flex items-center gap-2">{rightSlot}</div>
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Save current filters as a view</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Name</Label>
              <Input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="e.g. SEC + Approved" />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox checked={saveShared} onCheckedChange={(v) => setSaveShared(!!v)} />
              Share with the team
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button>
            <Button onClick={() => saveView.mutate()} disabled={!saveName.trim() || saveView.isPending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
