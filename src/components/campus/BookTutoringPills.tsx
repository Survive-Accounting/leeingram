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
}

export default function BookTutoringPills({
  open,
  courseCodes,
  onNotSeeingCourse,
}: Props) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState(0);

  useEffect(() => {
    if (open && innerRef.current) {
      setMaxHeight(innerRef.current.scrollHeight);
    } else {
      setMaxHeight(0);
    }
  }, [open, courseCodes.length]);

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
        className="flex flex-wrap items-center justify-center gap-2 sm:gap-3"
        style={{ padding: "16px 16px 8px" }}
      >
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
        <button
          onClick={onNotSeeingCourse}
          style={{
            padding: "10px 18px",
            borderRadius: 999,
            border: "1.5px dashed rgba(255,255,255,0.6)",
            background: "transparent",
            color: "rgba(255,255,255,0.85)",
            fontFamily: "Inter, sans-serif",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Not seeing your course?
        </button>
      </div>
    </div>
  );
}
