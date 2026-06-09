import { useMemo, useState } from "react";
import {
  getSquareLinkForCourseCode,
  SQUARE_FALLBACK_URL,
} from "@/lib/squareBookingLinks";
import { supabase } from "@/integrations/supabase/client";

const NAVY = "#14213D";
const RED = "#CE1126";

const DEFAULT_CODES = ["ACCY 201", "ACCY 202", "ACCY 303", "ACCY 304"];
const FAMILY_LABELS = [
  "Intro 1 — Financial Accounting Principles",
  "Intro 2 — Managerial Accounting Principles",
  "Intermediate Accounting I",
  "Intermediate Accounting II",
];

interface Props {
  open?: boolean; // accepted for back-compat; panel is now always open
  courseCodes: string[];
  onNotSeeingCourse: () => void;
  schoolName?: string | null;
  useFamilyLabels?: boolean;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  campusSlug?: string | null;
}


// Parse #RRGGBB into [r,g,b]
function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([a-f\d]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 1;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function withAlpha(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

export default function BookTutoringPills({
  courseCodes,
  onNotSeeingCourse,
  schoolName,
  useFamilyLabels = false,
  primaryColor,
  secondaryColor,
  campusSlug,
}: Props) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { darkColor, lightColor } = useMemo(() => {
    const p = primaryColor && hexToRgb(primaryColor) ? primaryColor : NAVY;
    const s = secondaryColor && hexToRgb(secondaryColor) ? secondaryColor : RED;
    return luminance(p) <= luminance(s)
      ? { darkColor: p, lightColor: s }
      : { darkColor: s, lightColor: p };
  }, [primaryColor, secondaryColor]);

  // Always show 4 pills. Fill from campus codes; fall back to defaults.
  const displayCodes: string[] = useFamilyLabels
    ? FAMILY_LABELS.slice(0, 4)
    : Array.from({ length: 4 }, (_, i) =>
        courseCodes[i] && courseCodes[i].trim().length > 0 ? courseCodes[i] : DEFAULT_CODES[i]
      );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIdx === null) return;
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email.");
      return;
    }
    setError(null);
    const code = useFamilyLabels ? DEFAULT_CODES[selectedIdx] : displayCodes[selectedIdx];

    // Fire-and-forget lead capture; do not block redirect.
    void supabase
      .from("outreach_student_leads")
      .insert({
        email: trimmed,
        campus_slug: campusSlug ?? null,
        school_name: schoolName ?? null,
        course_code: code,
        source: "campus_landing_pill",
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
        referrer: typeof document !== "undefined" ? document.referrer || null : null,
      })
      .then(() => {}, () => {});

    const url = getSquareLinkForCourseCode(code) ?? SQUARE_FALLBACK_URL;
    window.location.href = url;
  };


  return (
    <div
      className="mx-auto flex w-full max-w-xl flex-col items-center"
      style={{ padding: "24px 16px 16px" }}
    >
      {schoolName && (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 22px",
            borderRadius: 999,
            background: "#FFFFFF",
            border: `1.5px solid ${withAlpha(lightColor, 0.55)}`,
            color: NAVY,
            fontFamily: "Inter, sans-serif",
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "-0.01em",
            boxShadow: `0 0 0 4px ${withAlpha(darkColor, 0.08)}, 0 10px 28px -14px ${withAlpha(darkColor, 0.45)}, 0 6px 16px -10px ${withAlpha(lightColor, 0.55)}`,
            marginBottom: 32,
          }}
        >
          <span aria-hidden style={{ fontSize: 18, lineHeight: 1 }}>🎓</span>
          Supporting students at {schoolName}
        </div>
      )}

      <div
        style={{
          fontFamily: "Inter, sans-serif",
          fontSize: 18,
          fontWeight: 800,
          color: NAVY,
          letterSpacing: "-0.01em",
          textAlign: "center",
          marginBottom: 14,
        }}
      >
        Select Your Course
      </div>

      <div
        className={
          useFamilyLabels
            ? "flex flex-col items-stretch gap-2 w-full max-w-md mx-auto"
            : "flex flex-wrap items-center justify-center gap-2 sm:gap-3"
        }
      >
        {displayCodes.map((code, i) => {
          const active = selectedIdx === i;
          return (
            <button
              key={`${code}-${i}`}
              onClick={() => {
                setSelectedIdx(active ? null : i);
                setEmail("");
                setError(null);
              }}
              style={{
                padding: useFamilyLabels ? "14px 20px" : "10px 18px",
                borderRadius: useFamilyLabels ? 14 : 999,
                border: `1.5px solid ${active ? darkColor : NAVY}`,
                background: active ? darkColor : "#FFFFFF",
                color: active ? "#FFFFFF" : NAVY,
                fontFamily: "Inter, sans-serif",
                fontSize: useFamilyLabels ? 15 : 14,
                fontWeight: 700,
                letterSpacing: "0.01em",
                cursor: "pointer",
                transition: "all 140ms",
                textAlign: "center",
                width: useFamilyLabels ? "100%" : undefined,
              }}
              onMouseEnter={(e) => {
                if (active) return;
                (e.currentTarget as HTMLButtonElement).style.background = withAlpha(darkColor, 0.06);
                (e.currentTarget as HTMLButtonElement).style.borderColor = darkColor;
              }}
              onMouseLeave={(e) => {
                if (active) return;
                (e.currentTarget as HTMLButtonElement).style.background = "#FFFFFF";
                (e.currentTarget as HTMLButtonElement).style.borderColor = NAVY;
              }}
            >
              {code}
            </button>
          );
        })}
      </div>

      {/* Email gate */}
      {selectedIdx !== null && (
        <div
          style={{
            marginTop: 20,
            width: "100%",
            maxWidth: 420,
            padding: "18px 20px",
            borderRadius: 14,
            background: "#FFFFFF",
            border: `1px solid rgba(20, 33, 61, 0.12)`,
            boxShadow: `0 8px 24px -16px ${withAlpha(darkColor, 0.35)}`,
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: "Inter, sans-serif",
              fontSize: useFamilyLabels ? 16 : 20,
              fontWeight: 800,
              color: NAVY,
              letterSpacing: "-0.01em",
            }}
          >
            {displayCodes[selectedIdx]}
          </div>
          {!useFamilyLabels && (
            <div
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: 13,
                color: NAVY,
                opacity: 0.7,
                marginTop: 4,
              }}
            >
              {FAMILY_LABELS[selectedIdx]}
            </div>
          )}

          <div
            style={{
              marginTop: 14,
              fontFamily: "Inter, sans-serif",
              fontSize: 14,
              fontWeight: 600,
              color: NAVY,
            }}
          >
            Enter your email to view availability
          </div>

          <form onSubmit={handleSubmit} style={{ marginTop: 10 }}>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="you@school.edu"
              style={{
                width: "100%",
                padding: "11px 14px",
                borderRadius: 10,
                border: `1.5px solid ${error ? "#EF4444" : "rgba(20, 33, 61, 0.2)"}`,
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                color: NAVY,
                outline: "none",
                transition: "border-color 120ms, box-shadow 120ms",
              }}
              onFocus={(e) => {
                (e.currentTarget as HTMLInputElement).style.borderColor = darkColor;
                (e.currentTarget as HTMLInputElement).style.boxShadow = `0 0 0 3px ${withAlpha(darkColor, 0.18)}`;
              }}
              onBlur={(e) => {
                (e.currentTarget as HTMLInputElement).style.borderColor = error ? "#EF4444" : "rgba(20, 33, 61, 0.2)";
                (e.currentTarget as HTMLInputElement).style.boxShadow = "none";
              }}
            />
            {error && (
              <div
                style={{
                  marginTop: 6,
                  fontFamily: "Inter, sans-serif",
                  fontSize: 12,
                  color: "#EF4444",
                  fontWeight: 500,
                  textAlign: "left",
                }}
              >
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={email.trim().length === 0}
              style={{
                marginTop: 12,
                width: "100%",
                padding: "12px 22px",
                borderRadius: 10,
                background: darkColor,
                color: "#FFFFFF",
                border: "none",
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: "0.02em",
                cursor: email.trim().length === 0 ? "not-allowed" : "pointer",
                opacity: email.trim().length === 0 ? 0.55 : 1,
                transition: "filter 120ms, opacity 120ms",
              }}
              onMouseEnter={(e) => {
                if (email.trim().length === 0) return;
                (e.currentTarget as HTMLButtonElement).style.filter = "brightness(0.92)";
              }}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.filter = "none")}
            >
              View availability →
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={onNotSeeingCourse}
        style={{
          marginTop: 16,
          background: "transparent",
          border: "none",
          padding: 0,
          fontFamily: "Inter, sans-serif",
          fontSize: 13,
          fontStyle: "italic",
          color: NAVY,
          opacity: 0.75,
          cursor: "pointer",
          textDecoration: "underline",
          textUnderlineOffset: 3,
        }}
      >
        Not seeing your course?
      </button>
    </div>
  );
}
