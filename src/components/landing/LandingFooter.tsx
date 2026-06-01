import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AboutLeeModal } from "@/components/AboutLeeModal";
import { useIsStaff } from "@/hooks/useIsStaff";

const FOOTER_BG = "#0f172a";

interface LandingFooterProps {
  onScrollToContact?: () => void;
  onScrollToReviews?: () => void;
  onBookTutoring?: () => void;
  /** @deprecated kept for backwards compatibility */
  onScrollToCourses?: () => void;
  /** @deprecated kept for backwards compatibility */
  onScrollToTestimonials?: () => void;
  /** @deprecated kept for backwards compatibility */
  onPricingClick?: () => void;
}

export default function LandingFooter({
  onScrollToContact,
  onScrollToReviews,
  onBookTutoring,
}: LandingFooterProps) {
  const navigate = useNavigate();
  const [aboutOpen, setAboutOpen] = useState(false);
  const isStaff = useIsStaff();

  const linkClass =
    "text-[13px] no-underline hover:underline transition-colors";
  const linkStyle: React.CSSProperties = {
    color: "rgba(255,255,255,0.7)",
    fontFamily: "Inter, sans-serif",
  };

  return (
    <>
      <footer style={{ background: FOOTER_BG }}>
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label="Survive Accounting — home"
              className="inline-flex items-center hover:opacity-90 transition-opacity"
            >
              <img
                src="https://lwfiles.mycourse.app/672bc379cd024d536f651ecc-public/1554d231f0e2bf121ac35937c4d438ca.png"
                alt="Survive Accounting"
                className="h-5 sm:h-[22px] w-auto object-contain select-none"
                draggable={false}
              />
            </button>

            <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <button onClick={onBookTutoring} className={linkClass} style={linkStyle}>
                Book Tutoring
              </button>
              <button onClick={onScrollToReviews} className={linkClass} style={linkStyle}>
                Read Reviews
              </button>
              <button onClick={() => setAboutOpen(true)} className={linkClass} style={linkStyle}>
                About Lee
              </button>
              <button onClick={onScrollToContact} className={linkClass} style={linkStyle}>
                Contact
              </button>
            </nav>
          </div>
        </div>

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-[11px]" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "Inter, sans-serif" }}>
              © 2026 Earned Wisdom, LLC · Created by Lee Ingram
            </p>
            <div className="flex items-center gap-4">
              <a href="/privacy" className="text-[11px] hover:underline" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "Inter, sans-serif" }}>
                Privacy
              </a>
              <a href="/terms" className="text-[11px] hover:underline" style={{ color: "rgba(255,255,255,0.4)", fontFamily: "Inter, sans-serif" }}>
                Terms
              </a>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("admin-tools:toggle"))}
                  className="text-[11px] underline transition-opacity hover:opacity-100"
                  style={{ color: "rgba(255,255,255,0.4)", fontFamily: "Inter, sans-serif" }}
                  title="Show / hide Admin Toolbox (Ctrl+A)"
                >
                  Admin Tools
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      <AboutLeeModal open={aboutOpen} onOpenChange={setAboutOpen} />
    </>
  );
}
