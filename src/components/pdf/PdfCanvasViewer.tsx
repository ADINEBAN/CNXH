import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAPTERS } from '@/services/dataService';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  initialPage?: number;
  compact?: boolean;
  onPageChange?: (page: number) => void;
}

export function PdfCanvasViewer({
  initialPage = 1,
  compact = false,
  onPageChange,
}: PdfCanvasViewerProps) {
  const [pageNumber, setPageNumber] = useState(Math.max(1, Math.min(67, initialPage)));
  const [numPages, setNumPages] = useState(67);
  const [scale, setScale] = useState(compact ? 1.15 : 1.3);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [renderingPage, setRenderingPage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageInput, setPageInput] = useState(String(initialPage));

  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  useEffect(() => {
    const safePage = Math.max(1, Math.min(numPages, initialPage));
    setPageNumber(safePage);
    setPageInput(String(safePage));
  }, [initialPage, numPages]);

  useEffect(() => {
    let cancelled = false;
    setLoadingDoc(true);
    setError(null);

    const loadingTask = pdfjsLib.getDocument('/documents/cnxhkh.pdf');
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoadingDoc(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Không thể tải tệp PDF tài liệu gốc. Bạn có thể mở trực tiếp tệp PDF ở liên kết bên trên.');
        setLoadingDoc(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy();
    };
  }, []);

  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || loadingDoc) return;

    let cancelled = false;
    setRenderingPage(true);

    if (renderTaskRef.current) {
      try {
        renderTaskRef.current.cancel();
      } catch {
        // ignore cancellation error
      }
    }

    doc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const renderContext = {
          canvasContext: context,
          viewport,
          transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
        };

        const task = page.render(renderContext);
        renderTaskRef.current = task;
        return task.promise;
      })
      .then(() => {
        if (!cancelled) {
          setRenderingPage(false);
          onPageChange?.(pageNumber);
        }
      })
      .catch((err) => {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          setRenderingPage(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pageNumber, scale, loadingDoc, onPageChange]);

  const goToPage = (p: number) => {
    const clamped = Math.max(1, Math.min(numPages, p));
    setPageNumber(clamped);
    setPageInput(String(clamped));
  };

  const currentChapter = CHAPTERS.find(
    (c) => pageNumber >= c.pdfStartPage && pageNumber <= c.pdfEndPage
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => goToPage(pageNumber - 1)}
            disabled={pageNumber <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
            Trước
          </Button>
          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (!Number.isNaN(parsed)) goToPage(parsed);
            }}
          >
            <span className="text-xs text-muted-foreground">Trang</span>
            <input
              type="number"
              min={1}
              max={numPages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={() => {
                const parsed = parseInt(pageInput, 10);
                if (!Number.isNaN(parsed)) goToPage(parsed);
                else setPageInput(String(pageNumber));
              }}
              className="h-8 w-14 rounded-lg border border-input bg-background px-2 text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <span className="text-xs text-muted-foreground">/ {numPages}</span>
          </form>
          <Button
            variant="outline"
            size="sm"
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageNumber >= numPages}
          >
            Sau
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          {currentChapter && (
            <span className="hidden rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary dark:text-indigo-300 md:inline-block">
              {currentChapter.number}: {currentChapter.shortTitle}
            </span>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
            title="Thu nhỏ"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center text-xs font-medium text-muted-foreground">
            {Math.round(scale * 100)}%
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale((s) => Math.min(2.4, Number((s + 0.15).toFixed(2))))}
            title="Phóng to"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale(compact ? 1.15 : 1.3)}
            title="Mặc định"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <a
            href={`/documents/cnxhkh.pdf#page=${pageNumber}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Mở PDF</span>
          </a>
        </div>
      </div>

      {/* Canvas Container */}
      <div
        className={`relative flex justify-center overflow-auto rounded-2xl border border-border bg-slate-100 p-4 dark:bg-slate-900/70 ${
          compact ? 'max-h-[68vh]' : 'min-h-[620px]'
        }`}
      >
        {loadingDoc ? (
          <div className="flex w-full max-w-2xl flex-col items-center gap-4 py-12">
            <Skeleton className="h-[520px] w-full" />
            <p className="text-sm text-muted-foreground">Đang tải tài liệu PDF gốc...</p>
          </div>
        ) : error ? (
          <div className="flex max-w-md flex-col items-center justify-center gap-3 py-12 text-center">
            <AlertCircle className="h-10 w-10 text-destructive" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <a
              href={`/documents/cnxhkh.pdf#page=${pageNumber}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-primary underline"
            >
              Mở tệp SLIDE - CNXHKH - FULL.pdf trong tab mới
            </a>
          </div>
        ) : (
          <div className="relative">
            {renderingPage && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-slate-900/10 backdrop-blur-[1px]">
                <span className="rounded-lg bg-card px-3 py-1.5 text-xs font-medium shadow-md">
                  Đang hiển thị trang {pageNumber}...
                </span>
              </div>
            )}
            <canvas
              ref={canvasRef}
              className="rounded-lg bg-white shadow-md"
            />
          </div>
        )}
      </div>
    </div>
  );
}
