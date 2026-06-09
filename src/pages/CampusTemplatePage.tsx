// Campus Landing Page Template — wraps the master homepage (StagingLandingPage)
// with a school-specific eyebrow + course codes ribbon.
//
// Routes:
//   /template            -> renders with placeholder/default school data
//   /school/:slug        -> loads from `campus_landing_pages` table by slug
//   /outreach/school/:slug -> uses OutreachSchoolLanding which reuses CampusTemplateView
//
// V1: the only visible changes vs homepage are school name + course codes + URL slug,
// plus *safe* school-color accents (pill borders, divider, small badge, hero glow).
// Surface backgrounds, body text, and primary CTAs always stay default.

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useParams, useSearchParams } from "react-router-dom";
import StagingLandingPage from "@/pages/StagingLandingPage";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import {
  buildSchoolPalette,
  DEFAULT_PALETTE,
  type SchoolPalette,
} from "@/lib/schoolColorSafety";
import BookTutoringPills from "@/components/campus/BookTutoringPills";
import { CampusContactContext } from "@/components/campus/CampusContactContext";
import { useIsLee } from "@/components/AccessRestrictedGuard";

const NAVY = "#14213D";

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
  use_school_colors: boolean;
  color_review_status: "pending" | "approved" | "rejected";
  fallback_to_default_colors: boolean;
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
  use_school_colors: false,
  color_review_status: "pending",
  fallback_to_default_colors: true,
};

function SchoolEyebrowBar({
  schoolName,
  palette,
}: {
  schoolName: string;
  palette: SchoolPalette;
}) {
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
      <span
        aria-hidden
        style={{
          display: "inline-block",
          width: 7,
          height: 7,
          borderRadius: 999,
          background: palette.eyebrowBadge,
          marginRight: 8,
          verticalAlign: "middle",
        }}
      />
      <span style={{ opacity: 0.7 }}>Accounting Help for </span>
      <span style={{ color: "#FFFFFF" }}>{schoolName}</span>
    </div>
  );
}

export function CourseCodesStrip({
  codes,
  palette,
}: {
  codes: string[];
  palette: SchoolPalette;
}) {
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
              border: `1.5px solid ${palette.pillBorder}`,
              background: palette.pillBackground,
              color: palette.pillText,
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
      <div
        aria-hidden
        className="mx-auto"
        style={{
          marginTop: 14,
          maxWidth: 64,
          height: 2,
          borderRadius: 2,
          background: palette.accentDivider,
          opacity: 0.7,
        }}
      />
    </section>
  );
}

function AdminPreviewBar({ slug }: { slug: string }) {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: "rgba(146, 64, 14, 0.92)",
        color: "#FFFBEB",
        borderBottom: "1px solid rgba(252,211,77,0.5)",
        padding: "4px 12px",
        fontFamily: "Inter, sans-serif",
        fontSize: 11,
        fontWeight: 600,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
    >
      <span style={{ letterSpacing: "0.04em" }}>
        Preview Mode — Needs Review
      </span>
      <a
        href={`/outreach?tab=schools&slug=${encodeURIComponent(slug)}&action=approve`}
        style={{
          color: "#FFFBEB",
          textDecoration: "underline",
          textUnderlineOffset: 2,
        }}
      >
        Approve Page
      </a>
      <a
        href={`/outreach?tab=schools&slug=${encodeURIComponent(slug)}&action=edit`}
        style={{
          color: "#FFFBEB",
          textDecoration: "underline",
          textUnderlineOffset: 2,
        }}
      >
        Edit School Details
      </a>
    </div>
  );
}

function HeroGlow({ color }: { color: string }) {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top: 0,
        left: "50%",
        transform: "translateX(-50%)",
        width: 720,
        height: 360,
        background: `radial-gradient(ellipse at center, ${color} 0%, transparent 70%)`,
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

/**
 * Presentational view — given a CampusPageRow, renders the full template:
 * eyebrow bar, hero glow (if school colors active), StagingLandingPage,
 * and the BookTutoring pills mounted into the hero.
 *
 * The honor-`?colors=default|force` URL override is read here so any route
 * that renders this view (template, /school/:slug, /outreach/school/:slug)
 * gets the same preview behavior.
 */
export function CampusTemplateView({ page }: { page: CampusPageRow }) {
  const [searchParams] = useSearchParams();
  const colorsOverride = searchParams.get("colors"); // "force" | "default" | null

  const palette: SchoolPalette = useMemo(() => {
    if (colorsOverride === "default") return DEFAULT_PALETTE;
    if (colorsOverride === "force") {
      return buildSchoolPalette({
        primary: page.primary_color,
        secondary: page.secondary_color,
        useSchoolColors: true,
        colorReviewStatus: "approved",
        fallbackToDefaultColors: false,
      });
    }
    return buildSchoolPalette({
      primary: page.primary_color,
      secondary: page.secondary_color,
      useSchoolColors: page.use_school_colors,
      colorReviewStatus: page.color_review_status,
      fallbackToDefaultColors: page.fallback_to_default_colors,
    });
  }, [page, colorsOverride]);

  const isLee = useIsLee();
  const rootRef = useRef<HTMLDivElement>(null);
  const [pillsMount, setPillsMount] = useState<HTMLDivElement | null>(null);
  const [pillsOpen, setPillsOpen] = useState(false);

  const scrollToContactAndPrefill = () => {
    setPillsOpen(false);
    const contact = document.getElementById("contact-form");
    contact?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent("campus-contact-prefill", {
          detail: {
            message:
              "I'm not seeing my course listed, but I still need help with my accounting course.",
            notSeeingCourse: true,
          },
        })
      );
    }, 500);
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let mount: HTMLDivElement | null = null;
    let tries = 0;
    const tryMount = () => {
      const hero = root.querySelector('[data-export-id="hero"]');
      if (hero) {
        mount = document.createElement("div");
        mount.setAttribute("data-campus-pills-slot", "");
        hero.appendChild(mount);
        setPillsMount(mount);
        return true;
      }
      return false;
    };
    if (!tryMount()) {
      const iv = setInterval(() => {
        tries += 1;
        if (tryMount() || tries > 20) clearInterval(iv);
      }, 100);
      return () => {
        clearInterval(iv);
        mount?.remove();
      };
    }
    return () => {
      mount?.remove();
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest("button, a");
      if (!btn || !root.contains(btn)) return;
      const text = (btn.textContent || "").trim().toLowerCase();
      if (text.startsWith("book tutoring")) {
        e.preventDefault();
        e.stopPropagation();
        root.querySelector('[data-campus-pills-slot]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (text.startsWith("read reviews")) {
        e.preventDefault();
        e.stopPropagation();
        document
          .getElementById("reviews-section")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    root.addEventListener("click", handler, true);
    return () => root.removeEventListener("click", handler, true);
  }, []);

  return (
    <CampusContactContext.Provider
      value={{
        slug: page.slug,
        schoolName: page.school_name,
        courseCodes: page.course_codes,
      }}
    >
      <div ref={rootRef} data-campus-slug={page.slug} className="relative">
        {isLee && page.status !== "approved" && <AdminPreviewBar slug={page.slug} />}
        {palette.usingSchoolColors && <HeroGlow color={palette.heroGlow} />}
        <StagingLandingPage />
        
        {pillsMount &&
          createPortal(
            <BookTutoringPills
              open
              courseCodes={page.course_codes}
              schoolName={page.id === "template-preview" ? null : page.school_name}
              useFamilyLabels={page.id === "template-preview"}
              onNotSeeingCourse={scrollToContactAndPrefill}
              primaryColor={page.primary_color}
              secondaryColor={page.secondary_color}
              campusSlug={page.id === "template-preview" ? null : page.slug}
            />,
            pillsMount
          )}
      </div>
    </CampusContactContext.Provider>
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#F8FAFC" }}>
        <Loader2 className="h-6 w-6 animate-spin" style={{ color: NAVY }} />
      </div>
    );
  }

  if (notFound || !page) {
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

  return <CampusTemplateView page={page} />;
}
