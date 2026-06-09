import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ChevronRight, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Lead {
  id: string;
  school_id: string | null;
  email: string;
  first_name: string | null;
  last_name: string | null;
  affiliation: string | null;
  status: string;
  notes: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  first_opened_at: string | null;
  first_clicked_at: string | null;
  bounced_at: string | null;
  complained_at: string | null;
  replied_at: string | null;
  opens_count: number;
  clicks_count: number;
}

interface School { id: string; school_name: string; waitlist_count: number; }
interface WaitlistSignup { school_id: string | null; }

function pct(num: number, denom: number) {
  if (!denom) return "—";
  return `${((num / denom) * 100).toFixed(1)}%`;
}

function fmtDate(d: string | null) {
  if (!d) return "—";
  const x = new Date(d);
  return `${x.getMonth() + 1}/${x.getDate()}/${String(x.getFullYear()).slice(2)}`;
}

const SECTION_LABELS: Record<string, string> = {
  overall: "Overall",
  "by-school": "By Campus",
  "by-professor": "By Professor",
};

export default function MetricsPanel() {
  const { data: leads = [], isLoading: l1 } = useQuery({
    queryKey: ["outreach-metrics-leads"],
    queryFn: async (): Promise<Lead[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_leads").select("*");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: schools = [], isLoading: l2 } = useQuery({
    queryKey: ["outreach-metrics-schools"],
    queryFn: async (): Promise<School[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_schools").select("id, school_name, waitlist_count")
        .order("school_name");
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: signups = [], isLoading: l3 } = useQuery({
    queryKey: ["outreach-metrics-signups"],
    queryFn: async (): Promise<WaitlistSignup[]> => {
      const { data, error } = await (supabase as any)
        .from("outreach_waitlist_signups").select("school_id");
      if (error) throw error;
      return data ?? [];
    },
  });

  const isLoading = l1 || l2 || l3;

  const overall = useMemo(() => {
    const sent = leads.filter(l => l.sent_at).length;
    const delivered = leads.filter(l => l.delivered_at).length;
    const opens = leads.reduce((acc, l) => acc + (l.opens_count || 0), 0);
    const clicked = leads.filter(l => l.first_clicked_at || (l.clicks_count || 0) > 0).length;
    const replied = leads.filter(l => l.replied_at).length;
    const bounced = leads.filter(l => l.bounced_at).length;
    const complained = leads.filter(l => l.complained_at).length;
    const conversions = signups.length;
    return { sent, delivered, opens, clicked, replied, bounced, complained, conversions };
  }, [leads, signups]);

  const schoolMapById = useMemo(() => new Map(schools.map(s => [s.id, s.school_name])), [schools]);

  const openersList = useMemo(() => {
    return leads
      .filter(l => (l.opens_count || 0) > 0 || !!l.first_opened_at)
      .map(l => ({
        id: l.id,
        name: [l.first_name, l.last_name].filter(Boolean).join(" ") || "—",
        email: l.email,
        school: l.school_id ? (schoolMapById.get(l.school_id) || "—") : "—",
        opens: l.opens_count || 0,
        firstOpened: l.first_opened_at,
      }))
      .sort((a, b) => b.opens - a.opens);
  }, [leads, schoolMapById]);

  const rows = [
    { key: "sent", label: "Emails Sent", count: overall.sent, percentage: "—" },
    { key: "delivered", label: "Delivered", count: overall.delivered, percentage: pct(overall.delivered, overall.sent) },
    { key: "opens", label: "Opens", count: overall.opens, percentage: pct(overall.opens, overall.delivered), expandable: true },
    { key: "clicked", label: "Clicked", count: overall.clicked, percentage: pct(overall.clicked, overall.delivered) },
    { key: "replied", label: "Replied", count: overall.replied, percentage: pct(overall.replied, overall.delivered) },
    {
      key: "conversions",
      label: "Conversions",
      count: overall.conversions,
      percentage: overall.clicked > 0
        ? pct(overall.conversions, overall.clicked)
        : pct(overall.conversions, overall.delivered),
    },
    { key: "bounced", label: "Bounced", count: overall.bounced, percentage: pct(overall.bounced, overall.sent) },
    { key: "complained", label: "Spam Complaints", count: overall.complained, percentage: pct(overall.complained, overall.delivered) },
  ];


  const signupsBySchool = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of signups) {
      if (!s.school_id) continue;
      m.set(s.school_id, (m.get(s.school_id) || 0) + 1);
    }
    return m;
  }, [signups]);

  const leadsBySchool = useMemo(() => {
    const m = new Map<string, Lead[]>();
    for (const l of leads) {
      const k = l.school_id || "__none";
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(l);
    }
    return m;
  }, [leads]);

  const schoolMap = useMemo(() => new Map(schools.map(s => [s.id, s])), [schools]);

  const schoolRows = useMemo(() => {
    return schools.map(s => {
      const ls = leadsBySchool.get(s.id) || [];
      const sent = ls.filter(l => l.sent_at).length;
      const delivered = ls.filter(l => l.delivered_at).length;
      const opens = ls.reduce((acc, l) => acc + (l.opens_count || 0), 0);
      const uniqueOpens = ls.filter(l => l.first_opened_at || (l.opens_count || 0) > 0).length;
      const clicked = ls.filter(l => l.first_clicked_at || (l.clicks_count || 0) > 0).length;
      const replied = ls.filter(l => l.replied_at).length;
      const conversions = signupsBySchool.get(s.id) || s.waitlist_count || 0;
      return { school: s, leads: ls, sent, delivered, opens, uniqueOpens, clicked, replied, conversions };
    }).filter(r => r.sent > 0 || r.leads.length > 0)
      .sort((a, b) => b.sent - a.sent);
  }, [schools, leadsBySchool, signupsBySchool]);

  const professorRows = useMemo(() => {
    return leads
      .filter(l => !!l.sent_at)
      .map(l => ({
        lead: l,
        schoolName: l.school_id ? (schoolMap.get(l.school_id)?.school_name || "—") : "—",
      }))
      .sort((a, b) => {
        const da = a.lead.sent_at ? new Date(a.lead.sent_at).getTime() : 0;
        const db = b.lead.sent_at ? new Date(b.lead.sent_at).getTime() : 0;
        return db - da;
      });
  }, [leads, schoolMap]);

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggle = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const [openSection, setOpenSection] = useState<string>("overall");

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading metrics…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="sticky top-0 z-10 -mx-1 flex items-center gap-1.5 rounded-md border border-border bg-card/95 px-3 py-2 text-xs font-medium text-muted-foreground backdrop-blur">
        <span className="text-foreground">Metrics</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary">
          {openSection ? SECTION_LABELS[openSection] : "—"}
        </span>
      </div>

      <Accordion
        type="single"
        collapsible
        value={openSection}
        onValueChange={(v) => setOpenSection(v)}
        className="space-y-3"
      >
        {/* Overall */}
        <AccordionItem value="overall" className="rounded-lg border border-border bg-card px-4">
          <AccordionTrigger className="text-sm font-semibold uppercase tracking-wide hover:no-underline">
            Overall Campaign Metrics
          </AccordionTrigger>
          <AccordionContent>
            <Card className="overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr className="text-left">
                    <th className="px-4 py-2.5">Metric</th>
                    <th className="px-4 py-2.5 text-right">Count</th>
                    <th className="px-4 py-2.5 text-right">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(r => {
                    const isOpensRow = (r as any).expandable;
                    const isOpen = isOpensRow && expanded.has("__opens");
                    return (
                      <>
                        <tr
                          key={r.key}
                          className={cn("hover:bg-muted/20", isOpensRow && "cursor-pointer")}
                          onClick={() => isOpensRow && toggle("__opens")}
                        >
                          <td className="px-4 py-2.5 font-medium">
                            <span className="inline-flex items-center gap-1.5">
                              {isOpensRow && (
                                <ChevronRight className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
                              )}
                              {r.label}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{r.count}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{r.percentage}</td>
                        </tr>
                        {isOpensRow && isOpen && (
                          <tr key="opens-detail" className="bg-muted/10">
                            <td colSpan={3} className="px-4 py-3">
                              {openersList.length === 0 ? (
                                <div className="text-center text-xs text-muted-foreground">No opens recorded yet.</div>
                              ) : (
                                <div className="overflow-x-auto rounded-md border border-border bg-card">
                                  <table className="w-full text-xs">
                                    <thead className="bg-muted/40 text-[10px] uppercase tracking-wide text-muted-foreground">
                                      <tr className="text-left">
                                        <th className="px-2.5 py-2">Professor</th>
                                        <th className="px-2.5 py-2">Campus</th>
                                        <th className="px-2.5 py-2">Email</th>
                                        <th className="px-2.5 py-2 text-right">Opens</th>
                                        <th className="px-2.5 py-2">First Opened</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                      {openersList.map(o => (
                                        <tr key={o.id} className="hover:bg-muted/20">
                                          <td className="px-2.5 py-1.5 font-medium">{o.name}</td>
                                          <td className="px-2.5 py-1.5">{o.school}</td>
                                          <td className="px-2.5 py-1.5 font-mono text-[11px]">{o.email}</td>
                                          <td className="px-2.5 py-1.5 text-right tabular-nums font-semibold">{o.opens}</td>
                                          <td className="px-2.5 py-1.5 text-muted-foreground">{fmtDate(o.firstOpened)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>

              </table>
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* By School */}
        <AccordionItem value="by-school" className="rounded-lg border border-border bg-card px-4">
          <AccordionTrigger className="text-sm font-semibold uppercase tracking-wide hover:no-underline">
            By School
          </AccordionTrigger>
          <AccordionContent>
            <Card className="overflow-hidden">
              {schoolRows.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">No campus activity yet.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr className="text-left">
                      <th className="w-8 px-3 py-2.5"></th>
                      <th className="px-3 py-2.5">Campus</th>
                      <th className="px-3 py-2.5 text-right">Sent</th>
                      <th className="px-3 py-2.5 text-right">Delivered %</th>
                      <th className="px-3 py-2.5 text-right">Opens</th>
                      <th className="px-3 py-2.5 text-right">Click Rate</th>
                      <th className="px-3 py-2.5 text-right">Reply Rate</th>
                      <th className="px-3 py-2.5 text-right">Conversions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {schoolRows.map(r => {
                      const isOpen = expanded.has(r.school.id);
                      return (
                        <>
                          <tr
                            key={r.school.id}
                            className="cursor-pointer hover:bg-muted/30"
                            onClick={() => toggle(r.school.id)}
                          >
                            <td className="px-3 py-2.5">
                              <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
                            </td>
                            <td className="px-3 py-2.5 font-medium">{r.school.school_name}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{r.sent}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{pct(r.delivered, r.sent)}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {r.opens}<span className="ml-1 text-xs text-muted-foreground">({pct(r.uniqueOpens, r.delivered)})</span>
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{pct(r.clicked, r.delivered)}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{pct(r.replied, r.delivered)}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{r.conversions}</td>
                          </tr>
                          {isOpen && (
                            <tr key={`${r.school.id}-detail`} className="bg-muted/10">
                              <td colSpan={8} className="px-3 py-3">
                                <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <span>Metrics</span>
                                  <ChevronRight className="h-3 w-3" />
                                  <span>By Campus</span>
                                  <ChevronRight className="h-3 w-3" />
                                  <span className="font-semibold text-foreground">{r.school.school_name}</span>
                                </div>
                                <div className="overflow-x-auto rounded-md border border-border bg-card">
                                  <table className="w-full text-xs">
                                    <thead className="bg-muted/40 text-[10px] uppercase tracking-wide text-muted-foreground">
                                      <tr className="text-left">
                                        <th className="px-2.5 py-2">Professor</th>
                                        <th className="px-2.5 py-2">Email</th>
                                        <th className="px-2.5 py-2">Title / Affiliation</th>
                                        <th className="px-2.5 py-2">Sent</th>
                                        <th className="px-2.5 py-2 text-center">Delivered</th>
                                        <th className="px-2.5 py-2 text-right">Opens</th>
                                        <th className="px-2.5 py-2 text-right">Clicks</th>
                                        <th className="px-2.5 py-2 text-center">Replied</th>
                                        <th className="px-2.5 py-2">Notes</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                      {r.leads.map(l => (
                                        <tr key={l.id} className="hover:bg-muted/20">
                                          <td className="px-2.5 py-1.5">
                                            {[l.first_name, l.last_name].filter(Boolean).join(" ") || "—"}
                                          </td>
                                          <td className="px-2.5 py-1.5 font-mono text-[11px]">{l.email}</td>
                                          <td className="px-2.5 py-1.5">{l.affiliation || "—"}</td>
                                          <td className="px-2.5 py-1.5">{fmtDate(l.sent_at)}</td>
                                          <td className="px-2.5 py-1.5 text-center">
                                            {l.delivered_at ? <Check className="mx-auto h-3 w-3 text-emerald-600" /> : "—"}
                                          </td>
                                          <td className="px-2.5 py-1.5 text-right tabular-nums">{l.opens_count || 0}</td>
                                          <td className="px-2.5 py-1.5 text-right tabular-nums">{l.clicks_count || 0}</td>
                                          <td className="px-2.5 py-1.5 text-center">
                                            {l.replied_at ? <Check className="mx-auto h-3 w-3 text-emerald-600" /> : "—"}
                                          </td>
                                          <td className="px-2.5 py-1.5 max-w-[200px] truncate text-muted-foreground">
                                            {l.notes || "—"}
                                          </td>
                                        </tr>
                                      ))}
                                      {r.leads.length === 0 && (
                                        <tr><td colSpan={9} className="px-2.5 py-3 text-center text-muted-foreground">No leads.</td></tr>
                                      )}
                                    </tbody>
                                  </table>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </Card>
          </AccordionContent>
        </AccordionItem>

        {/* By Professor */}
        <AccordionItem value="by-professor" className="rounded-lg border border-border bg-card px-4">
          <AccordionTrigger className="text-sm font-semibold uppercase tracking-wide hover:no-underline">
            By Professor
          </AccordionTrigger>
          <AccordionContent>
            <Card className="overflow-hidden">
              {professorRows.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">No professors emailed yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                      <tr className="text-left">
                        <th className="px-3 py-2.5">Professor</th>
                        <th className="px-3 py-2.5">Campus</th>
                        <th className="px-3 py-2.5">Email</th>
                        <th className="px-3 py-2.5">Sent</th>
                        <th className="px-3 py-2.5 text-center">Delivered</th>
                        <th className="px-3 py-2.5 text-right">Opens</th>
                        <th className="px-3 py-2.5 text-right">Clicks</th>
                        <th className="px-3 py-2.5 text-center">Replied</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {professorRows.map(({ lead: l, schoolName }) => (
                        <tr key={l.id} className="hover:bg-muted/20">
                          <td className="px-3 py-2 font-medium">
                            {[l.first_name, l.last_name].filter(Boolean).join(" ") || "—"}
                          </td>
                          <td className="px-3 py-2">{schoolName}</td>
                          <td className="px-3 py-2 font-mono text-[11px]">{l.email}</td>
                          <td className="px-3 py-2">{fmtDate(l.sent_at)}</td>
                          <td className="px-3 py-2 text-center">
                            {l.delivered_at ? <Check className="mx-auto h-3.5 w-3.5 text-emerald-600" /> : "—"}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{l.opens_count || 0}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{l.clicks_count || 0}</td>
                          <td className="px-3 py-2 text-center">
                            {l.replied_at ? <Check className="mx-auto h-3.5 w-3.5 text-emerald-600" /> : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
