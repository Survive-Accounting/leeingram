import { forwardRef, useImperativeHandle, useRef, useState } from "react";

const NAVY = "#14213D";
const RED = "#CE1126";

export interface BookVirtualTutoringHandle {
  scrollIntoViewAndPrompt: () => void;
}

interface Props {
  courseCodes: string[];
  onNotSeeingCourse: () => void;
}

const BookVirtualTutoring = forwardRef<BookVirtualTutoringHandle, Props>(
  ({ courseCodes, onNotSeeingCourse }, ref) => {
    const sectionRef = useRef<HTMLElement>(null);
    const selectRef = useRef<HTMLSelectElement>(null);
    const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
    const [showDropdown, setShowDropdown] = useState(false);

    useImperativeHandle(ref, () => ({
      scrollIntoViewAndPrompt: () => {
        sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        setShowDropdown(true);
        setTimeout(() => selectRef.current?.focus(), 600);
      },
    }));

    const handlePill = (code: string) => {
      setSelectedCourse(code);
      setShowDropdown(false);
    };

    const handleDropdownChange = (value: string) => {
      if (value === "__not_seeing__") {
        setShowDropdown(false);
        onNotSeeingCourse();
        return;
      }
      if (value) setSelectedCourse(value);
    };

    return (
      <section
        ref={sectionRef}
        id="book-virtual-tutoring"
        style={{
          background: "#F8FAFC",
          padding: "64px 16px",
          borderTop: "1px solid #E5E7EB",
        }}
      >
        <div className="mx-auto" style={{ maxWidth: 880 }}>
          <h2
            style={{
              fontFamily: "'DM Serif Display', serif",
              color: NAVY,
              fontSize: 36,
              lineHeight: 1.1,
              textAlign: "center",
              margin: 0,
            }}
          >
            Book Virtual Accounting Tutoring
          </h2>
          <p
            style={{
              fontFamily: "Inter, sans-serif",
              color: "#475569",
              fontSize: 16,
              textAlign: "center",
              marginTop: 12,
              marginBottom: 32,
            }}
          >
            Choose the course you need help with and book a Zoom tutoring session with Lee.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {courseCodes.map((code) => {
              const active = selectedCourse === code;
              return (
                <button
                  key={code}
                  onClick={() => handlePill(code)}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 999,
                    border: `1.5px solid ${active ? RED : NAVY}`,
                    background: active ? RED : "#FFFFFF",
                    color: active ? "#FFFFFF" : NAVY,
                    fontFamily: "Inter, sans-serif",
                    fontSize: 14,
                    fontWeight: 700,
                    letterSpacing: "0.02em",
                    cursor: "pointer",
                    transition: "all 150ms",
                  }}
                >
                  {code}
                </button>
              );
            })}
            <button
              onClick={onNotSeeingCourse}
              style={{
                padding: "10px 18px",
                borderRadius: 999,
                border: "1.5px dashed #6B7280",
                background: "transparent",
                color: "#475569",
                fontFamily: "Inter, sans-serif",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Not seeing your course?
            </button>
          </div>

          {showDropdown && (
            <div
              className="mx-auto mt-8"
              style={{
                maxWidth: 480,
                background: "#FFFFFF",
                border: "1px solid #E5E7EB",
                borderRadius: 12,
                padding: 20,
              }}
            >
              <label
                style={{
                  display: "block",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 13,
                  fontWeight: 700,
                  color: NAVY,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: 8,
                }}
              >
                Which course do you need help with?
              </label>
              <select
                ref={selectRef}
                defaultValue=""
                onChange={(e) => handleDropdownChange(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1.5px solid #CBD5E1",
                  fontFamily: "Inter, sans-serif",
                  fontSize: 15,
                  color: NAVY,
                  background: "#FFFFFF",
                }}
              >
                <option value="" disabled>
                  Select a course…
                </option>
                {courseCodes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__not_seeing__">Not seeing my course</option>
              </select>
            </div>
          )}

          {selectedCourse && (
            <div
              className="mx-auto mt-8"
              style={{
                maxWidth: 720,
                background: "#FFFFFF",
                border: "1.5px dashed #CBD5E1",
                borderRadius: 12,
                padding: "40px 24px",
                textAlign: "center",
                fontFamily: "Inter, sans-serif",
                color: "#475569",
                fontSize: 15,
              }}
            >
              Square booking embed will appear here for{" "}
              <strong style={{ color: NAVY }}>{selectedCourse}</strong>.
            </div>
          )}
        </div>
      </section>
    );
  }
);

BookVirtualTutoring.displayName = "BookVirtualTutoring";
export default BookVirtualTutoring;
