import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Papa from "papaparse";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { ArrowLeft, Upload, FileText, Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react";

type CsvRow = {
  source?: string;
  subreddit?: string;
  reddit_post_id?: string;
  title?: string;
  body?: string;
  permalink?: string;
  url?: string;
  created_utc?: string;
  score?: string | number;
  comment_count?: string | number;
  search_query?: string;
  matched_campus_name?: string;
  matched_course_code?: string;
  matched_textbook?: string;
  matched_topic?: string;
  notes?: string;
  [k: string]: any;
};

type ParsedRow = CsvRow & {
  __valid: boolean;
  __errors: string[];
  __derivedPostId?: string;
};

type ImportSummary = {
  total: number;
  imported: number;
  duplicatesSkipped: number;
  campusMatches: number;
  unmatchedCampuses: string[];
  missingPermalinks: number;
  errors: { row: number; message: string }[];
  insertedPostIds: string[];
};

const REQUIRED = ["title", "permalink", "subreddit", "created_utc"] as const;

function extractRedditId(permalink?: string, url?: string): string | undefined {
  const s = (permalink || url || "").toString();
  const m = s.match(/\/comments\/([a-z0-9]+)/i);
  return m?.[1];
}

function parseCreatedUtc(v?: string | number): string | null {
  if (v === undefined || v === null || v === "") return null;
  const s = String(v).trim();
  if (/^\d{10}$/.test(s)) return new Date(parseInt(s, 10) * 1000).toISOString();
  if (/^\d{13}$/.test(s)) return new Date(parseInt(s, 10)).toISOString();
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function normalizeName(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

export default function RedditHistoricalImport() {
  const [pasted, setPasted] = useState("");
  const [importSource, setImportSource] = useState<string>("csv_paste");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [triaging, setTriaging] = useState(false);

  const validCount = useMemo(() => rows.filter((r) => r.__valid).length, [rows]);
  const invalidCount = rows.length - validCount;

  function validate(raw: CsvRow[]): ParsedRow[] {
    return raw.map((r) => {
      const errors: string[] = [];
      const row: ParsedRow = { ...r, __valid: true, __errors: errors };
      for (const f of REQUIRED) {
        if (!r[f] || String(r[f]).trim() === "") {
          errors.push(`missing ${f}`);
        }
      }
      const ts = parseCreatedUtc(r.created_utc);
      if (r.created_utc && !ts) errors.push("invalid created_utc");
      row.__derivedPostId = (r.reddit_post_id && String(r.reddit_post_id).trim()) || extractRedditId(r.permalink, r.url);
      row.__valid = errors.length === 0;
      return row;
    });
  }

  function handleParseText() {
    if (!pasted.trim()) { toast.error("Paste CSV first"); return; }
    setParsing(true);
    Papa.parse<CsvRow>(pasted, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
      complete: (res) => {
        const v = validate(res.data || []);
        setRows(v);
        setSummary(null);
        setParsing(false);
        toast.success(`Parsed ${v.length} rows`);
      },
      error: (e) => { setParsing(false); toast.error(`Parse error: ${e.message}`); },
    });
  }

  function handleFile(file: File) {
    setParsing(true);
    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_"),
      complete: (res) => {
        const v = validate(res.data || []);
        setRows(v);
        setSummary(null);
        setParsing(false);
        toast.success(`Parsed ${v.length} rows from ${file.name}`);
      },
      error: (e) => { setParsing(false); toast.error(`Parse error: ${e.message}`); },
    });
  }

  async function runImport() {
    if (!rows.length) { toast.error("No rows to import"); return; }
    setImporting(true);
    setSummary(null);
    try {
      const valid = rows.filter((r) => r.__valid);
      const result: ImportSummary = {
        total: rows.length,
        imported: 0,
        duplicatesSkipped: 0,
        campusMatches: 0,
        unmatchedCampuses: [],
        missingPermalinks: rows.filter((r) => !r.permalink).length,
        errors: [],
        insertedPostIds: [],
      };

      const { data: campuses } = await supabase
        .from("campuses")
        .select("id, institution_name, canonical_name, short_name");
      const campusIndex = new Map<string, string>();
      (campuses || []).forEach((c: any) => {
        [c.institution_name, c.canonical_name, c.short_name]
          .filter(Boolean)
          .forEach((n: string) => campusIndex.set(normalizeName(n), c.id));
      });

      const postIds = valid.map((r) => r.__derivedPostId).filter(Boolean) as string[];
      const permalinks = valid.map((r) => r.permalink).filter(Boolean) as string[];
      const existingIds = new Set<string>();
      const existingPerms = new Set<string>();
      if (postIds.length) {
        const { data } = await supabase.from("reddit_posts").select("reddit_post_id").in("reddit_post_id", postIds);
        (data || []).forEach((d: any) => d.reddit_post_id && existingIds.add(d.reddit_post_id));
      }
      if (permalinks.length) {
        const { data } = await supabase.from("reddit_posts").select("permalink").in("permalink", permalinks);
        (data || []).forEach((d: any) => d.permalink && existingPerms.add(d.permalink));
      }

      const unmatched = new Set<string>();
      const seenInBatch = new Set<string>();
      const toInsert: any[] = [];
      const insertRowMap: number[] = [];

      valid.forEach((r, idx) => {
        const key = r.__derivedPostId || r.permalink;
        if (!key) return;
        if (seenInBatch.has(key)) { result.duplicatesSkipped++; return; }
        if (r.__derivedPostId && existingIds.has(r.__derivedPostId)) { result.duplicatesSkipped++; return; }
        if (r.permalink && existingPerms.has(r.permalink)) { result.duplicatesSkipped++; return; }
        seenInBatch.add(key);

        let campusId: string | null = null;
        if (r.matched_campus_name && r.matched_campus_name.trim()) {
          const norm = normalizeName(r.matched_campus_name);
          campusId = campusIndex.get(norm) || null;
          if (!campusId) {
            for (const [name, id] of campusIndex.entries()) {
              if (name.includes(norm) || norm.includes(name)) { campusId = id; break; }
            }
          }
          if (campusId) result.campusMatches++;
          else unmatched.add(r.matched_campus_name);
        }

        const matchedKeywords: any[] = [];
        if (r.matched_course_code) matchedKeywords.push({ type: "course_code", value: r.matched_course_code });
        if (r.matched_textbook) matchedKeywords.push({ type: "textbook", value: r.matched_textbook });
        if (r.search_query) matchedKeywords.push({ type: "search_query", value: r.search_query });

        toInsert.push({
          reddit_post_id: r.__derivedPostId || null,
          subreddit: r.subreddit,
          title: r.title,
          body: r.body || null,
          permalink: r.permalink,
          url: r.url || null,
          created_utc: parseCreatedUtc(r.created_utc),
          score: Number(r.score) || 0,
          comment_count: Number(r.comment_count) || 0,
          matched_keywords: matchedKeywords,
          matched_campus_id: campusId,
          matched_topic: r.matched_topic || null,
          source_type: r.source || importSource,
          import_source: importSource,
          raw_json: r,
        });
        insertRowMap.push(idx);
      });

      const BATCH = 100;
      const insertedIds: string[] = [];
      for (let i = 0; i < toInsert.length; i += BATCH) {
        const slice = toInsert.slice(i, i + BATCH);
        const { data, error } = await supabase
          .from("reddit_posts")
          .insert(slice)
          .select("id, matched_campus_id");
        if (error) {
          result.errors.push({ row: i, message: error.message });
          continue;
        }
        result.imported += data?.length || 0;
        (data || []).forEach((d: any) => insertedIds.push(d.id));
      }

      if (insertedIds.length) {
        const oppRows = insertedIds.map((id, idx) => ({
          reddit_post_id: id,
          campus_id: toInsert[idx]?.matched_campus_id || null,
          opportunity_type: "campus_signal",
          opportunity_score: 0,
          status: "new",
          recommended_action: null,
        }));
        for (let i = 0; i < oppRows.length; i += BATCH) {
          const { error } = await supabase.from("reddit_opportunities").insert(oppRows.slice(i, i + BATCH));
          if (error) result.errors.push({ row: -1, message: `opportunities: ${error.message}` });
        }
      }

      result.unmatchedCampuses = Array.from(unmatched);
      result.insertedPostIds = insertedIds;
      setSummary(result);
      toast.success(`Imported ${result.imported} of ${result.total}`);
    } catch (e: any) {
      toast.error(e.message || "Import failed");
    } finally {
      setImporting(false);
    }
  }

  async function runAiTriage() {
    if (!summary?.insertedPostIds?.length) { toast.error("Nothing to triage"); return; }
    setTriaging(true);
    try {
      const { data, error } = await supabase.functions.invoke("reddit-ai-triage", {
        body: { reddit_post_ids: summary.insertedPostIds },
      });
      if (error) throw error;
      toast.success(`Triage queued for ${summary.insertedPostIds.length} posts`);
      console.log("triage result", data);
    } catch (e: any) {
      toast.error(e.message || "Triage failed (edge function may not be deployed yet)");
    } finally {
      setTriaging(false);
    }
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/admin/v2/campus-marketing/reddit"><ArrowLeft className="h-4 w-4 mr-1" />Back</Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Historical Reddit Import</h1>
              <p className="text-sm text-muted-foreground">Internal research only — no auto-posting.</p>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">1. Source</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Import source</Label>
              <Select value={importSource} onValueChange={setImportSource}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv_paste">CSV Paste</SelectItem>
                  <SelectItem value="csv_upload">CSV Upload</SelectItem>
                  <SelectItem value="reddit_search">Reddit Search</SelectItem>
                  <SelectItem value="google_site_search">Google Site Search</SelectItem>
                  <SelectItem value="arctic_shift">Arctic Shift</SelectItem>
                  <SelectItem value="apify">Apify</SelectItem>
                  <SelectItem value="manual_va">Manual VA Research</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Upload CSV file</Label>
              <Input type="file" accept=".csv,text/csv" onChange={(e) => {
                const f = e.target.files?.[0]; if (f) { setImportSource("csv_upload"); handleFile(f); }
              }} />
            </div>
            <div className="md:col-span-2 space-y-2">
              <Label>Or paste CSV</Label>
              <Textarea
                rows={8}
                placeholder="source,subreddit,reddit_post_id,title,body,permalink,url,created_utc,score,comment_count,search_query,matched_campus_name,matched_course_code,matched_textbook,matched_topic,notes"
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                className="font-mono text-xs"
              />
              <div className="flex gap-2">
                <Button onClick={handleParseText} disabled={parsing}>
                  <FileText className="h-4 w-4 mr-2" />Parse Pasted CSV
                </Button>
                {rows.length > 0 && (
                  <Button onClick={() => { setRows([]); setSummary(null); setPasted(""); }} variant="outline">
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {rows.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>2. Preview ({rows.length} rows)</span>
                <div className="flex gap-2">
                  <Badge variant="outline" className="border-green-500 text-green-700">{validCount} valid</Badge>
                  {invalidCount > 0 && <Badge variant="outline" className="border-amber-500 text-amber-700">{invalidCount} invalid</Badge>}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-md max-h-[400px] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Subreddit</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Permalink</TableHead>
                      <TableHead>Campus</TableHead>
                      <TableHead>Course</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.slice(0, 200).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                        <TableCell>
                          {r.__valid
                            ? <CheckCircle2 className="h-4 w-4 text-green-600" />
                            : <span className="text-xs text-amber-700" title={r.__errors.join(", ")}><AlertTriangle className="h-4 w-4 inline" /> {r.__errors[0]}</span>}
                        </TableCell>
                        <TableCell className="text-xs">{r.subreddit || "-"}</TableCell>
                        <TableCell className="text-xs max-w-[300px] truncate">{r.title || "-"}</TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{r.permalink || "-"}</TableCell>
                        <TableCell className="text-xs">{r.matched_campus_name || "-"}</TableCell>
                        <TableCell className="text-xs">{r.matched_course_code || "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {rows.length > 200 && (
                  <div className="p-2 text-xs text-muted-foreground text-center">
                    Showing first 200 of {rows.length} rows.
                  </div>
                )}
              </div>
              <div className="mt-4 flex gap-2">
                <Button onClick={runImport} disabled={importing || validCount === 0}>
                  <Upload className="h-4 w-4 mr-2" />
                  {importing ? "Importing..." : `Import ${validCount} Valid Rows`}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {summary && (
          <Card>
            <CardHeader><CardTitle className="text-base">3. Import Summary</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                <Stat label="Total rows" value={summary.total} />
                <Stat label="Imported" value={summary.imported} accent="green" />
                <Stat label="Duplicates skipped" value={summary.duplicatesSkipped} />
                <Stat label="Campus matches" value={summary.campusMatches} accent="green" />
                <Stat label="Missing permalinks" value={summary.missingPermalinks} accent="amber" />
                <Stat label="Errors" value={summary.errors.length} accent={summary.errors.length ? "red" : undefined} />
              </div>

              {summary.unmatchedCampuses.length > 0 && (
                <div>
                  <Label className="text-xs">Unmatched campus names</Label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {summary.unmatchedCampuses.map((n) => (
                      <Badge key={n} variant="outline" className="border-amber-500 text-amber-700 text-xs">{n}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {summary.errors.length > 0 && (
                <div>
                  <Label className="text-xs">Errors</Label>
                  <div className="text-xs font-mono bg-muted/50 p-2 rounded max-h-32 overflow-auto">
                    {summary.errors.map((e, i) => (<div key={i}>row {e.row}: {e.message}</div>))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t">
                <Button onClick={runAiTriage} disabled={triaging || !summary.insertedPostIds.length} variant="default">
                  <Sparkles className="h-4 w-4 mr-2" />
                  {triaging ? "Running..." : `Run AI Triage on ${summary.insertedPostIds.length} Imported Posts`}
                </Button>
                <Button asChild variant="outline">
                  <Link to="/admin/v2/campus-marketing/reddit">View Inbox</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: "green" | "amber" | "red" }) {
  const color = accent === "green" ? "text-green-700" : accent === "amber" ? "text-amber-700" : accent === "red" ? "text-red-700" : "text-foreground";
  return (
    <div className="border rounded-md p-3">
      <div className="text-[10px] uppercase text-muted-foreground tracking-wide">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
