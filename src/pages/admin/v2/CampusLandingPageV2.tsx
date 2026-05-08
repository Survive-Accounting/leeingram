// V2 themed campus landing page.
// Public path:   /campus/:campusSlug   (gated by landing_page_status='live' AND is_active=true)
// Admin preview: /admin/v2/campus-marketing/preview/:campusSlug   (always renders)
import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface ThemeUI {
  background: string; surface: string; surface_alt: string;
  text_primary: string; text_secondary: string;
  cta: string; cta_text: string; border: string; accent_soft: string;
}
interface ThemeJSON {
  brand?: { primary?: string; secondary?: string; tertiary?: string };
  ui?: ThemeUI;
  theme_mode?: "dark" | "light" | "hybrid";
  safe_to_use?: boolean;
}

const FALLBACK_THEME: ThemeJSON = {
  brand: { primary: "#14213D", secondary: "#CE1126", tertiary: "#fcbf49" },
  ui: {
    background: "#0E1A2D", surface: "#14213D", surface_alt: "#1B2C4A",
    text_primary: "#FFFFFF", text_secondary: "rgba(255,255,255,0.72)",
    cta: "#CE1126", cta_text: "#FFFFFF",
    border: "rgba(255,255,255,0.12)", accent_soft: "rgba(206,17,38,0.16)",
  },
  theme_mode: "dark",
};

function detectAccessPeriod(now = new Date()): "beta" | "fall" | "spring" | "summer" {
  const m = now.getMonth() + 1;
  if (m >= 8 && m <= 12) return "fall";
  if (m >= 1 && m <= 5) return "spring";
  if (m >= 6 && m <= 7) return "summer";
  return "beta";
}

interface CampusRow {
  id: string; slug: string; name: string; short_name: string | null;
  mascot: string | null; cheer: string | null;
  landing_page_status: string | null; is_active: boolean;
  generated_theme_json: ThemeJSON | null;
  course_codes_json: any;
}

interface PricingRow {
  id: string; product_type: string; price_cents: number;
  label: string | null; is_active: boolean;
  pricing_tier: string | null; access_period_key: string | null;
  checkout_label: string | null;
  valid_from: string | null; valid_until: string | null;
}

interface CourseMapping {
  sa_label: string;
  local_course_code: string | null;
  local_course_name: string | null;
}

function PriceTag({ p, theme }: { p: PricingRow; theme: ThemeJSON }) {
  const ui = theme.ui!;
  return (
    <div
      className="rounded-xl p-5 flex flex-col"
      style={{ background: ui.surface, borderColor: ui.border, borderWidth: 1 }}
    >
      <div className="text-xs uppercase tracking-wider" style={{ color: ui.text_secondary }}>
        {p.checkout_label || p.label || p.pricing_tier || p.product_type}
      </div>
      <div className="text-3xl font-semibold mt-1" style={{ color: ui.text_primary }}>
        ${(p.price_cents / 100).toFixed(0)}
      </div>
      {p.access_period_key && (
        <div className="text-[11px] mt-1" style={{ color: ui.text_secondary }}>
          {p.access_period_key} access
        </div>
      )}
      <button
        className="mt-4 px-4 py-2 rounded font-semibold text-sm"
        style={{ background: ui.cta, color: ui.cta_text }}
      >
        Get the pass
      </button>
    </div>
  );
}

interface Props { adminPreview?: boolean }

export default function CampusLandingPageV2({ adminPreview = false }: Props) {
  const { campusSlug } = useParams<{ campusSlug: string }>();
  const [searchParams] = useSearchParams();
  const previewPeriodKey = adminPreview ? searchParams.get("period") : null;
  const [campus, setCampus] = useState<CampusRow | null>(null);
  const [pricing, setPricing] = useState<PricingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!campusSlug) return;
      setLoading(true);
      const { data: c } = await (supabase as any)
        .from("campuses")
        .select("id, slug, name, short_name, mascot, cheer, landing_page_status, is_active, generated_theme_json, course_codes_json")
        .eq("slug", campusSlug)
        .maybeSingle();
      if (cancelled) return;

      if (!c) { setNotFound(true); setLoading(false); return; }

      const isLive = c.landing_page_status === "live" && c.is_active === true;
      if (!adminPreview && !isLive) {
        setNotFound(true); setLoading(false); return;
      }

      const { data: p } = await (supabase as any)
        .from("campus_pricing")
        .select("id, product_type, price_cents, label, is_active, pricing_tier, access_period_key, checkout_label, valid_from, valid_until")
        .eq("campus_id", c.id)
        .eq("is_active", true);

      if (cancelled) return;
      setCampus(c as CampusRow);
      setPricing((p || []) as PricingRow[]);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [campusSlug, adminPreview]);

  const theme = useMemo<ThemeJSON>(() => {
    const t = campus?.generated_theme_json;
    if (t?.ui?.background) return t;
    return FALLBACK_THEME;
  }, [campus]);

  const courseMappings = useMemo<CourseMapping[]>(() => {
    if (!campus?.course_codes_json) return [];
    return Object.values(campus.course_codes_json) as CourseMapping[];
  }, [campus]);

  const period = detectAccessPeriod();
  const visiblePricing = useMemo(() => {
    const now = new Date();
    // Admin can preview a specific period via ?period=fall_2026
    if (previewPeriodKey) {
      return pricing.filter(p => p.access_period_key === previewPeriodKey);
    }
    // Public: show only pricing whose access window contains today
    return pricing.filter(p => {
      if (p.valid_from && new Date(p.valid_from) > now) return false;
      if (p.valid_until && new Date(p.valid_until) < now) return false;
      return true;
    });
  }, [pricing, previewPeriodKey]);

  if (loading) {
    return <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-500">Loading…</div>;
  }
  if (notFound || !campus) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-center">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Campus not available</h1>
          <p className="text-sm text-slate-500 mt-2">This landing page isn't live yet.</p>
        </div>
      </div>
    );
  }

  const ui = theme.ui!;
  const brand = theme.brand || {};
  const heroName = campus.short_name || campus.name;

  return (
    <div className="min-h-screen" style={{ background: ui.background, color: ui.text_primary }}>
      {adminPreview && (
        <div className="bg-amber-500 text-amber-950 text-center text-xs font-semibold py-1.5">
          ADMIN PREVIEW · landing_page_status: {campus.landing_page_status} · is_active: {String(campus.is_active)}
          {previewPeriodKey ? ` · previewing period: ${previewPeriodKey}` : " · live pricing window"}
        </div>
      )}

      {/* Hero */}
      <section
        className="px-6 py-16 sm:py-24"
        style={{
          background: `linear-gradient(135deg, ${ui.background} 0%, ${ui.surface_alt} 100%)`,
        }}
      >
        <div className="max-w-5xl mx-auto">
          <div
            className="inline-block px-2 py-1 rounded text-[10px] uppercase tracking-widest mb-4"
            style={{ background: ui.accent_soft, color: brand.primary || ui.cta, border: `1px solid ${ui.border}` }}
          >
            For {heroName} students · {period} {new Date().getFullYear()}
          </div>
          <h1 className="text-4xl sm:text-6xl font-semibold leading-tight">
            Survive Accounting at{" "}
            <span style={{ color: brand.secondary || ui.cta }}>{heroName}</span>.
          </h1>
          <p className="mt-4 text-base sm:text-lg max-w-2xl" style={{ color: ui.text_secondary }}>
            Built for {campus.name}. {campus.mascot ? `Go ${campus.mascot}!` : ""} Past exams, worked solutions,
            and a tutor in your pocket — at the price of one Chick-fil-A meal.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              className="px-5 py-3 rounded-lg font-semibold"
              style={{ background: ui.cta, color: ui.cta_text }}
            >
              Get my access pass
            </button>
            <button
              className="px-5 py-3 rounded-lg font-semibold border"
              style={{ borderColor: ui.border, color: ui.text_primary, background: "transparent" }}
            >
              See sample problems
            </button>
          </div>
          {campus.cheer && (
            <p className="mt-6 text-xs italic" style={{ color: ui.text_secondary }}>
              "{campus.cheer}"
            </p>
          )}
        </div>
      </section>

      {/* Courses */}
      {courseMappings.length > 0 && (
        <section className="px-6 py-12">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl font-semibold mb-1">Your courses</h2>
            <p className="text-sm" style={{ color: ui.text_secondary }}>
              We've mapped {heroName} course codes to our coverage.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mt-5">
              {courseMappings.map((m, i) => (
                <div key={i} className="rounded-lg p-4 border"
                  style={{ background: ui.surface, borderColor: ui.border }}>
                  <div className="text-xs uppercase tracking-widest" style={{ color: ui.text_secondary }}>
                    {m.sa_label}
                  </div>
                  <div className="text-lg font-semibold mt-1">
                    {m.local_course_code || <span style={{ color: ui.text_secondary }}>—</span>}
                  </div>
                  {m.local_course_name && (
                    <div className="text-xs mt-0.5" style={{ color: ui.text_secondary }}>
                      {m.local_course_name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Pricing */}
      {visiblePricing.length > 0 && (
        <section className="px-6 py-12" style={{ background: ui.surface_alt }}>
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl font-semibold mb-1">Pricing</h2>
            <p className="text-sm" style={{ color: ui.text_secondary }}>
              {period} access window · prices for {heroName}.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 mt-5">
              {visiblePricing.slice(0, 3).map(p => (
                <PriceTag key={p.id} p={p} theme={theme} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="px-6 py-10 text-xs" style={{ color: ui.text_secondary, borderTop: `1px solid ${ui.border}` }}>
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>Survive Accounting · {campus.name}</div>
          <div>Questions? lee@surviveaccounting.com</div>
        </div>
      </footer>
    </div>
  );
}
