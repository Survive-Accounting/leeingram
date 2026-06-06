import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Worker — use the bundled worker from pdfjs-dist
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

interface Props {
  url: string | null;
  fileName?: string;
  onClose: () => void;
}

export function CeqPdfViewer({ url, fileName, onClose }: Props) {
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [scale, setScale] = useState(1.4);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragging = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (url) {
      setPage(1);
      setScale(1.4);
      setOffset({ x: 0, y: 0 });
    }
  }, [url]);

  useEffect(() => {
    if (!url) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        setPage((p) => Math.min(numPages || p, p + 1));
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        setPage((p) => Math.max(1, p - 1));
      } else if (e.key === "+" || e.key === "=") {
        setScale((s) => Math.min(5, s + 0.2));
      } else if (e.key === "-" || e.key === "_") {
        setScale((s) => Math.max(0.4, s - 0.2));
      } else if (e.key === "0") {
        setScale(1.4);
        setOffset({ x: 0, y: 0 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [url, numPages]);

  const onWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      setScale((s) => Math.max(0.4, Math.min(5, s + delta)));
    }
  };

  const onMouseDown = (e: React.MouseEvent) => {
    dragging.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragging.current) return;
    setOffset({ x: e.clientX - dragging.current.x, y: e.clientY - dragging.current.y });
  };
  const onMouseUp = () => {
    dragging.current = null;
  };

  return (
    <Dialog open={!!url} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex h-[92vh] max-w-[96vw] flex-col gap-0 overflow-hidden p-0">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">
          <div className="min-w-0 flex-1 truncate text-sm font-medium">{fileName || "Tutoring notes"}</div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[80px] text-center font-mono text-xs">
              {page} / {numPages || "—"}
            </span>
            <Button size="sm" variant="ghost" onClick={() => setPage((p) => Math.min(numPages, p + 1))} disabled={page >= numPages}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <div className="mx-2 h-5 w-px bg-border" />
            <Button size="sm" variant="ghost" onClick={() => setScale((s) => Math.max(0.4, s - 0.2))}>
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="min-w-[48px] text-center font-mono text-xs">{Math.round(scale * 100)}%</span>
            <Button size="sm" variant="ghost" onClick={() => setScale((s) => Math.min(5, s + 0.2))}>
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setScale(1.4);
                setOffset({ x: 0, y: 0 });
              }}
              title="Reset zoom & pan (0)"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* PDF area */}
        <div
          ref={containerRef}
          className={cn(
            "relative flex-1 select-none overflow-hidden bg-muted/30",
            dragging.current ? "cursor-grabbing" : "cursor-grab",
          )}
          onWheel={onWheel}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          {url && (
            <div
              className="absolute left-1/2 top-1/2 origin-center"
              style={{ transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))` }}
            >
              <Document
                file={url}
                onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                loading={
                  <div className="flex items-center gap-2 p-8 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading PDF…
                  </div>
                }
                error={<div className="p-8 text-sm text-destructive">Failed to load PDF.</div>}
              >
                <Page
                  pageNumber={page}
                  scale={scale}
                  renderAnnotationLayer={false}
                  renderTextLayer={false}
                  className="shadow-lg"
                />
              </Document>
            </div>
          )}
          <div className="pointer-events-none absolute bottom-2 right-3 rounded bg-background/80 px-2 py-1 text-[10px] text-muted-foreground">
            ← → pages · + − zoom · 0 reset · drag to pan · ⌘/Ctrl + scroll to zoom
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
