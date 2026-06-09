import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

type EventRow = {
  id: string;
  lead_id: string | null;
  event_type: string;
  created_at: string;
};

type LeadInfo = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  school_id: string | null;
};

type SchoolInfo = { id: string; school_name: string };

type FeedItem = {
  id: string;
  created_at: string;
  text: string;
};

const VERBS: Record<string, (who: string, where: string) => string> = {
  opened: (w, s) => `${w} at ${s} opened a cold email.`,
  clicked: (w, s) => `${w} at ${s} clicked the campus link.`,
  landing_visit: (w, s) => `${w} at ${s} sent a student to the campus page.`,
  replied: (w, s) => `${w} at ${s} replied to cold email.`,
  complained: (w, s) => `${w} at ${s} marked cold email spam.`,
  bounced: (w, s) => `${w} at ${s} bounced.`,
};

const TRACKED = Object.keys(VERBS);

function formatStamp(iso: string) {
  try {
    return format(new Date(iso), "EEEE, MMMM d 'at' h:mm a");
  } catch {
    return iso;
  }
}

export default function OutreachActivityFeed() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  const buildItems = async (events: EventRow[]): Promise<FeedItem[]> => {
    const leadIds = Array.from(new Set(events.map((e) => e.lead_id).filter(Boolean) as string[]));
    if (!leadIds.length) return [];
    const { data: leads } = await (supabase as any)
      .from("outreach_leads")
      .select("id, first_name, last_name, email, school_id")
      .in("id", leadIds);
    const leadMap = new Map<string, LeadInfo>((leads ?? []).map((l: LeadInfo) => [l.id, l]));
    const schoolIds = Array.from(
      new Set((leads ?? []).map((l: LeadInfo) => l.school_id).filter(Boolean) as string[])
    );
    const schoolMap = new Map<string, string>();
    if (schoolIds.length) {
      const { data: schools } = await (supabase as any)
        .from("outreach_schools")
        .select("id, school_name")
        .in("id", schoolIds);
      (schools ?? []).forEach((s: SchoolInfo) => schoolMap.set(s.id, s.school_name));
    }
    return events
      .map((e) => {
        if (!e.lead_id) return null;
        const lead = leadMap.get(e.lead_id);
        if (!lead) return null;
        const verb = VERBS[e.event_type];
        if (!verb) return null;
        const who =
          [lead.first_name, lead.last_name].filter(Boolean).join(" ").trim() || lead.email;
        const where = (lead.school_id && schoolMap.get(lead.school_id)) || "their campus";
        return { id: e.id, created_at: e.created_at, text: verb(who, where) };
      })
      .filter(Boolean) as FeedItem[];
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await (supabase as any)
        .from("outreach_email_events")
        .select("id, lead_id, event_type, created_at")
        .in("event_type", TRACKED)
        .order("created_at", { ascending: false })
        .limit(25);
      const built = await buildItems((data ?? []) as EventRow[]);
      if (mounted) {
        setItems(built);
        setLoading(false);
      }
    })();

    const channel = supabase
      .channel("outreach-activity-feed")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "outreach_email_events" },
        async (payload) => {
          const row = payload.new as EventRow;
          if (!TRACKED.includes(row.event_type)) return;
          const built = await buildItems([row]);
          if (built.length) setItems((prev) => [built[0], ...prev].slice(0, 25));
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Live activity</h3>
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Latest 25 events
        </span>
      </div>
      {loading ? (
        <p className="text-xs italic text-muted-foreground">Loading…</p>
      ) : items.length === 0 ? (
        <p className="text-xs italic text-muted-foreground">
          No activity yet. Opens, clicks, and replies will appear here.
        </p>
      ) : (
        <ul className="divide-y divide-border/60">
          {items.map((it) => (
            <li
              key={it.id}
              className="flex items-start justify-between gap-4 py-2 text-xs italic text-muted-foreground"
            >
              <span className="min-w-0 flex-1">{it.text}</span>
              <span className="shrink-0 not-italic text-[11px] text-muted-foreground/80">
                {formatStamp(it.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
