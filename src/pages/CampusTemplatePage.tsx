// Campus Landing Page Template — wraps the master homepage (StagingLandingPage)
// with a school-specific eyebrow + course codes ribbon.
//
// Routes:
//   /template            -> renders with placeholder/default school data
//   /school/:slug        -> loads from `campus_landing_pages` table by slug
//
// V1: the only visible changes vs homepage are school name + course codes + URL slug.
// Mascot, colors, booking link, notes are stored only (future use).

import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import StagingLandingPage from "@/pages/StagingLandingPage";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const NAVY = "#14213D";
const RED = "#CE1126";

export interface CampusPageRow {
  id: string;
  slug: string;
  school_name: string;
  course_codes: string[];
  mascot: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  booking_link: string | null;
  notes: string | null;
  status: "needs_review" | "approved";
}

const DEFAULTS: CampusPageRow = {
  id: "template-preview",
  slug: "template",
  school_name: "Your School",
  course_codes: ["ACCY 201", "ACCY 202", "ACCY 303", "ACCY 304"],
  mascot: null,
  primary_color: null,
  secondary_color: null,
  booking_link: null,
  notes: null,
  status: "needs_review",
};

function SchoolEyebrowBar({ schoolName }: { schoolName: string }) {
  return (
    <div
      style={{
        background: NAVY,
        color: "#FFFFFF",
        padding: "10px 16px",
        textAlign: "center",
        fontFamily: "Inter, sans-serif",
        fontSize: 12,
        fontWeight: 700,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
      }}
    >
      <span style={{ opacity: 0.7 }}>Accounting Help for </span>
      <span style={{ color: "#FFFFFF" }}>{schoolName}</span>
    </div>
  );
}

function CourseCodesStrip({ codes }: { codes: string[] }) {
  if (!codes.length) return null;
  return (
    <section
      style={{
        background: "#FFFFFF",
        borderTop: "1px solid #E5E7EB",
        borderBottom: "1px solid #E5E7EB",
        padding: "18px 16px",
      }}
    >
      <div
        className="mx-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3"
        style={{ maxWidth: 880 }}
      >
        <span
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 13,
            fontWeight: 600,
            color: "#6B7280",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            marginRight: 6,
          }}
        >
          Helping students in:
        </span>
        {codes.map((code) => (
          <span
            key={code}
            style={{
              display: "inline-block",
              padding: "6px 12px",
              borderRadius: 999,
              border: `1px solid ${NAVY}`,
              background: "#F8FAFC",
              color: NAVY,
              fontFamily: "Inter, sans-serif",
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: "0.02em",
            }}
          >
            {code}
          </span>
        ))}
      </div>
    </section>
  );
}

function NeedsReviewBanner() {
  return (
    <div
      style={{
        background: "#FEF3C7",
        color: "#92400E",
        borderBottom: "1px solid #FCD34D",
        padding: "6px 12px",
        textAlign: "center",
        fontFamily: "Inter, sans-serif",
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      Preview — Needs Review
    </div>
  );
}

export default function CampusTemplatePage() {
  const { slug } = useParams<{ slug?: string }>();
  const [page, setPage] = useState<CampusPageRow | null>(slug ? null : DEFAULTS);
  const [loading, setLoading] = useState(!!slug);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    (async () => {
      const { data, error } = await (supabase as any)
        .from("campus_landing_pages")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setNotFound(true);
      } else {
        setPage(data as CampusPageRow);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const ctx = useMemo(() => page ?? DEFAULTS, [page]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F8FAFC" }}>
        <Loader2 className="h-6 w-6 animate-spin" style={{ color: NAVY }} />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "#F8FAFC" }}>
        <div className="text-center">
          <h1 style={{ fontFamily: "'DM Serif Display', serif", color: NAVY, fontSize: 32 }}>
            Page not found
          </h1>
          <p className="mt-2 text-sm" style={{ color: "#6B7280" }}>
            No campus landing page exists for /{slug}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div data-campus-slug={ctx.slug}>
      {ctx.status !== "approved" && <NeedsReviewBanner />}
      <SchoolEyebrowBar schoolName={ctx.school_name} />
      <CourseCodesStrip codes={ctx.course_codes} />
      <StagingLandingPage />
    </div>
  );
}
