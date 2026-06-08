import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import {
  Mail, Plus, ExternalLink, Send, Check, Loader2, RefreshCw, Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { AccessRestrictedGuard } from "@/components/AccessRestrictedGuard";

type Status = "not_sent" | "sent" | "replied" | "interested" | "not_interested";

interface Lead {
  id: string;
  university: string;
  landing_page_url: string | null;
  contact_name: string | null;
  department: string | null;
  position: string | null;
  email: string;
  status: Status;
  notes: string | null;
  email_sent_at: string | null;
  follow_up_1_sent_at: string | null;
  follow_up_2_sent_at: string | null;
  delivered_at: string | null;
  first_opened_at: string | null;
  first_clicked_at: string | null;
  bounced_at: string | null;
  complained_at: string | null;
  opens_count: number;
  clicks_count: number;
  replies_count: number;
  waitlist_signups_count: number;
}

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: "not_sent", label: "Not Sent" },
  { value: "sent", label: "Sent" },
  { value: "replied", label: "Replied" },
  { value: "interested", label: "Interested" },
  { value: "not_interested", label: "Not Interested" },
];

const STATUS_COLOR: Record<Status, string> = {
  not_sent: "bg-muted text-muted-foreground",
  sent: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  replied: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  interested: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  not_interested: "bg-rose-500/15 text-rose-600 border-rose-500/30",
};

function useLeads() {
  return useQuery({
    queryKey: ["professor-leads"],
    queryFn: async (): Promise<Lead[]> => {
      const { data, error } = await (supabase as any)
        .from("professor_leads")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Lead[];
    },
  });
}

export default function ProfessorOutreachPage() {
  return (
    <AccessRestrictedGuard>
      <div className="mx-auto max-w-7xl px-6 py-6">
        <header className="mb-5">
          <h1 className="text-2xl font-bold tracking-tight">Professor Outreach Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Track outreach to accounting professors. Send, follow up, and measure replies.
          </p>
        </header>

        <Tabs defaultValue="dashboard">
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="leads">Leads</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="mt-4">
            <DashboardPanel />
          </TabsContent>

          <TabsContent value="leads" className="mt-4">
            <LeadsPanel />
          </TabsContent>
        </Tabs>
      </div>
    </AccessRestrictedGuard>
  );
}

// =============================================================
// DASHBOARD
// =============================================================

function DashboardPanel() {
  const { data: leads = [], isLoading, refetch, isRefetching } = useLeads();

  const stats = useMemo(() => {
    const total = leads.length;
    const sent = leads.filter((l) => l.email_sent_at).length;
    const delivered = leads.filter((l) => l.delivered_at).length;
    const opens = leads.reduce((s, l) => s + (l.opens_count || 0), 0);
    const clicks = leads.reduce((s, l) => s + (l.clicks_count || 0), 0);
    const replies = leads.filter((l) => l.status === "replied" || l.status === "interested" || l.status === "not_interested").length;
    const waitlist = leads.reduce((s, l) => s + (l.waitlist_signups_count || 0), 0);
    const bounced = leads.filter((l) => l.bounced_at).length;
    const interested = leads.filter((l) => l.status === "interested").length;
    const bounceRate = sent ? (bounced / sent) * 100 : 0;
    const replyRate = sent ? (replies / sent) * 100 : 0;
    const conversionRate = sent ? (interested / sent) * 100 : 0;

    return [
      { label: "Total Leads", value: total },
      { label: "Emails Sent", value: sent },
      { label: "Delivered", value: delivered },
      { label: "Opens", value: opens },
      { label: "Clicks", value: clicks },
      { label: "Replies", value: replies },
      { label: "Waitlist Signups", value: waitlist },
      { label: "Bounce Rate", value: `${bounceRate.toFixed(1)}%` },
      { label: "Reply Rate", value: `${replyRate.toFixed(1)}%` },
      { label: "Conversion Rate", value: `${conversionRate.toFixed(1)}%` },
    ];
  }, [leads]);

  return (
    <div>
      <div className="mb-3 flex items-center justify-end">
        <Button size="sm" variant="outline" onClick={() => refetch()} disabled={isRefetching}>
          {isRefetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Refresh
        </Button>
      </div>
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {stats.map((s) => (
            <Card key={s.label} className="px-4 py-3">
              <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{s.label}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums">{s.value}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// =============================================================
// LEADS TABLE
// =============================================================

function LeadsPanel() {
  const { data: leads = [], isLoading, refetch } = useLeads();
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Lead | null>(null);
  const [adding, setAdding] = useState(false);
  const [sendingFor, setSendingFor] = useState<Lead | null>(null);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (filter !== "all" && l.status !== filter) return false;
      if (search) {
        const s = search.toLowerCase();
        return [l.university, l.contact_name, l.email, l.department, l.position]
          .filter(Boolean).some((v) => v!.toLowerCase().includes(s));
      }
      return true;
    });
  }, [leads, filter, search]);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <Input
          placeholder="Search university, name, email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 max-w-xs"
        />
        <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
          <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5" /> Add lead
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading leads…
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-6 text-center text-sm text-muted-foreground">
          No leads yet. Hit <strong>Add lead</strong> to start.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/40 text-muted-foreground">
              <tr className="text-left">
                <Th>University</Th>
                <Th>Contact</Th>
                <Th>Email</Th>
                <Th>Status</Th>
                <Th>Sent</Th>
                <Th className="text-right">Del</Th>
                <Th className="text-right">Opens</Th>
                <Th className="text-right">Clicks</Th>
                <Th className="text-right">Repl</Th>
                <Th className="text-right">WL</Th>
                <Th className="text-right">B</Th>
                <Th className="text-right">SC</Th>
                <Th>FU1</Th>
                <Th>FU2</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((l) => (
                <LeadRow
                  key={l.id}
                  lead={l}
                  onEdit={() => setEditing(l)}
                  onSend={() => setSendingFor(l)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <LeadFormDialog
        open={adding || !!editing}
        lead={editing ?? undefined}
        onClose={() => { setAdding(false); setEditing(null); }}
      />
      <SendEmailDialog
        lead={sendingFor}
        onClose={() => setSendingFor(null)}
      />
    </Card>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th className={`px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wide ${className ?? ""}`}>
      {children}
    </th>
  );
}

function fmt(date: string | null) {
  if (!date) return "—";
  const d = new Date(date);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function LeadRow({ lead, onEdit, onSend }: { lead: Lead; onEdit: () => void; onSend: () => void }) {
  const qc = useQueryClient();
  const markReplied = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any)
        .from("professor_leads")
        .update({ status: "replied", replies_count: (lead.replies_count ?? 0) + 1 })
        .eq("id", lead.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["professor-leads"] });
      toast.success("Marked replied");
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  return (
    <tr className="hover:bg-muted/30">
      <td className="px-2.5 py-1.5">
        <div className="font-medium">{lead.university}</div>
        {lead.landing_page_url && (
          <a
            href={lead.landing_page_url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-[10px] text-primary hover:underline"
          >
            <ExternalLink className="h-2.5 w-2.5" /> Landing
          </a>
        )}
      </td>
      <td className="px-2.5 py-1.5">
        <div>{lead.contact_name || "—"}</div>
        <div className="text-[10px] text-muted-foreground">
          {[lead.position, lead.department].filter(Boolean).join(" · ")}
        </div>
      </td>
      <td className="px-2.5 py-1.5 font-mono text-[11px]">{lead.email}</td>
      <td className="px-2.5 py-1.5">
        <Badge variant="outline" className={`text-[10px] ${STATUS_COLOR[lead.status]}`}>
          {STATUS_OPTIONS.find((s) => s.value === lead.status)?.label}
        </Badge>
      </td>
      <td className="px-2.5 py-1.5 tabular-nums">{fmt(lead.email_sent_at)}</td>
      <td className="px-2.5 py-1.5 text-right">{lead.delivered_at ? <Check className="ml-auto h-3 w-3 text-emerald-600" /> : "—"}</td>
      <td className="px-2.5 py-1.5 text-right tabular-nums">{lead.opens_count}</td>
      <td className="px-2.5 py-1.5 text-right tabular-nums">{lead.clicks_count}</td>
      <td className="px-2.5 py-1.5 text-right tabular-nums">{lead.replies_count}</td>
      <td className="px-2.5 py-1.5 text-right tabular-nums">{lead.waitlist_signups_count}</td>
      <td className="px-2.5 py-1.5 text-right">{lead.bounced_at ? "Y" : "—"}</td>
      <td className="px-2.5 py-1.5 text-right">{lead.complained_at ? "Y" : "—"}</td>
      <td className="px-2.5 py-1.5 tabular-nums">{fmt(lead.follow_up_1_sent_at)}</td>
      <td className="px-2.5 py-1.5 tabular-nums">{fmt(lead.follow_up_2_sent_at)}</td>
      <td className="px-2.5 py-1.5">
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="outline" className="h-7 px-2" onClick={onSend} title="Send email">
            <Send className="h-3 w-3" />
          </Button>
          <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => markReplied.mutate()} title="Mark replied">
            <Mail className="h-3 w-3" />
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={onEdit} title="Edit">
            <Pencil className="h-3 w-3" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

// =============================================================
// LEAD FORM (add / edit)
// =============================================================

function LeadFormDialog({ open, lead, onClose }: { open: boolean; lead?: Lead; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Partial<Lead>>(() => lead ?? {
    university: "", landing_page_url: "", contact_name: "", department: "",
    position: "", email: "", status: "not_sent", notes: "",
  });

  // reset when opening a different lead
  useMemo(() => {
    if (open) setForm(lead ?? {
      university: "", landing_page_url: "", contact_name: "", department: "",
      position: "", email: "", status: "not_sent", notes: "",
    });
  }, [open, lead]);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        university: form.university?.trim(),
        landing_page_url: form.landing_page_url?.trim() || null,
        contact_name: form.contact_name?.trim() || null,
        department: form.department?.trim() || null,
        position: form.position?.trim() || null,
        email: form.email?.trim().toLowerCase(),
        status: form.status ?? "not_sent",
        notes: form.notes?.trim() || null,
      };
      if (!payload.university || !payload.email) throw new Error("University and email required");
      if (lead) {
        const { error } = await (supabase as any)
          .from("professor_leads").update(payload).eq("id", lead.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any)
          .from("professor_leads").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["professor-leads"] });
      toast.success(lead ? "Updated" : "Lead added");
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{lead ? "Edit lead" : "Add lead"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label="University *">
            <Input value={form.university ?? ""} onChange={(e) => setForm({ ...form, university: e.target.value })} />
          </Field>
          <Field label="Email *">
            <Input value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Contact name">
            <Input value={form.contact_name ?? ""} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
          </Field>
          <Field label="Position">
            <Input value={form.position ?? ""} onChange={(e) => setForm({ ...form, position: e.target.value })} />
          </Field>
          <Field label="Department">
            <Input value={form.department ?? ""} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </Field>
          <Field label="Status">
            <Select value={form.status ?? "not_sent"} onValueChange={(v) => setForm({ ...form, status: v as Status })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Landing page URL" className="col-span-2">
            <Input value={form.landing_page_url ?? ""} onChange={(e) => setForm({ ...form, landing_page_url: e.target.value })} placeholder="https://learn.surviveaccounting.com/campus/…" />
          </Field>
          <Field label="Notes" className="col-span-2">
            <Textarea rows={3} value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

// =============================================================
// SEND EMAIL
// =============================================================

function SendEmailDialog({ lead, onClose }: { lead: Lead | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [followUp, setFollowUp] = useState<0 | 1 | 2>(0);

  useMemo(() => {
    if (lead) {
      const name = lead.contact_name?.split(/\s+/)[0] ?? "Professor";
      setSubject(`Quick question about accounting students at ${lead.university}`);
      setBody(
        `<p>Hi ${name},</p>` +
        `<p>I'm Lee Ingram — I run Survive Accounting, a study resource used by accounting students at the University of Mississippi.</p>` +
        `<p>I'd love to learn what your students struggle with most in your course, and see if any of our materials could help them.</p>` +
        `<p>Open to a quick reply or even a 10-minute call?</p>` +
        `<p>Thanks,<br/>Lee Ingram<br/>lee@surviveaccounting.com</p>`,
      );
      // suggest follow-up step automatically
      if (lead.email_sent_at && !lead.follow_up_1_sent_at) setFollowUp(1);
      else if (lead.follow_up_1_sent_at && !lead.follow_up_2_sent_at) setFollowUp(2);
      else setFollowUp(0);
    }
  }, [lead?.id]);

  const send = useMutation({
    mutationFn: async () => {
      if (!lead) throw new Error("No lead");
      if (!subject.trim() || !body.trim()) throw new Error("Subject and body required");
      const { data, error } = await supabase.functions.invoke("outreach-send-email", {
        body: { lead_id: lead.id, subject, html: body, follow_up: followUp },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["professor-leads"] });
      toast.success("Email sent");
      onClose();
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to send"),
  });

  if (!lead) return null;

  return (
    <Dialog open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-4 w-4" /> Send to {lead.contact_name || lead.email}
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              · {lead.university}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            From <strong>lee@mail.surviveaccounting.com</strong> · Reply-to <strong>lee@surviveaccounting.com</strong>
          </div>

          <Field label={followUp === 0 ? "First send" : `Follow-up #${followUp}`}>
            <Select value={String(followUp)} onValueChange={(v) => setFollowUp(Number(v) as 0 | 1 | 2)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">First send</SelectItem>
                <SelectItem value="1" disabled={!lead.email_sent_at}>Follow-up #1</SelectItem>
                <SelectItem value="2" disabled={!lead.follow_up_1_sent_at}>Follow-up #2</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label="Subject">
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </Field>

          <Field label="Body (HTML)">
            <Textarea rows={10} value={body} onChange={(e) => setBody(e.target.value)} className="font-mono text-xs" />
          </Field>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={send.isPending} onClick={() => send.mutate()}>
            {send.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
