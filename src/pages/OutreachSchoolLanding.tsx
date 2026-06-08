// /outreach/school/:slug — renders the campus landing page using the same
// view as /template, but sourced from the `campuses` table instead of
// `campus_landing_pages`.
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import {
  CampusTemplateView,
  type CampusPageRow,
} from "@/pages/CampusTemplatePage";
import { extractCourseCodes } from "@/pages/ProfessorOutreach";

const NAVY = "#14213D";

export default function OutreachSchoolLanding() {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<CampusPageRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    (async () => {
      const { data, error } = await (supabase as any)
        .from("campuses")
        .select(
          "id, name, slug, course_codes_json, mascot, color_primary, color_secondary, approval_status, use_school_colors"
        )
        .eq("slug", slug)
        .maybeSingle();
      if (cancelled) return;
      if (error || !data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const codes = extractCourseCodes(data.course_codes_json);
      const useColors = data.use_school_colors === true;
      setPage({
        id: data.id,
        slug: data.slug,
        school_name: data.name ?? "",
        course_codes: codes,
        mascot: data.mascot ?? null,
        primary_color: data.color_primary ?? null,
        secondary_color: data.color_secondary ?? null,
        booking_link: null,
        notes: null,
        status: data.approval_status === "approved" ? "approved" : "needs_review",
        use_school_colors: useColors,
        color_review_status: useColors ? "approved" : "pending",
        fallback_to_default_colors: true,
      });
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
            School not found
          </h1>
          <p className="mt-2 text-sm" style={{ color: "#6B7280" }}>
            No campus exists for /{slug}.
          </p>
        </div>
      </div>
    );
  }

  return <CampusTemplateView page={page} />;
}
