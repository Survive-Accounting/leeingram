import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Sparkles, Loader2, Trash2, ListPlus, Filter, Save,
} from "lucide-react";

interface CampusRow {
  id: string;
  name: string | null;
  institution_name: string | null;
  short_name: string | null;
  country: string | null;
  country_code: string | null;
  international: boolean | null;
  market_priority: string | null;
  priority_tier: string | null;
  adoption_tracks: any;
  textbook_track: string | null;
  course_codes_json: any;
}
interface CampusCourse {
  id: string;
  campus_id: string;
  course_id: string | null;
  local_course_code: string | null;
  local_course_name: string | null;
}

const CATEGORY_LABEL: Record<string, string> = {
  campus_pain: "Campus pain",
  course_code: "Course code",
  textbook: "Textbook",
  topic: "Topic",
  subreddit_scan: "Subreddit",
};
const CATEGORY_TONE: Record<string, string> = {
  campus_pain: "bg-rose-100 text-rose-800 border-rose-200",
  course_code: "bg-sky-100 text-sky-800 border-sky-200",
  textbook: "bg-violet-100 text-violet-800 border-violet-200",
  topic: "bg-emerald-100 text-emerald-800 border-emerald-200",
  subreddit_scan: "bg-amber-100 text-amber-800 border-amber-200",
};

type Cat = "campus_pain" | "course_code" | "textbook" | "topic" | "subreddit_scan";
interface PlannedJob {
  campus_id: string | null;
  search_category: Cat;
  search_query: string;
  subreddit: string | null;
  ai_reason: string;
  date_start: string | null;
  date_end: string | null;
  max_results: number;
}

const today = () => new Date().toISOString().slice(0, 10);
const yearsAgo = (n: number) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - n);
  return d.toISOString().slice(0, 10);
};

export default function RedditSearchPlanner() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [campuses, setCampuses] = useState<CampusRow[]>([]);
  const [campusCourses, setCampusCourses] = useState<CampusCourse[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [tier, setTier] = useState<string>("any");
  const [adoption, setAdoption] = useState<string>("any");
  const [country, setCountry] = useState<string>("US");
  const [marketPri, setMarketPri] = useState<string>("any");
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Plan settings
  const [dateStart, setDateStart] = useState<string>(yearsAgo(5));
  const [dateEnd, setDateEnd] = useState<string>(today());
  const [maxPerCampus, setMaxPerCampus] = useState<number>(12);
  const [maxResults, setMaxResults] = useState<number>(100);
  const [subredditList, setSubredditList] = useState<string>("Accounting,AccountingStudents,college,GradSchool");
  const [includeTopic, setIncludeTopic] = useState<boolean>(true);

  const [planning, setPlanning] = useState(false);
  const [planned, setPlanned] = useState<PlannedJob[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [cRes, ccRes] = await Promise.all([
        (supabase as any).from("campuses").select(
          "id,name,institution_name,short_name,country,country_code,international,market_priority,priority_tier,adoption_tracks,textbook_track,course_codes_json"
        ).limit(3000),
        (supabase as any).from("campus_courses").select("id,campus_id,course_id,local_course_code,local_course_name").limit(5000),
      ]);
      setCampuses(cRes.data || []);
      setCampusCourses(ccRes.data || []);
      setLoading(false);
    })();
  }, []);

  const coursesByCampus = useMemo(() => {
    const m = new Map<string, CampusCourse[]>();
    for (const cc of campusCourses) {
      if (!m.has(cc.campus_id)) m.set(cc.campus_id, []);
      m.get(cc.campus_id)!.push(cc);
    }
    return m;
  }, [campusCourses]);

  const filtered = useMemo(() => {
    return campuses.filter(c => {
      if (tier !== "any" && c.priority_tier !== tier) return false;
      if (marketPri !== "any" && c.market_priority !== marketPri) return false;
      if (country === "US" && (c.country_code && c.country_code !== "US")) return false;
      if (country === "intl" && !c.international) return false;
      if (adoption !== "any") {
        const tracks: string[] = Array.isArray(c.adoption_tracks) ? c.adoption_tracks : [];
        if (!tracks.includes(adoption)) return false;
      }
      if (search) {
        const hay = `${c.institution_name || ""} ${c.name || ""} ${c.short_name || ""}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => (a.institution_name || a.name || "").localeCompare(b.institution_name || b.name || ""));
  }, [campuses, tier, marketPri, country, adoption, search]);

  const allFilteredIds = useMemo(() => filtered.map(c => c.id), [filtered]);
  const allSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => selected.has(id));
  const toggleAll = () => {
    const next = new Set(selected);
    if (allSelected) allFilteredIds.forEach(id => next.delete(id));
    else allFilteredIds.forEach(id => next.add(id));
    setSelected(next);
  };
  const toggleOne = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };

  const runPlanner = async () => {
    if (selected.size === 0) {
      toast({ title: "Select at least one campus", variant: "destructive" });
      return;
    }
    setPlanning(true);
    try {
      const payloadCampuses = Array.from(selected).map(id => {
        const c = campuses.find(x => x.id === id)!;
        const local = (coursesByCampus.get(id) || [])
          .map(cc => cc.local_course_code).filter(Boolean);
        return {
          id: c.id,
          name: c.institution_name || c.name,
          short_name: c.short_name,
          country: c.country,
          country_code: c.country_code,
          adoption_tracks: c.adoption_tracks,
          textbook_track: c.textbook_track,
          local_course_codes: local,
          extra_course_codes: c.course_codes_json,
          tier: c.priority_tier,
          market_priority: c.market_priority,
        };
      });
      const subreddits = subredditList.split(",").map(s => s.trim()).filter(Boolean);
      const { data, error } = await supabase.functions.invoke("reddit-search-planner", {
        body: {
          campuses: payloadCampuses,
          max_per_campus: maxPerCampus,
          subreddits,
          include_topic_queries: includeTopic,
        },
      });
      if (error) throw error;
      const jobs = ((data as any)?.jobs || []) as any[];
      const planned: PlannedJob[] = jobs.map(j => ({
        campus_id: j.campus_id || null,
        search_category: j.search_category,
        search_query: j.search_query,
        subreddit: j.subreddit || null,
        ai_reason: j.ai_reason || "",
        date_start: dateStart,
        date_end: dateEnd,
        max_results: maxResults,
      }));
      setPlanned(planned);
      toast({ title: "Plan generated", description: `${planned.length} search jobs proposed.` });
    } catch (e: any) {
      toast({ title: "Planner failed", description: e.message, variant: "destructive" });
    } finally {
      setPlanning(false);
    }
  };

  const updatePlanned = (i: number, patch: Partial<PlannedJob>) => {
    setPlanned(prev => prev.map((p, idx) => idx === i ? { ...p, ...patch } : p));
  };
  const removePlanned = (i: number) => {
    setPlanned(prev => prev.filter((_, idx) => idx !== i));
  };

  const saveAll = async (queue: boolean) => {
    if (planned.length === 0) return;
    setSaving(true);
    try {
      const rows = planned.map(p => ({
        campus_id: p.campus_id,
        provider: "arctic_shift",
        search_category: p.search_category,
        search_query: p.search_query,
        subreddit: p.subreddit,
        date_start: p.date_start,
        date_end: p.date_end,
        max_results: p.max_results,
        ai_reason: p.ai_reason,
        status: queue ? "queued" : "planned",
      }));
      const { error } = await (supabase as any).from("reddit_search_jobs").insert(rows);
      if (error) throw error;
      toast({ title: queue ? "Jobs queued" : "Jobs saved", description: `${rows.length} rows.` });
      setPlanned([]);
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const campusName = (id: string | null) => {
    if (!id) return <span className="text-muted-foreground">—</span>;
    const c = campuses.find(x => x.id === id);
    return c?.institution_name || c?.name || "—";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-[1400px] mx-auto p-6 space-y-6">
        <div>
          <Link to="/admin/v2/campus-marketing/reddit"
            className="text-xs text-muted-foreground hover:text-slate-900 inline-flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" /> Back to Reddit Opportunity Engine
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">AI Reddit Search Planner</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            AI generates Reddit search queries for each selected campus across pain, course code,
            textbook, and topic categories. AI never invents Reddit results — it only plans queries.
          </p>
        </div>

        <Card className="border-slate-200">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Filter className="w-4 h-4" />Filter campuses</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div>
              <Label className="text-xs">Priority tier</Label>
              <Select value={tier} onValueChange={setTier}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any tier</SelectItem>
                  <SelectItem value="tier_1">Tier 1</SelectItem>
                  <SelectItem value="tier_2">Tier 2</SelectItem>
                  <SelectItem value="tier_3">Tier 3</SelectItem>
                  <SelectItem value="tier_4">Tier 4</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Market priority</Label>
              <Select value={marketPri} onValueChange={setMarketPri}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="strategic">Strategic</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Adoption track</Label>
              <Select value={adoption} onValueChange={setAdoption}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="intro">Intro</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="managerial">Managerial</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Country</Label>
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="US">US only</SelectItem>
                  <SelectItem value="intl">International only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Search</Label>
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="campus name…" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Campuses ({filtered.length})</span>
              <span className="text-xs font-normal text-muted-foreground">{selected.size} selected</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded border bg-white max-h-[420px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">
                      <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                    </TableHead>
                    <TableHead>Campus</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead>Market</TableHead>
                    <TableHead>Adoption</TableHead>
                    <TableHead>Local codes</TableHead>
                    <TableHead>Country</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">Loading…</TableCell></TableRow>}
                  {!loading && filtered.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-6">No campuses match.</TableCell></TableRow>}
                  {filtered.slice(0, 500).map(c => {
                    const local = (coursesByCampus.get(c.id) || []).map(cc => cc.local_course_code).filter(Boolean);
                    const tracks: string[] = Array.isArray(c.adoption_tracks) ? c.adoption_tracks : [];
                    return (
                      <TableRow key={c.id} className={selected.has(c.id) ? "bg-sky-50/40" : ""}>
                        <TableCell>
                          <Checkbox checked={selected.has(c.id)} onCheckedChange={() => toggleOne(c.id)} />
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium text-slate-900">{c.institution_name || c.name}</div>
                          {c.short_name && <div className="text-muted-foreground">{c.short_name}</div>}
                        </TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{c.priority_tier || "—"}</Badge></TableCell>
                        <TableCell className="text-xs">{c.market_priority || "—"}</TableCell>
                        <TableCell className="text-xs">{tracks.join(", ") || "—"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{local.slice(0, 3).join(", ") || "—"}</TableCell>
                        <TableCell className="text-xs">{c.country_code || c.country || "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            {filtered.length > 500 && (
              <p className="text-[10px] text-muted-foreground mt-1">Showing first 500. Narrow filters to see more.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader><CardTitle className="text-base">Plan settings</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">Date start</Label>
              <Input type="date" value={dateStart} onChange={e => setDateStart(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Date end</Label>
              <Input type="date" value={dateEnd} onChange={e => setDateEnd(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Max queries per campus</Label>
              <Input type="number" min={1} max={50} value={maxPerCampus} onChange={e => setMaxPerCampus(Number(e.target.value) || 12)} />
            </div>
            <div>
              <Label className="text-xs">Max results per query</Label>
              <Input type="number" min={10} max={1000} value={maxResults} onChange={e => setMaxResults(Number(e.target.value) || 100)} />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs">Subreddits to focus on (comma separated, optional)</Label>
              <Input value={subredditList} onChange={e => setSubredditList(e.target.value)} placeholder="Accounting,AccountingStudents,college" />
            </div>
            <div className="md:col-span-3 flex items-center gap-2">
              <Checkbox id="topic" checked={includeTopic} onCheckedChange={(v) => setIncludeTopic(!!v)} />
              <Label htmlFor="topic" className="text-xs cursor-pointer">Include shared topic queries (cash flow, leases, EPS, etc.)</Label>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button onClick={runPlanner} disabled={planning || selected.size === 0}>
            {planning ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            Generate plan with AI
          </Button>
          <Button variant="outline" onClick={() => navigate("/admin/v2/campus-marketing/reddit")}>
            Back to inbox
          </Button>
        </div>

        {planned.length > 0 && (
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>Proposed search jobs ({planned.length})</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => saveAll(false)} disabled={saving}>
                    {saving ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-1" />}
                    Save as planned
                  </Button>
                  <Button size="sm" onClick={() => saveAll(true)} disabled={saving}>
                    {saving ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <ListPlus className="w-3.5 h-3.5 mr-1" />}
                    Approve & queue all
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded border bg-white overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead>Campus</TableHead>
                      <TableHead>Query</TableHead>
                      <TableHead>Subreddit</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {planned.map((p, i) => (
                      <TableRow key={i}>
                        <TableCell>
                          <Badge className={`text-[10px] border ${CATEGORY_TONE[p.search_category]}`}>
                            {CATEGORY_LABEL[p.search_category]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{campusName(p.campus_id)}</TableCell>
                        <TableCell className="text-xs">
                          <Input className="h-7 text-xs font-mono" value={p.search_query}
                            onChange={e => updatePlanned(i, { search_query: e.target.value })} />
                        </TableCell>
                        <TableCell className="text-xs">
                          <Input className="h-7 text-xs" placeholder="—" value={p.subreddit || ""}
                            onChange={e => updatePlanned(i, { subreddit: e.target.value || null })} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs">
                          <Textarea className="text-[11px] min-h-[28px]" rows={1} value={p.ai_reason}
                            onChange={e => updatePlanned(i, { ai_reason: e.target.value })} />
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => removePlanned(i)}>
                            <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
