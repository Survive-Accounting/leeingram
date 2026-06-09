import { useEffect, useRef, useState } from "react";
import {
  getSquareLinkForCourseCode,
  SQUARE_FALLBACK_URL,
} from "@/lib/squareBookingLinks";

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
  open: boolean;
  courseCodes: string[];
  onNotSeeingCourse: () => void;
  schoolName?: string | null;
  useFamilyLabels?: boolean;
}

export default function BookTutoringPills({
  open,
  courseCodes,
  onNotSeeingCourse,
  schoolName,
  useFamilyLabels = false,
}: Props) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  // Always show 4 pills. Fill from campus codes; fall back to defaults.
  // When useFamilyLabels is true (template/no campus codes), show full family names instead.
  const displayCodes: string[] = useFamilyLabels
    ? FAMILY_LABELS.slice(0, 4)
    : Array.from({ length: 4 }, (_, i) =>
        courseCodes[i] && courseCodes[i].trim().length > 0 ? courseCodes[i] : DEFAULT_CODES[i]
      );


  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (open && innerRef.current) {
        setMaxHeight(innerRef.current.scrollHeight);
      } else {
        setMaxHeight(0);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [open, selectedIdx, schoolName, courseCodes.join("|")]);

  useEffect(() => {
    if (!open) setSelectedIdx(null);
  }, [open]);

  const handleBook = (code: string) => {
    const url = getSquareLinkForCourseCode(code) ?? SQUARE_FALLBACK_URL;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      aria-hidden={!open}
      style={{
        maxHeight,
        opacity: open ? 1 : 0,
        overflow: "hidden",
        transition:
          "max-height 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease",
        willChange: "max-height, opacity",
      }}
    >
      <div
        ref={innerRef}
        className="mx-auto flex w-full max-w-xl flex-col items-center"
        style={{ padding: "20px 16px 12px" }}
      >
        {schoolName && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              borderRadius: 999,
              background: "rgba(20, 33, 61, 0.06)",
              color: NAVY,
              fontFamily: "Inter, sans-serif",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.01em",
              marginBottom: 14,
            }}
          >
            <span aria-hidden style={{ fontSize: 14, lineHeight: 1 }}>🎓</span>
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
                onClick={() => setSelectedIdx(active ? null : i)}
                style={{
                  padding: useFamilyLabels ? "14px 20px" : "10px 18px",
                  borderRadius: useFamilyLabels ? 14 : 999,
                  border: `1.5px solid ${active ? RED : NAVY}`,
                  background: active ? RED : "#FFFFFF",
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
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(206, 17, 38, 0.06)";
                  (e.currentTarget as HTMLButtonElement).style.borderColor = RED;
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


        {/* Booking panel */}
        {selectedIdx !== null && (
          <div
            style={{
              marginTop: 18,
              width: "100%",
              maxWidth: 420,
              padding: "16px 18px",
              borderRadius: 14,
              background: "#FFFFFF",
              border: `1px solid rgba(20, 33, 61, 0.12)`,
              boxShadow: "0 8px 24px -16px rgba(20, 33, 61, 0.25)",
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
            <div style={{ marginBottom: 14 }} />
            <button
              type="button"
              onClick={() => handleBook(useFamilyLabels ? DEFAULT_CODES[selectedIdx] : displayCodes[selectedIdx])}
              style={{
                display: "inline-block",
                padding: "11px 22px",
                borderRadius: 999,
                background: RED,
                color: "#FFFFFF",
                border: "none",
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: "0.02em",
                cursor: "pointer",
                transition: "filter 120ms",
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.filter = "brightness(0.92)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.filter = "none")}
            >
              Book Tutoring
            </button>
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
    </div>
  );
}
