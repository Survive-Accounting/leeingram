import { useEffect, useRef, useState } from "react";
import {
  getSquareLinkForCourseCode,
  SQUARE_FALLBACK_URL,
} from "@/lib/squareBookingLinks";

const NAVY = "#14213D";
const RED = "#CE1126";

interface Props {
  open: boolean;
  courseCodes: string[];
  onNotSeeingCourse: () => void;
  schoolName?: string | null;
}

export default function BookTutoringPills({
  open,
  courseCodes,
  onNotSeeingCourse,
  schoolName,
}: Props) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState(0);

  useEffect(() => {
    if (open && innerRef.current) {
      setMaxHeight(innerRef.current.scrollHeight);
    } else {
      setMaxHeight(0);
    }
  }, [open, courseCodes.length, schoolName]);

  const handlePill = (code: string) => {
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
          "max-height 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease",
        willChange: "max-height, opacity",
      }}
    >
      <div
        ref={innerRef}
        className="mx-auto flex w-full max-w-md flex-col items-center"
        style={{ padding: "16px 16px 8px" }}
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
              marginBottom: 12,
            }}
          >
            <span aria-hidden style={{ fontSize: 14, lineHeight: 1 }}>🎓</span>
            Supporting students at {schoolName}
          </div>
        )}
        <div
          style={{
            fontFamily: "Inter, sans-serif",
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: NAVY,
            marginBottom: 12,
          }}
        >
          Select Your Course
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {courseCodes.map((code) => (
            <button
              key={code}
              onClick={() => handlePill(code)}
              style={{
                padding: "10px 18px",
                borderRadius: 999,
                border: `1.5px solid ${NAVY}`,
                background: "#FFFFFF",
                color: NAVY,
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: "0.02em",
                cursor: "pointer",
                transition: "all 120ms",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = RED;
                (e.currentTarget as HTMLButtonElement).style.color = "#FFFFFF";
                (e.currentTarget as HTMLButtonElement).style.borderColor = RED;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background = "#FFFFFF";
                (e.currentTarget as HTMLButtonElement).style.color = NAVY;
                (e.currentTarget as HTMLButtonElement).style.borderColor = NAVY;
              }}
            >
              {code}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onNotSeeingCourse}
          style={{
            marginTop: 10,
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
