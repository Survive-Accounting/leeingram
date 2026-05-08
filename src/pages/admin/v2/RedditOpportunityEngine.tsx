import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowLeft, ExternalLink, Plus, Radio, Search, Calendar, Eye,
  CheckCircle2, MessageSquare, Archive, Ban, FilePlus2, Loader2, Sparkles,
  MoreHorizontal, Copy, Bookmark, ListPlus, Zap,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────
type SourceType = "subreddit" | "search_query" | "campus_subreddit";
type OppType =
  | "ceq_candidate" | "short_video_candidate" | "free_explainer_candidate"
  | "reddit_reply_candidate" | "campus_signal" | "course_code_signal"
  | "textbook_signal" | "ignore";
type OppStatus = "new" | "saved" | "make_content" | "responded" | "ignored" | "archived";

interface RedditSource {
  id: string;
  source_type: SourceType;
  subreddit_name: string | null;
  search_query: string | null;
  campus_id: string | null;
  course_id: string | null;
  is_active: boolean;
  scan_frequency_minutes: number;
  last_scanned_at: string | null;
  notes: string | null;
}
interface RedditPost {
  id: string;
  reddit_post_id: string;
  subreddit: string;
  title: string | null;
  body: string | null;
  permalink: string | null;
  url: string | null;
  created_utc: string | null;
  score: number;
  comment_count: number;
  matched_keywords: any;
  matched_campus_id: string | null;
  matched_course_id: string | null;
  matched_chapter_id: string | null;
  matched_topic: string | null;
}
type ReplyStatus = "not_started" | "drafted" | "copied" | "posted" | "skipped";

interface RedditOpportunity {
  id: string;
  reddit_post_id: string;
  campus_id: string | null;
  course_id: string | null;
  chapter_id: string | null;
  opportunity_type: OppType;
  opportunity_score: number;
  status: OppStatus;
  recommended_action: string | null;
  ai_summary: string | null;
  ai_response_draft: string | null;
  asset_created_url: string | null;
  reviewed_at: string | null;
  created_at: string;
  notes: string | null;
  content_task_id?: string | null;
  reply_status?: ReplyStatus | null;
  replied_at?: string | null;
  reply_notes?: string | null;
}
interface CampusLite { id: string; institution_name: string | null; name: string | null; }
interface CourseLite { id: string; code: string | null; name: string | null; }
interface ChapterLite { id: string; chapter_number: number | null; chapter_name: string | null; }

const OPP_LABEL: Record<OppType, string> = {
  ceq_candidate: "CEQ candidate",
  short_video_candidate: "Short video",
  free_explainer_candidate: "Free explainer",
  reddit_reply_candidate: "Reply candidate",
  campus_signal: "Campus signal",
  course_code_signal: "Course-code signal",
  textbook_signal: "Textbook signal",
  ignore: "Ignore",
};
const STATUS_LABEL: Record<OppStatus, string> = {
  new: "New", saved: "Saved", make_content: "Content created",
  responded: "Responded", ignored: "Ignored", archived: "Archived",
};
const STATUS_TONE: Record<OppStatus, string> = {
  new: "bg-sky-100 text-sky-800 border-sky-200",
  saved: "bg-amber-100 text-amber-800 border-amber-200",
  make_content: "bg-violet-100 text-violet-800 border-violet-200",
  responded: "bg-emerald-100 text-emerald-800 border-emerald-200",
  ignored: "bg-slate-100 text-slate-600 border-slate-200",
  archived: "bg-slate-100 text-slate-500 border-slate-200",
};
const REPLY_STATUS_LABEL: Record<ReplyStatus, string> = {
  not_started: "Reply: not started",
  drafted: "Reply: drafted",
  copied: "Reply: copied",
  posted: "Reply: posted",
  skipped: "Reply: skipped",
};
const REPLY_STATUS_TONE: Record<ReplyStatus, string> = {
  not_started: "bg-slate-100 text-slate-600 border-slate-200",
  drafted: "bg-sky-100 text-sky-800 border-sky-200",
  copied: "bg-indigo-100 text-indigo-800 border-indigo-200",
  posted: "bg-emerald-100 text-emerald-800 border-emerald-200",
  skipped: "bg-amber-100 text-amber-800 border-amber-200",
};

// ─────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────
export default function RedditOpportunityEngine() {
  const { toast } = useToast();
  const [tab, setTab] = useState("inbox");
  const [sources, setSources] = useState<RedditSource[]>([]);
  const [opps, setOpps] = useState<RedditOpportunity[]>([]);
  const [posts, setPosts] = useState<RedditPost[]>([]);
  const [campuses, setCampuses] = useState<CampusLite[]>([]);
  const [courses, setCourses] = useState<CourseLite[]>([]);
  const [chapters, setChapters] = useState<ChapterLite[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = async () => {
    setLoading(true);
    const [srcRes, oppRes, postRes, campRes, courseRes, chapRes] = await Promise.all([
      (supabase as any).from("reddit_sources").select("*").order("created_at", { ascending: false }),
      (supabase as any).from("reddit_opportunities").select("*").order("opportunity_score", { ascending: false }).limit(500),
      (supabase as any).from("reddit_posts").select("*").order("created_utc", { ascending: false }).limit(500),
      (supabase as any).from("campuses").select("id,institution_name,name").limit(2000),
      (supabase as any).from("courses").select("id,code,name").limit(200),
      (supabase as any).from("chapters").select("id,chapter_number,chapter_name").limit(500),
    ]);
    setSources(srcRes.data || []);
    setOpps(oppRes.data || []);
    setPosts(postRes.data || []);
    setCampuses(campRes.data || []);
    setCourses(courseRes.data || []);
    setChapters(chapRes.data || []);
    setLoading(false);
  };
  useEffect(() => { refetch(); }, []);

  const postById = useMemo(() => new Map(posts.map(p => [p.id, p])), [posts]);
  const campusById = useMemo(() => new Map(campuses.map(c => [c.id, c])), [campuses]);
  const courseById = useMemo(() => new Map(courses.map(c => [c.id, c])), [courses]);
  const chapterById = useMemo(() => new Map(chapters.map(c => [c.id, c])), [chapters]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-[1400px] mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <Link to="/admin/v2/campus-marketing"
              className="text-xs text-muted-foreground hover:text-slate-900 inline-flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Back to Campus Marketing
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">Reddit Opportunity Engine</h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
              Internal research, content, and outreach intelligence. Never auto-posts.
              Use approved API/data-provider workflows only — usernames are hashed by default.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/v2/campus-marketing/reddit/search-planner">AI Search Planner</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/v2/campus-marketing/reddit/search-runner">Search Runner</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/admin/v2/campus-marketing/reddit/import">Import CSV</Link>
            </Button>
            <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
              Read-only ingest
            </Badge>
          </div>
        </div>

        {/* Review summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          <Stat label="New" value={opps.filter(o => o.status === "new").length} />
          <Stat label="CEQ candidates" value={opps.filter(o => o.opportunity_type === "ceq_candidate" && o.status !== "archived").length} />
          <Stat label="Free explainers" value={opps.filter(o => o.opportunity_type === "free_explainer_candidate" && o.status !== "archived").length} />
          <Stat label="Reply candidates" value={opps.filter(o => o.opportunity_type === "reddit_reply_candidate" && o.status !== "archived").length} />
          <Stat label="Campus signals" value={opps.filter(o => o.opportunity_type === "campus_signal" && o.status !== "archived").length} />
          <Stat label="High score (60+)" value={opps.filter(o => (o.opportunity_score || 0) >= 60 && o.status !== "archived").length} />
          <Stat label="Reviewed today" value={opps.filter(o => o.reviewed_at && new Date(o.reviewed_at).toDateString() === new Date().toDateString()).length} />
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="inbox">Opportunities Inbox</TabsTrigger>
            <TabsTrigger value="sources">Sources</TabsTrigger>
            <TabsTrigger value="historical">Historical Scan</TabsTrigger>
            <TabsTrigger value="live">Live Listener</TabsTrigger>
          </TabsList>

          <TabsContent value="inbox" className="mt-4">
            <OpportunitiesInbox
              opps={opps} postById={postById} campusById={campusById}
              courseById={courseById} chapterById={chapterById}
              courses={courses} chapters={chapters}
              loading={loading} onChanged={refetch}
            />
          </TabsContent>

          <TabsContent value="sources" className="mt-4">
            <SourcesPanel
              sources={sources} campuses={campuses} courses={courses}
              loading={loading} onChanged={refetch}
            />
          </TabsContent>

          <TabsContent value="historical" className="mt-4 space-y-4">
            <HistoricalScanPanel campuses={campuses} courses={courses} />
            <HistoricalScanJobsPanel />
          </TabsContent>

          <TabsContent value="live" className="mt-4">
            <LiveListenerPanel sources={sources} onChanged={refetch} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="border-slate-200">
      <CardContent className="p-4">
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Opportunities Inbox
// ─────────────────────────────────────────────────────────────────────
function OpportunitiesInbox({
  opps, postById, campusById, courseById, chapterById, courses, chapters, loading, onChanged,
}: {
  opps: RedditOpportunity[];
  postById: Map<string, RedditPost>;
  campusById: Map<string, CampusLite>;
  courseById: Map<string, CourseLite>;
  chapterById: Map<string, ChapterLite>;
  courses: CourseLite[];
  chapters: ChapterLite[];
  loading: boolean;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<OppStatus | "all">("new");
  const [typeFilter, setTypeFilter] = useState<OppType | "all">("all");
  const [quickFilter, setQuickFilter] = useState<"all" | "ceq" | "explainer" | "reply" | "campus" | "high_score" | "ignore" | "has_task" | "needs_content" | "content_created" | "ready_reply">("all");
  const [search, setSearch] = useState("");
  const [drawer, setDrawer] = useState<RedditOpportunity | null>(null);
  const [makeContentOpp, setMakeContentOpp] = useState<RedditOpportunity | null>(null);
  const [triaging, setTriaging] = useState(false);
  const [byJobOpen, setByJobOpen] = useState(false);
  const [jobOptions, setJobOptions] = useState<Array<{ id: string; label: string; imported: number }>>([]);
  const [selectedJobIds, setSelectedJobIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    return opps.filter(o => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (typeFilter !== "all" && o.opportunity_type !== typeFilter) return false;
      if (quickFilter === "ceq" && o.opportunity_type !== "ceq_candidate") return false;
      if (quickFilter === "explainer" && o.opportunity_type !== "free_explainer_candidate") return false;
      if (quickFilter === "reply" && o.opportunity_type !== "reddit_reply_candidate") return false;
      if (quickFilter === "campus" && o.opportunity_type !== "campus_signal") return false;
      if (quickFilter === "high_score" && (o.opportunity_score || 0) < 60) return false;
      if (quickFilter === "ignore" && o.opportunity_type !== "ignore") return false;
      if (quickFilter === "has_task" && !o.content_task_id) return false;
      if (quickFilter === "needs_content") {
        const isContentType = ["ceq_candidate", "free_explainer_candidate", "short_video_candidate"].includes(o.opportunity_type);
        if (!isContentType || o.content_task_id || o.status === "ignored" || o.status === "archived") return false;
      }
      if (quickFilter === "content_created" && o.status !== "make_content" && !o.content_task_id) return false;
      if (quickFilter === "ready_reply") {
        if (o.opportunity_type !== "reddit_reply_candidate") return false;
        if (!["new", "saved"].includes(o.status)) return false;
      }
      if (search) {
        const post = postById.get(o.reddit_post_id);
        const hay = `${post?.title || ""} ${post?.body || ""} ${post?.subreddit || ""}`.toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [opps, statusFilter, typeFilter, quickFilter, search, postById]);

  const setStatus = async (id: string, status: OppStatus) => {
    const { error } = await (supabase as any).from("reddit_opportunities")
      .update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `Marked ${STATUS_LABEL[status]}` });
      onChanged();
    }
  };

  const addToCeqQueue = async (id: string) => {
    const { error } = await (supabase as any).from("reddit_opportunities")
      .update({
        opportunity_type: "ceq_candidate",
        status: "make_content",
        reviewed_at: new Date().toISOString(),
      }).eq("id", id);
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else { toast({ title: "Added to CEQ queue" }); onChanged(); }
  };

  const copyDraft = async (text: string | null) => {
    if (!text) { toast({ title: "No draft yet", description: "Run AI Triage to generate a draft." }); return; }
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Draft copied to clipboard" });
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const runTriage = async (
    mode: "visible_unreviewed" | "all_unreviewed" | "by_job",
    extra?: { search_job_ids?: string[] },
  ) => {
    setTriaging(true);
    try {
      let body: any = { limit: 50 };
      if (mode === "visible_unreviewed") {
        const ids = filtered.filter(o => !o.ai_summary).slice(0, 50).map(o => o.reddit_post_id);
        if (!ids.length) {
          toast({ title: "Nothing to triage", description: "All visible opportunities already have AI summaries." });
          setTriaging(false);
          return;
        }
        body = { reddit_post_ids: ids };
      } else if (mode === "by_job") {
        const jobIds = extra?.search_job_ids || [];
        if (!jobIds.length) {
          toast({ title: "Pick at least one job" });
          setTriaging(false);
          return;
        }
        body = { search_job_ids: jobIds, limit: 100 };
      }
      // mode === "all_unreviewed" → empty body ⇒ runner picks unreviewed
      const { data, error } = await supabase.functions.invoke("reddit-ai-triage", { body });
      if (error) throw error;
      const processed = (data as any)?.processed || 0;
      toast({
        title: processed ? "Triage complete" : "Nothing triaged",
        description: `Processed ${processed} post(s).`,
      });
      onChanged();
    } catch (e: any) {
      toast({ title: "Triage failed", description: e.message || "Unknown error", variant: "destructive" });
    } finally {
      setTriaging(false);
    }
  };

  const openByJob = async () => {
    setSelectedJobIds(new Set());
    setByJobOpen(true);
    const { data } = await (supabase as any)
      .from("reddit_search_jobs")
      .select("id, search_query, subreddit, provider, imported_count, completed_at, status")
      .gt("imported_count", 0)
      .order("completed_at", { ascending: false })
      .limit(100);
    setJobOptions(
      ((data || []) as any[]).map(j => ({
        id: j.id,
        imported: j.imported_count || 0,
        label: `${j.provider} · ${j.search_query}${j.subreddit ? ` · r/${j.subreddit}` : ""}`,
      })),
    );
  };


  return (
    <Card className="border-slate-200">
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between">
          <span>Inbox ({filtered.length})</span>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-2 w-3.5 h-3.5 text-muted-foreground" />
              <Input className="h-8 pl-7 text-xs w-56" placeholder="Search title or body…"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
              <SelectTrigger className="h-8 text-xs w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.entries(STATUS_LABEL).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={(v: any) => setTypeFilter(v)}>
              <SelectTrigger className="h-8 text-xs w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {Object.entries(OPP_LABEL).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="default" className="h-8 text-xs" disabled={triaging}>
                  {triaging ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />}
                  {triaging ? "Triaging…" : "Run AI Triage"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuItem onClick={() => runTriage("visible_unreviewed")}>
                  Triage visible unreviewed (≤50)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => runTriage("all_unreviewed")}>
                  Triage all unreviewed (project-wide)
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={openByJob}>
                  Triage posts from search jobs…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardTitle>
        <div className="flex flex-wrap gap-1 pt-2">
          {([
            ["all", "All"],
            ["needs_content", "Needs content"],
            ["has_task", "Has content task"],
            ["content_created", "Content created"],
            ["ready_reply", "Ready for reply"],
            ["ceq", "CEQ candidates"],
            ["explainer", "Free explainers"],
            ["reply", "Reply candidates"],
            ["campus", "Campus signals"],
            ["high_score", "High score (60+)"],
            ["ignore", "Ignore"],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setQuickFilter(k as any)}
              className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                quickFilter === k
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 mx-auto animate-spin mb-2" />Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Radio className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <div className="text-sm font-medium text-slate-700">No opportunities yet</div>
            <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
              Opportunities will appear here once Reddit ingestion runs against your active sources.
              Set up sources and a historical scan first.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center w-14">Score</TableHead>
                  <TableHead className="w-32">Type</TableHead>
                  <TableHead>Reddit post</TableHead>
                  <TableHead>Subreddit</TableHead>
                  <TableHead>Match</TableHead>
                  <TableHead className="whitespace-nowrap">Age</TableHead>
                  <TableHead className="text-center">Comments</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(o => {
                  const post = postById.get(o.reddit_post_id);
                  const camp = o.campus_id ? campusById.get(o.campus_id) : null;
                  const course = o.course_id ? courseById.get(o.course_id) : null;
                  const chap = o.chapter_id ? chapterById.get(o.chapter_id) : null;
                  const link = post?.permalink
                    ? (post.permalink.startsWith("http") ? post.permalink : `https://reddit.com${post.permalink}`)
                    : post?.url || null;
                  const created = post?.created_utc || o.created_at;
                  const ageDays = Math.floor((Date.now() - new Date(created).getTime()) / 86400000);
                  return (
                    <TableRow key={o.id} className="align-top">
                      <TableCell className="text-center">
                        <span className={`inline-flex items-center justify-center min-w-[32px] h-7 rounded font-mono text-xs font-bold ${
                          o.opportunity_score >= 60 ? "bg-emerald-100 text-emerald-800"
                          : o.opportunity_score >= 30 ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-600"
                        }`}>
                          {o.opportunity_score}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{OPP_LABEL[o.opportunity_type]}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[360px]">
                        <button className="text-left text-sm font-medium text-slate-900 hover:text-sky-700 line-clamp-2"
                          onClick={() => setDrawer(o)}>
                          {post?.title || "(no title)"}
                        </button>
                        {(o.ai_summary || o.recommended_action) && (
                          <div className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                            {o.recommended_action || (o.ai_summary?.split("\n")[0]?.replace(/\*\*/g, ""))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        r/{post?.subreddit}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="space-y-0.5">
                          {camp && <div className="text-slate-700">{camp.institution_name || camp.name}</div>}
                          {course && <div className="text-muted-foreground">{course.code || course.name}</div>}
                          {chap && <div className="text-muted-foreground">Ch {chap.chapter_number}</div>}
                          {post?.matched_topic && <div className="text-muted-foreground">{post.matched_topic}</div>}
                          {!camp && !course && !chap && !post?.matched_topic && <span className="text-muted-foreground">—</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {ageDays === 0 ? "today" : `${ageDays}d`}
                      </TableCell>
                      <TableCell className="text-center text-xs text-muted-foreground">
                        {post?.comment_count ?? 0}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge className={`text-[10px] border ${STATUS_TONE[o.status]}`}>
                            {STATUS_LABEL[o.status]}
                          </Badge>
                          {o.reply_status && o.reply_status !== "not_started" && (
                            <Badge className={`text-[10px] border ${REPLY_STATUS_TONE[o.reply_status as ReplyStatus]}`}>
                              {REPLY_STATUS_LABEL[o.reply_status as ReplyStatus]}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {link && (
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Open on Reddit"
                              onClick={() => window.open(link, "_blank")}>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="View detail" onClick={() => setDrawer(o)}>
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Actions">
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => setStatus(o.id, "saved")}>
                                <Bookmark className="w-3.5 h-3.5 mr-2" />Save for later
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setMakeContentOpp(o)}>
                                <FilePlus2 className="w-3.5 h-3.5 mr-2" />Create Content Task
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => addToCeqQueue(o.id)}>
                                <ListPlus className="w-3.5 h-3.5 mr-2" />Add to CEQ queue
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => copyDraft(o.ai_response_draft)}>
                                <Copy className="w-3.5 h-3.5 mr-2" />Copy draft reply
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setStatus(o.id, "responded")}>
                                <MessageSquare className="w-3.5 h-3.5 mr-2" />Mark responded
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => setStatus(o.id, "ignored")}>
                                <Ban className="w-3.5 h-3.5 mr-2" />Ignore
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setStatus(o.id, "archived")}>
                                <Archive className="w-3.5 h-3.5 mr-2" />Archive
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <OppDetailDialog
        opp={drawer}
        post={drawer ? postById.get(drawer.reddit_post_id) ?? null : null}
        campus={drawer?.campus_id ? campusById.get(drawer.campus_id) ?? null : null}
        course={drawer?.course_id ? courseById.get(drawer.course_id) ?? null : null}
        chapter={drawer?.chapter_id ? chapterById.get(drawer.chapter_id) ?? null : null}
        onClose={() => setDrawer(null)}
        onStatus={(s) => drawer && setStatus(drawer.id, s).then(() => setDrawer(null))}
        onAddToCeq={() => drawer && addToCeqQueue(drawer.id).then(() => setDrawer(null))}
        onCopyDraft={() => drawer && copyDraft(drawer.ai_response_draft)}
        onMakeContent={() => { if (drawer) { setMakeContentOpp(drawer); setDrawer(null); } }}
        onChanged={onChanged}
      />

      <MakeContentDialog
        opp={makeContentOpp}
        post={makeContentOpp ? postById.get(makeContentOpp.reddit_post_id) ?? null : null}
        courses={courses}
        chapters={chapters}
        onClose={() => setMakeContentOpp(null)}
        onCreated={() => { setMakeContentOpp(null); onChanged(); }}
      />
      <Dialog open={byJobOpen} onOpenChange={setByJobOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base">Triage posts from search jobs</DialogTitle>
          </DialogHeader>
          <div className="text-xs text-muted-foreground">
            Pick one or more completed search jobs. AI will triage their imported posts (up to 100).
          </div>
          <div className="mt-2 max-h-80 overflow-auto rounded border bg-white">
            {jobOptions.length === 0 && (
              <div className="p-3 text-xs text-muted-foreground">No jobs with imported posts.</div>
            )}
            {jobOptions.map(j => {
              const checked = selectedJobIds.has(j.id);
              return (
                <label key={j.id}
                  className={`flex items-start gap-2 px-3 py-2 text-xs border-b cursor-pointer ${checked ? "bg-sky-50" : "hover:bg-slate-50"}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const s = new Set(selectedJobIds);
                      checked ? s.delete(j.id) : s.add(j.id);
                      setSelectedJobIds(s);
                    }}
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="font-mono">{j.label}</div>
                    <div className="text-[10px] text-muted-foreground">{j.imported} imported</div>
                  </div>
                </label>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setByJobOpen(false)}>Cancel</Button>
            <Button size="sm" disabled={triaging || selectedJobIds.size === 0}
              onClick={async () => {
                const ids = Array.from(selectedJobIds);
                setByJobOpen(false);
                await runTriage("by_job", { search_job_ids: ids });
              }}>
              {triaging ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />}
              Triage {selectedJobIds.size} job(s)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function OppDetailDialog({
  opp, post, campus, course, chapter, onClose, onStatus, onAddToCeq, onCopyDraft, onMakeContent, onChanged,
}: {
  opp: RedditOpportunity | null;
  post: RedditPost | null;
  campus: CampusLite | null;
  course: CourseLite | null;
  chapter: ChapterLite | null;
  onClose: () => void;
  onStatus: (s: OppStatus) => void;
  onAddToCeq: () => void;
  onCopyDraft: () => void;
  onMakeContent: () => void;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [notes, setNotes] = useState(opp?.notes || "");
  const [draft, setDraft] = useState(opp?.ai_response_draft || "");
  const [replyNotes, setReplyNotes] = useState(opp?.reply_notes || "");
  const [replyStatus, setReplyStatus] = useState<ReplyStatus>((opp?.reply_status as ReplyStatus) || "not_started");
  const [savingNotes, setSavingNotes] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);

  useEffect(() => {
    setNotes(opp?.notes || "");
    setDraft(opp?.ai_response_draft || "");
    setReplyNotes(opp?.reply_notes || "");
    setReplyStatus((opp?.reply_status as ReplyStatus) || "not_started");
  }, [opp?.id]);

  const updateReply = async (patch: Record<string, any>) => {
    if (!opp) return;
    const { error } = await (supabase as any).from("reddit_opportunities")
      .update(patch).eq("id", opp.id);
    if (error) { toast({ title: "Save failed", description: error.message, variant: "destructive" }); return false; }
    onChanged();
    return true;
  };

  const setReplyStatusAndSave = async (s: ReplyStatus, extra: Record<string, any> = {}) => {
    setReplyStatus(s);
    await updateReply({ reply_status: s, ...extra });
  };

  if (!opp) return null;
  const link = post?.permalink
    ? (post.permalink.startsWith("http") ? post.permalink : `https://reddit.com${post.permalink}`)
    : post?.url || null;
  const created = post?.created_utc || opp.created_at;
  const matchedKw = Array.isArray(post?.matched_keywords) ? post!.matched_keywords as any[] : [];
  const assetMatch = opp.ai_summary?.match(/\*\*Asset idea:\*\*\s*([^\n]+)/i);
  const suggestedAsset = assetMatch?.[1]?.trim() || null;

  const saveNotes = async () => {
    setSavingNotes(true);
    const { error } = await (supabase as any).from("reddit_opportunities")
      .update({ notes }).eq("id", opp.id);
    setSavingNotes(false);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else { toast({ title: "Notes saved" }); onChanged(); }
  };

  const saveDraftEdit = async () => {
    const { error } = await (supabase as any).from("reddit_opportunities")
      .update({ ai_response_draft: draft }).eq("id", opp.id);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else { toast({ title: "Draft updated" }); onChanged(); }
  };

  return (
    <Dialog open={!!opp} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base pr-8">{post?.title || "(untitled post)"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <span>r/{post?.subreddit}</span>
            <span>•</span>
            <span>Posted {new Date(created).toLocaleDateString()}</span>
            <span>•</span>
            <span>Score {post?.score ?? 0}</span>
            <span>•</span>
            <span>{post?.comment_count ?? 0} comments</span>
            {link && (
              <>
                <span>•</span>
                <a href={link} target="_blank" rel="noreferrer"
                  className="text-sky-700 hover:underline inline-flex items-center gap-1">
                  Open on Reddit <ExternalLink className="w-3 h-3" />
                </a>
              </>
            )}
          </div>

          {post?.body && (
            <div className="bg-slate-50 border rounded p-3 text-xs whitespace-pre-wrap max-h-64 overflow-auto">
              {post.body}
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <Field label="Type"><Badge variant="outline" className="text-[10px]">{OPP_LABEL[opp.opportunity_type]}</Badge></Field>
            <Field label="Score"><span className="font-mono font-semibold">{opp.opportunity_score}</span></Field>
            <Field label="Status"><Badge className={`text-[10px] border ${STATUS_TONE[opp.status]}`}>{STATUS_LABEL[opp.status]}</Badge></Field>
            <Field label="Reply risk">
              <span className="text-muted-foreground">
                {opp.ai_summary?.match(/\*\*Reply risk:\*\*\s*(\w+)/i)?.[1] || "—"}
              </span>
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <Field label="Campus">{campus ? (campus.institution_name || campus.name) : <span className="text-muted-foreground">—</span>}</Field>
            <Field label="Course">{course ? (course.code || course.name) : <span className="text-muted-foreground">—</span>}</Field>
            <Field label="Chapter / topic">
              {chapter ? `Ch ${chapter.chapter_number} — ${chapter.chapter_name}` : (post?.matched_topic || <span className="text-muted-foreground">—</span>)}
            </Field>
          </div>

          {matchedKw.length > 0 && (
            <Field label="Matched keywords">
              <div className="flex flex-wrap gap-1 mt-1">
                {matchedKw.map((k: any, i: number) => (
                  <Badge key={i} variant="outline" className="text-[10px]">
                    {k.type}: {k.value}
                  </Badge>
                ))}
              </div>
            </Field>
          )}

          {opp.ai_summary && (
            <Field label="AI summary">
              <div className="text-xs whitespace-pre-wrap bg-slate-50 border rounded p-3">{opp.ai_summary}</div>
            </Field>
          )}

          {suggestedAsset && (
            <Field label="Suggested content asset">
              <div className="text-xs font-medium text-slate-900">{suggestedAsset}</div>
            </Field>
          )}

          {opp.recommended_action && (
            <Field label="Recommended action">
              <div className="text-xs">{opp.recommended_action}</div>
            </Field>
          )}

          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                Suggested reply draft (human review only)
              </span>
              <Badge className={`text-[10px] border ${REPLY_STATUS_TONE[replyStatus]}`}>
                {REPLY_STATUS_LABEL[replyStatus]}
              </Badge>
              {opp.replied_at && (
                <span className="text-[10px] text-muted-foreground">
                  · {new Date(opp.replied_at).toLocaleString()}
                </span>
              )}
            </div>
            <Textarea rows={5} className="text-xs" placeholder="No draft yet — click Draft reply (AI) to generate one."
              value={draft} onChange={e => setDraft(e.target.value)} />
            <div className="flex flex-wrap gap-2 mt-1">
              <Button size="sm" variant="outline" className="h-7 text-xs" disabled={draftBusy} onClick={async () => {
                setDraftBusy(true);
                try {
                  const { data, error } = await supabase.functions.invoke("reddit-content-task-ai", {
                    body: { mode: "draft_reply", post, opportunity: opp },
                  });
                  if (error) throw error;
                  const reply = (data as any)?.reply || "";
                  setDraft(reply);
                  const isSkip = /^SKIP:/i.test(reply.trim());
                  const newStatus: ReplyStatus = isSkip ? "skipped" : "drafted";
                  setReplyStatus(newStatus);
                  await (supabase as any).from("reddit_opportunities")
                    .update({ ai_response_draft: reply, reply_status: newStatus }).eq("id", opp.id);
                  toast({ title: isSkip ? "AI skipped this post" : "Draft generated" });
                  onChanged();
                } catch (e: any) {
                  toast({ title: "Draft failed", description: e.message, variant: "destructive" });
                } finally {
                  setDraftBusy(false);
                }
              }}>
                {draftBusy ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Sparkles className="w-3 h-3 mr-1" />}
                Draft reply (AI)
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={async () => {
                await updateReply({ ai_response_draft: draft });
                toast({ title: "Draft saved" });
              }} disabled={!draft}>
                Save draft
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs" disabled={!draft} onClick={async () => {
                try { await navigator.clipboard.writeText(draft); } catch {}
                await setReplyStatusAndSave("copied");
                toast({ title: "Copied to clipboard" });
              }}>
                <Copy className="w-3 h-3 mr-1" />Copy
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={async () => {
                await setReplyStatusAndSave("posted", { replied_at: new Date().toISOString() });
                toast({ title: "Marked as posted" });
              }}>
                <MessageSquare className="w-3 h-3 mr-1" />Mark posted
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={async () => {
                await setReplyStatusAndSave("skipped");
                toast({ title: "Marked as skipped" });
              }}>
                <Ban className="w-3 h-3 mr-1" />Skip reply
              </Button>
            </div>
            <Textarea rows={2} className="text-xs mt-2" placeholder="Reply notes (why posted/skipped, edits made, etc.)"
              value={replyNotes} onChange={e => setReplyNotes(e.target.value)}
              onBlur={() => { if ((opp.reply_notes || "") !== replyNotes) updateReply({ reply_notes: replyNotes }); }} />
            <p className="text-[10px] text-muted-foreground mt-1">
              Drafts are for manual review only — never auto-posted. Be helpful even if the reader never clicks anything.
            </p>
          </div>

          <Field label="Notes">
            <Textarea rows={3} className="text-xs" placeholder="Internal notes…"
              value={notes} onChange={e => setNotes(e.target.value)} />
            <Button size="sm" variant="outline" className="h-7 text-xs mt-1" onClick={saveNotes} disabled={savingNotes}>
              {savingNotes ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : null}Save notes
            </Button>
          </Field>
        </div>

        <DialogFooter className="flex flex-wrap gap-2 sm:justify-start border-t pt-3">
          <Button size="sm" variant="outline" onClick={() => onStatus("saved")}>
            <Bookmark className="w-3.5 h-3.5 mr-1.5" />Save
          </Button>
          <Button size="sm" variant="outline" onClick={onMakeContent}>
            <FilePlus2 className="w-3.5 h-3.5 mr-1.5" />Create Content Task
          </Button>
          <Button size="sm" variant="outline" onClick={onAddToCeq}>
            <ListPlus className="w-3.5 h-3.5 mr-1.5" />Add to CEQ queue
          </Button>
          <Button size="sm" variant="outline" onClick={onCopyDraft}>
            <Copy className="w-3.5 h-3.5 mr-1.5" />Copy draft
          </Button>
          <Button size="sm" variant="outline" onClick={() => onStatus("responded")}>
            <MessageSquare className="w-3.5 h-3.5 mr-1.5" />Mark responded
          </Button>
          <Button size="sm" variant="outline" onClick={() => onStatus("ignored")}>
            <Ban className="w-3.5 h-3.5 mr-1.5" />Ignore
          </Button>
          <Button size="sm" variant="outline" onClick={() => onStatus("archived")}>
            <Archive className="w-3.5 h-3.5 mr-1.5" />Archive
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type ContentType = "CEQ" | "short_video" | "free_explainer" | "worksheet" | "social_clip";
const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: "CEQ", label: "CEQ" },
  { value: "short_video", label: "Short video" },
  { value: "free_explainer", label: "Free explainer" },
  { value: "worksheet", label: "Worksheet" },
  { value: "social_clip", label: "Social clip" },
];

function MakeContentDialog({
  opp, post, courses, chapters, onClose, onCreated,
}: {
  opp: RedditOpportunity | null;
  post: RedditPost | null;
  courses: CourseLite[];
  chapters: ChapterLite[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [contentType, setContentType] = useState<ContentType>("CEQ");
  const [courseId, setCourseId] = useState<string>("");
  const [chapterId, setChapterId] = useState<string>("");
  const [topic, setTopic] = useState("");
  const [pain, setPain] = useState("");
  const [angle, setAngle] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [notes, setNotes] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [saving, setSaving] = useState(false);

  const permalink = post?.permalink
    ? (post.permalink.startsWith("http") ? post.permalink : `https://reddit.com${post.permalink}`)
    : post?.url || "";

  // Map opportunity_type to default content type
  const defaultType = (t?: string): ContentType => {
    if (t === "ceq_candidate") return "CEQ";
    if (t === "short_video_candidate") return "short_video";
    if (t === "free_explainer_candidate") return "free_explainer";
    return "CEQ";
  };

  useEffect(() => {
    if (!opp) return;
    setContentType(defaultType(opp.opportunity_type));
    setCourseId(opp.course_id || "");
    setChapterId(opp.chapter_id || "");
    setTopic(post?.matched_topic || "");
    setPain("");
    setAngle(opp.recommended_action || "");
    setPriority((opp.opportunity_score || 0) >= 70 ? "high" : "medium");
    setNotes("");
    // Auto-suggest title
    setTitle("");
    if (post) {
      (async () => {
        setSuggesting(true);
        try {
          const { data, error } = await supabase.functions.invoke("reddit-content-task-ai", {
            body: { mode: "suggest_title", post, opportunity: opp },
          });
          if (!error) setTitle((data as any)?.title || "");
        } finally { setSuggesting(false); }
      })();
    }
  }, [opp?.id]);

  if (!opp) return null;

  const filteredChapters = courseId
    ? chapters // chapter list isn't course-filtered in source; show all
    : chapters;

  const regenTitle = async () => {
    if (!post) return;
    setSuggesting(true);
    try {
      const { data, error } = await supabase.functions.invoke("reddit-content-task-ai", {
        body: { mode: "suggest_title", post, opportunity: opp },
      });
      if (error) throw error;
      setTitle((data as any)?.title || "");
    } catch (e: any) {
      toast({ title: "Suggest failed", description: e.message, variant: "destructive" });
    } finally { setSuggesting(false); }
  };

  const create = async () => {
    if (!title.trim()) { toast({ title: "Title required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const { data: inserted, error: insErr } = await (supabase as any)
        .from("content_tasks")
        .insert({
          title: title.trim(),
          content_type: contentType,
          course_id: courseId || null,
          chapter_id: chapterId || null,
          topic: topic || null,
          source_reddit_post_id: opp.reddit_post_id,
          source_permalink: permalink || null,
          student_pain_point: pain || null,
          content_angle: angle || null,
          priority,
          notes: notes || null,
        })
        .select("id")
        .single();
      if (insErr) throw insErr;
      const { error: updErr } = await (supabase as any)
        .from("reddit_opportunities")
        .update({
          status: "make_content",
          content_task_id: inserted.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", opp.id);
      if (updErr) throw updErr;
      toast({ title: "Content task created", description: title.trim() });
      onCreated();
    } catch (e: any) {
      toast({ title: "Create failed", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={!!opp} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">Create content task</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="bg-slate-50 border rounded p-2 text-xs text-muted-foreground">
            <div className="font-medium text-slate-700">{post?.title || "(untitled)"}</div>
            <div>r/{post?.subreddit} · {permalink && <a className="text-sky-700 hover:underline" href={permalink} target="_blank" rel="noreferrer">view post</a>}</div>
          </div>

          <Field label="Title">
            <div className="flex gap-2">
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. CEQ: Effective Interest Method for Bonds Payable" />
              <Button size="sm" variant="outline" onClick={regenTitle} disabled={suggesting} className="shrink-0">
                {suggesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              </Button>
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Content type">
              <Select value={contentType} onValueChange={v => setContentType(v as ContentType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CONTENT_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={priority} onValueChange={v => setPriority(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Course">
              <Select value={courseId || "none"} onValueChange={v => setCourseId(v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {courses.map(c => <SelectItem key={c.id} value={c.id}>{c.code || c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Chapter">
              <Select value={chapterId || "none"} onValueChange={v => setChapterId(v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="none">— None —</SelectItem>
                  {filteredChapters.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      Ch {c.chapter_number} — {c.chapter_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="Topic">
            <Input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Effective interest method" />
          </Field>

          <Field label="Student pain point">
            <Textarea rows={2} value={pain} onChange={e => setPain(e.target.value)}
              placeholder="What is the student stuck on?" />
          </Field>

          <Field label="Content angle">
            <Textarea rows={2} value={angle} onChange={e => setAngle(e.target.value)}
              placeholder="How will we explain it differently?" />
          </Field>

          <Field label="Notes">
            <Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Internal notes…" />
          </Field>

          <div className="text-[10px] text-muted-foreground">
            Source permalink will be saved with the task: {permalink || "—"}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={create} disabled={saving || !title.trim()}>
            {saving ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <FilePlus2 className="w-3.5 h-3.5 mr-1" />}
            Create content task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-[11px] text-muted-foreground">{label}</Label>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Sources Panel
// ─────────────────────────────────────────────────────────────────────
function SourcesPanel({
  sources, campuses, courses, loading, onChanged,
}: {
  sources: RedditSource[];
  campuses: CampusLite[];
  courses: CourseLite[];
  loading: boolean;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [scanningAll, setScanningAll] = useState(false);
  const [scanningId, setScanningId] = useState<string | null>(null);

  const runScan = async (sourceIds?: string[]) => {
    const isAll = !sourceIds || sourceIds.length === 0;
    if (isAll) setScanningAll(true); else setScanningId(sourceIds![0]);
    try {
      const { data, error } = await (supabase as any).functions.invoke("reddit-live-scan", {
        body: sourceIds && sourceIds.length > 0 ? { source_ids: sourceIds, force: true } : { limit: 25 },
      });
      if (error) throw error;
      const results = (data?.results ?? []) as any[];
      const totals = results.reduce((acc, r) => ({
        inserted: acc.inserted + (r.inserted ?? 0),
        opps: acc.opps + (r.opportunities ?? 0),
        triaged: acc.triaged + (r.triaged ?? 0),
      }), { inserted: 0, opps: 0, triaged: 0 });
      toast({
        title: isAll ? "Live scan complete" : "Source scanned",
        description: `${results.length} source(s) • ${totals.inserted} new posts • ${totals.opps} opps • ${totals.triaged} triaged`,
      });
      onChanged();
    } catch (e: any) {
      toast({ title: "Scan failed", description: e.message ?? String(e), variant: "destructive" });
    } finally {
      setScanningAll(false); setScanningId(null);
    }
  };

  const toggleActive = async (id: string, val: boolean) => {
    const { error } = await (supabase as any).from("reddit_sources")
      .update({ is_active: val }).eq("id", id);
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else onChanged();
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this source?")) return;
    const { error } = await (supabase as any).from("reddit_sources").delete().eq("id", id);
    if (error) toast({ title: "Failed", description: error.message, variant: "destructive" });
    else { toast({ title: "Source removed" }); onChanged(); }
  };

  return (
    <Card className="border-slate-200">
      <CardHeader>
        <CardTitle className="text-base flex items-center justify-between">
          <span>Reddit Sources ({sources.length})</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => runScan()} disabled={scanningAll}>
              {scanningAll
                ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                : <Zap className="w-3.5 h-3.5 mr-1.5" />}
              Scan all due
            </Button>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add source
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 mx-auto animate-spin" />
          </div>
        ) : sources.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No sources yet. Add a subreddit, search query, or campus subreddit to start monitoring.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Campus</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Last scanned</TableHead>
                <TableHead className="text-center">Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sources.map(s => {
                const camp = s.campus_id ? campuses.find(c => c.id === s.campus_id) : null;
                const course = s.course_id ? courses.find(c => c.id === s.course_id) : null;
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">{s.source_type.replace(/_/g, " ")}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {s.subreddit_name ? `r/${s.subreddit_name}` : s.search_query || "—"}
                    </TableCell>
                    <TableCell className="text-xs">{camp?.institution_name || camp?.name || "—"}</TableCell>
                    <TableCell className="text-xs">{course?.code || course?.name || "—"}</TableCell>
                    <TableCell className="text-xs">{s.scan_frequency_minutes}m</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {s.last_scanned_at ? new Date(s.last_scanned_at).toLocaleString() : "Never"}
                    </TableCell>
                    <TableCell className="text-center">
                      <Switch checked={s.is_active} onCheckedChange={(v) => toggleActive(s.id, v)} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" className="h-7 text-xs"
                          disabled={scanningId === s.id || !s.is_active}
                          onClick={() => runScan([s.id])}>
                          {scanningId === s.id
                            ? <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                            : <Zap className="w-3 h-3 mr-1" />}
                          Scan
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-rose-600"
                          onClick={() => remove(s.id)}>Delete</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <AddSourceDialog open={open} onOpenChange={setOpen}
        campuses={campuses} courses={courses} onCreated={onChanged} />
    </Card>
  );
}

function AddSourceDialog({
  open, onOpenChange, campuses, courses, onCreated,
}: {
  open: boolean; onOpenChange: (b: boolean) => void;
  campuses: CampusLite[]; courses: CourseLite[]; onCreated: () => void;
}) {
  const { toast } = useToast();
  const [type, setType] = useState<SourceType>("subreddit");
  const [subreddit, setSubreddit] = useState("");
  const [query, setQuery] = useState("");
  const [campusId, setCampusId] = useState<string>("none");
  const [courseId, setCourseId] = useState<string>("none");
  const [frequency, setFrequency] = useState(60);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setType("subreddit"); setSubreddit(""); setQuery("");
    setCampusId("none"); setCourseId("none"); setFrequency(60); setNotes("");
  };

  const submit = async () => {
    if (type !== "search_query" && !subreddit.trim()) {
      toast({ title: "Subreddit required", variant: "destructive" }); return;
    }
    if (type === "search_query" && !query.trim()) {
      toast({ title: "Search query required", variant: "destructive" }); return;
    }
    setSaving(true);
    const { error } = await (supabase as any).from("reddit_sources").insert({
      source_type: type,
      subreddit_name: subreddit.trim().replace(/^r\//, "") || null,
      search_query: query.trim() || null,
      campus_id: campusId === "none" ? null : campusId,
      course_id: courseId === "none" ? null : courseId,
      scan_frequency_minutes: frequency,
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Source added" });
    reset();
    onCreated();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add Reddit source</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Source type</Label>
            <Select value={type} onValueChange={(v: any) => setType(v)}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="subreddit">Subreddit</SelectItem>
                <SelectItem value="campus_subreddit">Campus subreddit</SelectItem>
                <SelectItem value="search_query">Search query</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {type !== "search_query" && (
            <div>
              <Label className="text-xs">Subreddit name</Label>
              <Input className="h-9 text-sm" placeholder="Accounting"
                value={subreddit} onChange={e => setSubreddit(e.target.value)} />
            </div>
          )}
          {type === "search_query" && (
            <div>
              <Label className="text-xs">Search query</Label>
              <Input className="h-9 text-sm" placeholder='e.g. "ACCY 303" OR "intermediate accounting"'
                value={query} onChange={e => setQuery(e.target.value)} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Campus (optional)</Label>
              <Select value={campusId} onValueChange={setCampusId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="none">None</SelectItem>
                  {campuses.slice(0, 500).map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.institution_name || c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Course (optional)</Label>
              <Select value={courseId} onValueChange={setCourseId}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {courses.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.code || c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-xs">Scan frequency (minutes)</Label>
            <Input type="number" min={5} className="h-9 text-sm" value={frequency}
              onChange={e => setFrequency(parseInt(e.target.value) || 60)} />
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea rows={2} className="text-sm" value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={saving}>
            {saving && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Add source
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Historical Scan Panel (placeholder — queues a job spec)
// ─────────────────────────────────────────────────────────────────────
function HistoricalScanPanel({
  campuses, courses,
}: { campuses: CampusLite[]; courses: CourseLite[] }) {
  const { toast } = useToast();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [query, setQuery] = useState("");
  const [subreddit, setSubreddit] = useState("");
  const [campusId, setCampusId] = useState("none");
  const [maxResults, setMaxResults] = useState(500);
  const [provider, setProvider] = useState("arctic_shift");
  const [notes, setNotes] = useState("");

  const [running, setRunning] = useState(false);

  const insertJob = async () => {
    const sub = subreddit.trim().replace(/^r\//, "");
    const search_category = sub ? "subreddit_scan" : "topic";
    const { data, error } = await (supabase as any)
      .from("reddit_search_jobs")
      .insert({
        provider,
        search_query: query.trim(),
        search_category,
        search_target: "posts",
        subreddit: sub || null,
        campus_id: campusId === "none" ? null : campusId,
        date_start: from || null,
        date_end: to || null,
        max_results: maxResults,
        status: "queued",
        metadata: notes ? { notes } : {},
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data.id as string;
  };

  const queue = async () => {
    if (!query.trim()) { toast({ title: "Search query required", variant: "destructive" }); return; }
    try {
      await insertJob();
      toast({ title: "Search job queued", description: "Click 'Run now' to execute, or use the Search Runner." });
      window.dispatchEvent(new CustomEvent("reddit-jobs-changed"));
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  };

  const queueAndRun = async () => {
    if (!query.trim()) { toast({ title: "Search query required", variant: "destructive" }); return; }
    setRunning(true);
    try {
      const id = await insertJob();
      const { data, error } = await supabase.functions.invoke("reddit-search-runner", {
        body: { jobIds: [id], triggerTriage: true },
      });
      if (error) throw new Error(error.message);
      const imported = data?.imported ?? 0;
      toast({ title: "Scan complete", description: `Imported ${imported} post(s).` });
      window.dispatchEvent(new CustomEvent("reddit-jobs-changed"));
    } catch (e: any) {
      toast({ title: "Run failed", description: e.message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card className="border-slate-200">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Calendar className="w-4 h-4" /> Historical Scan Setup
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Queue a one-time historical scan. This stores the spec; the actual ingestion runs when the
          Reddit provider integration is wired in. No raw HTML scraping — approved API/data providers only.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">From (UTC)</Label>
            <Input type="date" className="h-9 text-sm" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">To (UTC)</Label>
            <Input type="date" className="h-9 text-sm" value={to} onChange={e => setTo(e.target.value)} />
          </div>
        </div>
        <div>
          <Label className="text-xs">Search query</Label>
          <Input className="h-9 text-sm" placeholder='e.g. "intermediate accounting" homework help'
            value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Subreddit (optional)</Label>
            <Input className="h-9 text-sm" placeholder="Accounting" value={subreddit}
              onChange={e => setSubreddit(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Campus (optional)</Label>
            <Select value={campusId} onValueChange={setCampusId}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="none">None</SelectItem>
                {campuses.slice(0, 500).map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.institution_name || c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Max results</Label>
            <Input type="number" min={1} className="h-9 text-sm" value={maxResults}
              onChange={e => setMaxResults(parseInt(e.target.value) || 500)} />
          </div>
          <div>
            <Label className="text-xs">Provider</Label>
            <Select value={provider} onValueChange={setProvider}>
              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="manual_csv">Manual CSV import</SelectItem>
                <SelectItem value="arctic_shift">Arctic Shift (historical)</SelectItem>
                <SelectItem value="apify">Apify scraper</SelectItem>
                <SelectItem value="reddit_api">Reddit API (live)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label className="text-xs">Notes</Label>
          <Textarea rows={2} className="text-sm" value={notes} onChange={e => setNotes(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={queue} disabled={running}>Queue only</Button>
          <Button onClick={queueAndRun} disabled={running}>
            {running && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            {running ? "Running…" : "Queue & run now"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────
// Live Listener Panel (read-only summary)
// ─────────────────────────────────────────────────────────────────────
type ProviderStatus = {
  reddit_api: boolean;
  reddit_api_fields: { client_id: boolean; client_secret: boolean; user_agent: boolean };
  arctic_shift: boolean;
  apify: boolean;
  manual_csv: boolean;
  ai_search_planner: boolean;
};

export function useProviderStatus() {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke("reddit-providers-status", { body: {} });
        if (!active) return;
        if (error) throw error;
        setStatus(data as ProviderStatus);
      } catch {
        if (active) setStatus({
          reddit_api: false,
          reddit_api_fields: { client_id: false, client_secret: false, user_agent: false },
          arctic_shift: false, apify: false, manual_csv: true, ai_search_planner: true,
        });
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);
  return { status, loading };
}

type ProviderKey = "manual_csv" | "arctic_shift" | "apify" | "reddit_api";

interface ProviderCardSpec {
  key: ProviderKey;
  name: string;
  status: "enabled" | "configured" | "coming_soon" | "needs_credentials";
  configNote: string;
  notes: string;
  primaryAction: { label: string; href?: string; disabled?: boolean; title?: string };
}

function statusBadge(s: ProviderCardSpec["status"]) {
  const map = {
    enabled:           { cls: "border-emerald-500 text-emerald-700", label: "Enabled" },
    configured:        { cls: "border-emerald-500 text-emerald-700", label: "Configured" },
    coming_soon:       { cls: "border-slate-300 text-slate-500",     label: "Coming soon" },
    needs_credentials: { cls: "border-amber-500 text-amber-700",     label: "Needs credentials" },
  } as const;
  const v = map[s];
  return <Badge variant="outline" className={v.cls}>{v.label}</Badge>;
}

export function RedditDataSourcesCard() {
  const { status, loading } = useProviderStatus();
  const [lastRuns, setLastRuns] = useState<Record<ProviderKey, string | null>>({
    manual_csv: null, arctic_shift: null, apify: null, reddit_api: null,
  });

  useEffect(() => {
    (async () => {
      const { data } = await (supabase as any)
        .from("reddit_scan_jobs")
        .select("provider, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (!data) return;
      const next: Record<ProviderKey, string | null> = {
        manual_csv: null, arctic_shift: null, apify: null, reddit_api: null,
      };
      for (const r of data as any[]) {
        const k = r.provider as ProviderKey;
        if (k in next && !next[k]) next[k] = r.created_at;
      }
      setLastRuns(next);
    })();
  }, []);

  const cards: ProviderCardSpec[] = [
    {
      key: "manual_csv",
      name: "Manual CSV Import",
      status: "enabled",
      configNote: "No setup required.",
      notes: "Paste or upload historical Reddit search results from any source. Best for VA research and quick testing.",
      primaryAction: { label: "Open CSV importer", href: "/admin/v2/campus-marketing/reddit/import" },
    },
    {
      key: "arctic_shift",
      name: "Arctic Shift Historical Search",
      status: status?.arctic_shift ? "configured" : "coming_soon",
      configNote: status?.arctic_shift
        ? "ARCTIC_SHIFT_API_KEY configured."
        : "Add ARCTIC_SHIFT_API_KEY to enable direct integration. CSV exports work today via Manual CSV Import.",
      notes: "Recommended for going back up to 5 years of Reddit history. Search query, subreddit, date range, and max results.",
      primaryAction: { label: "Queue search job", href: "#historical" },
    },
    {
      key: "apify",
      name: "Apify Reddit Scraper",
      status: status?.apify ? "configured" : "coming_soon",
      configNote: status?.apify
        ? "APIFY_API_TOKEN configured."
        : "Optional paid/no-code provider. Add APIFY_API_TOKEN and an actor ID to enable.",
      notes: "Useful for keyword/subreddit scraping. CSV/JSON exports can also be ingested via Manual CSV Import.",
      primaryAction: { label: "Queue search job", href: "#historical" },
    },
    {
      key: "reddit_api",
      name: "Reddit API Live Listener",
      status: status?.reddit_api ? "configured" : "needs_credentials",
      configNote: status?.reddit_api
        ? "REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USER_AGENT configured."
        : "Optional. Requires REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USER_AGENT. Historical workflows do not depend on this.",
      notes: "Live polling of subreddits and search queries. Never auto-posts or scrapes raw HTML.",
      primaryAction: {
        label: "Run live listener",
        disabled: !status?.reddit_api,
        title: !status?.reddit_api ? "Reddit API credentials required" : undefined,
      },
    },
  ];

  return (
    <Card className="border-slate-200">
      <CardHeader>
        <CardTitle className="text-base">Reddit Data Providers</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <p className="text-xs text-muted-foreground">Loading provider status…</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {cards.map((c) => (
              <div key={c.key} className="rounded-md border border-slate-200 p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold">{c.name}</div>
                  {statusBadge(c.status)}
                </div>
                <div className="text-xs text-muted-foreground">{c.notes}</div>
                <div className="text-[11px] text-slate-500">{c.configNote}</div>
                <div className="text-[11px] text-slate-500">
                  Last run: {lastRuns[c.key] ? new Date(lastRuns[c.key]!).toLocaleString() : "Never"}
                </div>
                <div className="pt-1">
                  {c.primaryAction.href ? (
                    <Button
                      asChild={!c.primaryAction.disabled}
                      size="sm"
                      variant="outline"
                      disabled={c.primaryAction.disabled}
                      title={c.primaryAction.title}
                    >
                      {c.primaryAction.disabled
                        ? <span>{c.primaryAction.label}</span>
                        : <a href={c.primaryAction.href}>{c.primaryAction.label}</a>}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={c.primaryAction.disabled}
                      title={c.primaryAction.title}
                    >
                      {c.primaryAction.label}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground pt-1">
          Reddit API credentials are optional. Manual CSV, Arctic Shift, and Apify workflows remain fully usable without them.
          No raw HTML scraping. No auto-posting to Reddit.
        </p>
      </CardContent>
    </Card>
  );
}

function LiveListenerPanel({ sources, onChanged }: { sources: RedditSource[]; onChanged: () => void }) {
  const { status, loading: statusLoading } = useProviderStatus();
  const credsConfigured = !!status?.reddit_api;
  const active = sources.filter(s => s.is_active && s.scan_frequency_minutes > 0);
  return (
    <div className="space-y-4">
      <RedditDataSourcesCard />
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Radio className="w-4 h-4" /> Live Listener
            {!statusLoading && (
              <Badge
                variant="outline"
                className={credsConfigured ? "border-emerald-500 text-emerald-700" : "border-amber-500 text-amber-700"}
              >
                {credsConfigured ? "Ready" : "Disabled — no credentials"}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
        {!credsConfigured && !statusLoading && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 mb-3 text-xs text-amber-900">
            <strong>Reddit API credentials not configured.</strong> Historical imports and provider-based
            imports are still available. To enable live polling, add <code>REDDIT_CLIENT_ID</code>,{" "}
            <code>REDDIT_CLIENT_SECRET</code>, and <code>REDDIT_USER_AGENT</code> as secrets.
          </div>
        )}
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-muted-foreground">
            Active sources are scanned on their configured schedule by the ingestion worker.
            Toggle sources on/off in the Sources tab.
          </p>
          <Button
            size="sm"
            disabled={!credsConfigured || active.length === 0}
            title={!credsConfigured ? "Reddit API credentials required" : undefined}
          >
            <Radio className="w-3.5 h-3.5 mr-1" /> Run Live Reddit Listener
          </Button>
        </div>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">No active sources scheduled.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Last scanned</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {active.map(s => (
                <TableRow key={s.id}>
                  <TableCell className="text-xs font-mono">
                    {s.subreddit_name ? `r/${s.subreddit_name}` : s.search_query}
                  </TableCell>
                  <TableCell className="text-xs">every {s.scan_frequency_minutes}m</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {s.last_scanned_at ? new Date(s.last_scanned_at).toLocaleString() : "Never"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────
// Historical Scan Jobs Panel — list of reddit_search_jobs
// ─────────────────────────────────────────────────────────────────────
type ScanJob = {
  id: string;
  provider: string;
  search_query: string | null;
  subreddit: string | null;
  date_start: string | null;
  date_end: string | null;
  max_results: number;
  status: string;
  results_count: number;
  imported_count: number;
  duplicate_count: number;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
};

const PROVIDER_LABEL: Record<string, string> = {
  manual_csv: "Manual CSV",
  arctic_shift: "Arctic Shift",
  apify: "Apify",
  reddit_api: "Reddit API",
  va_research: "VA Research",
};

const STATUS_CLS: Record<string, string> = {
  draft:           "border-slate-300 text-slate-600",
  planned:         "border-slate-300 text-slate-600",
  queued:          "border-blue-400 text-blue-700",
  running:         "border-amber-400 text-amber-700",
  completed:       "border-emerald-500 text-emerald-700",
  failed:          "border-red-500 text-red-700",
  canceled:        "border-slate-300 text-slate-500",
  paused:          "border-slate-400 text-slate-600",
  skipped:         "border-slate-300 text-slate-500",
  manual_required: "border-purple-400 text-purple-700",
};

function HistoricalScanJobsPanel() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState<ScanJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [providerFilter, setProviderFilter] = useState<string>("all");
  const [runningId, setRunningId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    let q: any = (supabase as any)
      .from("reddit_search_jobs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (providerFilter !== "all") q = q.eq("provider", providerFilter);
    const { data } = await q;
    setJobs((data as ScanJob[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("reddit-jobs-changed", handler);
    return () => window.removeEventListener("reddit-jobs-changed", handler);
    /* eslint-disable-next-line */
  }, [providerFilter]);

  const runJob = async (id: string) => {
    setRunningId(id);
    try {
      const { data, error } = await supabase.functions.invoke("reddit-search-runner", {
        body: { jobIds: [id], triggerTriage: true },
      });
      if (error) throw new Error(error.message);
      toast({ title: "Job ran", description: `Imported ${data?.imported ?? 0} post(s).` });
      await load();
    } catch (e: any) {
      toast({ title: "Run failed", description: e.message, variant: "destructive" });
    } finally {
      setRunningId(null);
    }
  };

  return (
    <Card className="border-slate-200">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Historical Scan Jobs</CardTitle>
        <div className="flex items-center gap-2">
          <Select value={providerFilter} onValueChange={setProviderFilter}>
            <SelectTrigger className="h-8 text-xs w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All providers</SelectItem>
              <SelectItem value="manual_csv">Manual CSV</SelectItem>
              <SelectItem value="arctic_shift">Arctic Shift</SelectItem>
              <SelectItem value="apify">Apify</SelectItem>
              <SelectItem value="reddit_api">Reddit API</SelectItem>
              <SelectItem value="va_research">VA Research</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={load}>Refresh</Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-xs text-muted-foreground py-6 text-center">Loading…</p>
        ) : jobs.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No scan jobs yet. Queue one above or create one from the Manual CSV importer.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Query</TableHead>
                <TableHead>Subreddit</TableHead>
                <TableHead>Date range</TableHead>
                <TableHead className="text-right">Results</TableHead>
                <TableHead className="text-right">Imported</TableHead>
                <TableHead className="text-right">Dupes</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map(j => (
                <TableRow key={j.id}>
                  <TableCell className="text-xs">{PROVIDER_LABEL[j.provider] || j.provider}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_CLS[j.status] || "border-slate-300"}>{j.status}</Badge>
                  </TableCell>
                  <TableCell className="text-xs max-w-[240px] truncate" title={j.search_query || ""}>
                    {j.search_query || <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="text-xs">{j.subreddit ? `r/${j.subreddit}` : "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {j.date_start || "—"} → {j.date_end || "—"}
                  </TableCell>
                  <TableCell className="text-xs text-right">{j.results_count}</TableCell>
                  <TableCell className="text-xs text-right">{j.imported_count}</TableCell>
                  <TableCell className="text-xs text-right">{j.duplicate_count}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(j.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    {(j.status === "queued" || j.status === "failed" || j.status === "planned") && (
                      <Button size="sm" variant="outline" disabled={runningId === j.id}
                        onClick={() => runJob(j.id)}>
                        {runningId === j.id ? <Loader2 className="w-3 h-3 animate-spin" /> : "Run now"}
                      </Button>
                    )}
                    {j.error_message && (
                      <p className="text-[10px] text-red-600 mt-1 max-w-[200px] truncate" title={j.error_message}>{j.error_message}</p>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
