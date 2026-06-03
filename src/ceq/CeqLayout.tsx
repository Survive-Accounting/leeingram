import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

export function CeqLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link to="/ceq" className="flex items-center gap-2">
            <span className="rounded bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">CEQ</span>
            <span className="text-sm font-semibold">Common Exam Questions</span>
          </Link>
          <nav className="flex items-center gap-4 text-xs text-muted-foreground">
            <Link to="/ceq" className={cn("hover:text-foreground", pathname === "/ceq" && "text-foreground")}>
              Dashboard
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-6">{children}</main>
    </div>
  );
}
