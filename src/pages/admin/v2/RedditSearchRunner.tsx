import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Play, Pause, RotateCcw, RefreshCw, Loader2, FileText, ListChecks,
} from "lucide-react";

interface JobRow {
  id: string;
  provider: string;
  search_category: string | null;
  search_query: string;
  subreddit: string | null;
  campus_id: string | null;
  date_start: string | null;
  date_end: string | null;
  max_results: number | null;
  status: string;
  results_count: number | null;
  imported_count: number | null;
  duplicate_count: number | null;
  error_message: string | null;
  attempts: number | null;
  last_run_at: string | null;
  log: any[] | null;
  metadata: any;
  created_at: string;
}

const STATUS_TONE: Record<string, string> = {
  planned: "bg-slate-100 text-slate-700 border-slate-200",
  queued: "bg-blue-100 text-blue-800 border-blue-200",
  running: "bg-amber-100 text-amber-800 border-amber-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  failed: "bg-rose-100 text-rose-800 border-rose-200",
  paused: "bg-zinc-200 text-zinc-700 border-zinc-300",
  manual_required: "bg-violet-100 text-violet-800 border-violet-200",
};

const PROVIDER_LABEL: Record<string, string> = {
  arctic_shift: "Arctic Shift",
  apify: "Apify",
  manual_csv: "Manual CSV",
  reddit_api: "Reddit API",
  va_research: "VA research",
};

export default function RedditSearchRunner() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [statusFilter, setStatusFilter] = useState("queued");
  const [providerFilter, setProviderFilter] = useState("any");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [logJob, setLogJob] = useState<JobRow | null>(null);
  const [triggerTriage, setTriggerTriage] = useState(true);

  const load = async () => {
    setLoading(true);
    let q = (supabase as any)
      .from("reddit_search_jobs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (statusFilter !== "any") q = q.eq("status", statusFilter);
    if (providerFilter !== "any") q = q.eq("provider", providerFilter);
    const { data, error } = await q;
    if (error) {
      toast({ title: "Load failed", description: error.message, variant: "destructive" });
    } else {
      setJobs((data || []) as JobRow[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, providerFilter]);

  const visibleIds = useMemo(() => jobs.map(j => j.id), [jobs]);
  const allSelected = visibleIds.length > 0 && visibleIds.every(id => selected.has(id));
  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(visibleIds));
  };
  const toggleOne = (id: string) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  const callRunner = async (action: "run" | "pause" | "retry", ids: string[]) => {
    setWorking(true);
    try {
      const { data, error } = await supabase.functions.invoke("reddit-search-runner", {
        body: { action, jobIds: ids, triggerTriage: action === "run" ? triggerTriage : false },
      });
      if (error) throw error;
      toast({
        title: action === "run" ? "Jobs running" : action === "pause" ? "Jobs paused" : "Jobs requeued",
        description: JSON.stringify(data).slice(0, 200),
      });
      setSelected(new Set());
      await load();
    } catch (e: any) {
      toast({ title: "Runner failed", description: e.message, variant: "destructive" });
    } finally {
      setWorking(false);
    }
  };

  const queueSelected = async (ids: string[]) => {
    setWorking(true);
    try {
      const { error } = await (supabase as any)
        .from("reddit_search_jobs")
        .update({ status: "queued" })
        .in("id", ids);
      if (error) throw error;
      toast({ title: "Queued", description: `${ids.length} job(s).` });
      setSelected(new Set());
      await load();
    } catch (e: any) {
      toast({ title: "Queue failed", description: e.message, variant: "destructive" });
    } finally {
      setWorking(false);
    }
  };

  const selectedIds = Array.from(selected);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-[1500px] mx-auto p-6 space-y-6">
        <div>
          <Link to="/admin/v2/campus-marketing/reddit"
            className="text-xs text-muted-foreground hover:text-slate-900 inline-flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" /> Back to Reddit Opportunity Engine
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Historical Search Runner</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Run queued reddit_search_jobs through provider adapters. Arctic Shift is live.
            Apify is available with an API token. Manual CSV jobs are completed via CSV upload.
            Posts are deduped and paired with reddit_opportunities for triage. Usernames are hashed.
          </p>
        </div>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ListChecks className="w-4 h-4" /> Jobs ({jobs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">Status</span>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="planned">Planned</SelectItem>
                    <SelectItem value="queued">Queued</SelectItem>
                    <SelectItem value="running">Running</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                    <SelectItem value="manual_required">Manual required</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">Provider</span>
                <Select value={providerFilter} onValueChange={setProviderFilter}>
                  <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="arctic_shift">Arctic Shift</SelectItem>
                    <SelectItem value="apify">Apify</SelectItem>
                    <SelectItem value="manual_csv">Manual CSV</SelectItem>
                    <SelectItem value="reddit_api">Reddit API</SelectItem>
                    <SelectItem value="va_research">VA research</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" size="sm" onClick={load} disabled={loading}>
                <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-slate-700 mr-2 cursor-pointer">
                  <Checkbox
                    checked={triggerTriage}
                    onCheckedChange={(v) => setTriggerTriage(!!v)}
                  />
                  Run AI Triage after import
                </label>
                <span className="text-xs text-muted-foreground">{selectedIds.length} selected</span>
                <Button size="sm" variant="outline" disabled={!selectedIds.length || working}
                  onClick={() => queueSelected(selectedIds)}>
                  Queue
                </Button>
                <Button size="sm" disabled={!selectedIds.length || working}
                  onClick={() => callRunner("run", selectedIds)}>
                  {working ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Play className="w-3.5 h-3.5 mr-1" />}
                  Run selected jobs now
                </Button>
                <Button size="sm" variant="outline" disabled={!selectedIds.length || working}
                  onClick={() => callRunner("pause", selectedIds)}>
                  <Pause className="w-3.5 h-3.5 mr-1" /> Pause
                </Button>
                <Button size="sm" variant="outline" disabled={!selectedIds.length || working}
                  onClick={() => callRunner("retry", selectedIds)}>
                  <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retry
                </Button>
                <Button size="sm" variant="outline" disabled={working}
                  onClick={() => callRunner("retry", [])}>
                  <RotateCcw className="w-3.5 h-3.5 mr-1" /> Retry all failed
                </Button>
                <Button size="sm" variant="secondary" disabled={working}
                  onClick={() => callRunner("run", [])}>
                  Run next 5 queued
                </Button>
              </div>
            </div>

            <div className="rounded border bg-white overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">
                      <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                    </TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Query</TableHead>
                    <TableHead>Subreddit</TableHead>
                    <TableHead>Date range</TableHead>
                    <TableHead className="text-right">Max</TableHead>
                    <TableHead className="text-right">Returned</TableHead>
                    <TableHead className="text-right">Imported</TableHead>
                    <TableHead className="text-right">Dupes</TableHead>
                    <TableHead className="text-right">Tries</TableHead>
                    <TableHead>Last run</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading && (
                    <TableRow><TableCell colSpan={13} className="text-center text-muted-foreground py-6">Loading…</TableCell></TableRow>
                  )}
                  {!loading && jobs.length === 0 && (
                    <TableRow><TableCell colSpan={13} className="text-center text-muted-foreground py-6">No jobs match.</TableCell></TableRow>
                  )}
                  {jobs.map(j => (
                    <TableRow key={j.id} className={selected.has(j.id) ? "bg-sky-50/40" : ""}>
                      <TableCell>
                        <Checkbox checked={selected.has(j.id)} onCheckedChange={() => toggleOne(j.id)} />
                      </TableCell>
                      <TableCell className="text-xs">
                        <Badge variant="outline" className="text-[10px]">
                          {PROVIDER_LABEL[j.provider] || j.provider}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] border ${STATUS_TONE[j.status] || ""}`}>
                          {j.status}
                        </Badge>
                        {j.error_message && (
                          <div className="text-[10px] text-rose-600 mt-1 line-clamp-2 max-w-[220px]" title={j.error_message}>
                            {j.error_message}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs font-mono max-w-[280px] truncate" title={j.search_query}>
                        {j.search_query}
                      </TableCell>
                      <TableCell className="text-xs">{j.subreddit || "—"}</TableCell>
                      <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                        {j.date_start || "?"} → {j.date_end || "?"}
                      </TableCell>
                      <TableCell className="text-xs text-right">{j.max_results ?? "—"}</TableCell>
                      <TableCell className="text-xs text-right">{j.results_count ?? "—"}</TableCell>
                      <TableCell className="text-xs text-right font-medium">{j.imported_count ?? 0}</TableCell>
                      <TableCell className="text-xs text-right">{j.duplicate_count ?? 0}</TableCell>
                      <TableCell className="text-xs text-right">{j.attempts ?? 0}</TableCell>
                      <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                        {j.last_run_at ? new Date(j.last_run_at).toLocaleString() : "—"}
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setLogJob(j)}>
                          <FileText className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!logJob} onOpenChange={(o) => !o && setLogJob(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-base">Job log</DialogTitle>
          </DialogHeader>
          {logJob && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Provider:</span> {PROVIDER_LABEL[logJob.provider] || logJob.provider}</div>
                <div><span className="text-muted-foreground">Status:</span> {logJob.status}</div>
                <div className="col-span-2"><span className="text-muted-foreground">Query:</span> <span className="font-mono">{logJob.search_query}</span></div>
                <div><span className="text-muted-foreground">Subreddit:</span> {logJob.subreddit || "—"}</div>
                <div><span className="text-muted-foreground">Date:</span> {logJob.date_start || "?"} → {logJob.date_end || "?"}</div>
                <div><span className="text-muted-foreground">Returned:</span> {logJob.results_count ?? 0} · imported {logJob.imported_count ?? 0} · dupes {logJob.duplicate_count ?? 0}</div>
                <div><span className="text-muted-foreground">Attempts:</span> {logJob.attempts ?? 0}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Run log</div>
                <div className="rounded border bg-slate-50 p-2 max-h-72 overflow-auto space-y-1 font-mono text-[11px]">
                  {(logJob.log || []).length === 0 && <div className="text-muted-foreground">No log entries.</div>}
                  {(logJob.log || []).map((entry: any, i: number) => (
                    <div key={i} className={entry.level === "error" ? "text-rose-700" : "text-slate-700"}>
                      <span className="text-muted-foreground">{entry.ts}</span> [{entry.level}] {entry.message}
                    </div>
                  ))}
                </div>
              </div>
              {logJob.metadata && (
                <div>
                  <div className="text-muted-foreground mb-1">Metadata</div>
                  <pre className="rounded border bg-slate-50 p-2 max-h-48 overflow-auto text-[11px]">
                    {JSON.stringify(logJob.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
