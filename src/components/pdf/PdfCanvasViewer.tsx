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
  Maximize2,
  Minimize2,
  LayoutGrid,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAPTERS } from '@/services/dataService';
import { cn } from '@/utils/cn';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const PDF_DOCUMENT_URL = '/documents/cnxhkh.pdf?v=20250821';

type SlideViewMode = 'full' | 1 | 2 | 3 | 4;

// Tọa độ chuẩn hóa của 4 khung slide trên mỗi trang PDF A4 (540x720pt)
const SLIDE_CROP_RECTS: Record<1 | 2 | 3 | 4, { x: number; y: number; w: number; h: number; label: string }> = {
  1: { x: 0.055, y: 0.184, w: 0.438, h: 0.198, label: 'Slide 1 (Trên-Trái)' },
  2: { x: 0.506, y: 0.184, w: 0.438, h: 0.198, label: 'Slide 2 (Trên-Phải)' },
  3: { x: 0.055, y: 0.618, w: 0.438, h: 0.198, label: 'Slide 3 (Dưới-Trái)' },
  4: { x: 0.506, y: 0.618, w: 0.438, h: 0.198, label: 'Slide 4 (Dưới-Phải)' },
};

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
  const defaultScale = compact ? 1.85 : 1.95;
  const [pageNumber, setPageNumber] = useState(Math.max(1, Math.min(68, initialPage)));
  const [numPages, setNumPages] = useState(68);
  const [scale, setScale] = useState(defaultScale);
  const [viewMode, setViewMode] = useState<SlideViewMode>('full');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [renderingPage, setRenderingPage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageInput, setPageInput] = useState(String(initialPage));

  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const safePage = Math.max(1, Math.min(numPages, initialPage));
    setPageNumber(safePage);
    setPageInput(String(safePage));
  }, [initialPage, numPages]);

  // Escape thoát chế độ toàn màn hình PDF
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isFullscreen]);

  useEffect(() => {
    let cancelled = false;
    setLoadingDoc(true);
    setError(null);

    const loadingTask = pdfjsLib.getDocument(PDF_DOCUMENT_URL);
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setLoadingDoc(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(
          'Không thể tải tệp PDF tài liệu gốc. Bạn có thể mở trực tiếp tệp PDF ở nút "Mở PDF" bên trên.'
        );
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
        // ignore cancellation
      }
    }

    doc
      .getPage(pageNumber)
      .then(async (page) => {
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (viewMode === 'full') {
          const viewport = page.getViewport({ scale });
          const context = canvas.getContext('2d');
          if (!context) return;

          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;

          const task = page.render({
            canvasContext: context,
            viewport,
            transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
          });
          renderTaskRef.current = task;
          await task.promise;
        } else {
          // Render riêng 1 trong 4 slide ở độ nét cực cao (phóng to hết cỡ, không còn lề trắng thừa)
          const rect = SLIDE_CROP_RECTS[viewMode];
          const containerW = scrollContainerRef.current?.clientWidth
            ? Math.max(320, scrollContainerRef.current.clientWidth - 48)
            : 960;
          const baseVp = page.getViewport({ scale: 1 });
          const slideBaseW = baseVp.width * rect.w;
          const fitScale = Math.min(5.2, (containerW / slideBaseW) * (scale / defaultScale));
          const fullVp = page.getViewport({ scale: fitScale });

          const cropX = Math.floor(fullVp.width * rect.x);
          const cropY = Math.floor(fullVp.height * rect.y);
          const cropW = Math.floor(fullVp.width * rect.w);
          const cropH = Math.floor(fullVp.height * rect.h);

          // Render offscreen rồi cắt đúng khung slide nét căng
          const offscreen = document.createElement('canvas');
          offscreen.width = Math.floor(fullVp.width * dpr);
          offscreen.height = Math.floor(fullVp.height * dpr);
          const offCtx = offscreen.getContext('2d');
          if (!offCtx) return;

          const task = page.render({
            canvasContext: offCtx,
            viewport: fullVp,
            transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
          });
          renderTaskRef.current = task;
          await task.promise;
          if (cancelled) return;

          canvas.width = Math.floor(cropW * dpr);
          canvas.height = Math.floor(cropH * dpr);
          canvas.style.width = `${cropW}px`;
          canvas.style.height = `${cropH}px`;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(
            offscreen,
            Math.floor(cropX * dpr),
            Math.floor(cropY * dpr),
            Math.floor(cropW * dpr),
            Math.floor(cropH * dpr),
            0,
            0,
            canvas.width,
            canvas.height
          );
        }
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
  }, [pageNumber, scale, viewMode, loadingDoc, isFullscreen, defaultScale, onPageChange]);

  const goToPage = (p: number) => {
    const clamped = Math.max(1, Math.min(numPages, p));
    setPageNumber(clamped);
    setPageInput(String(clamped));
  };

  const handlePrev = () => {
    if (viewMode !== 'full') {
      if (viewMode > 1) {
        setViewMode((viewMode - 1) as 1 | 2 | 3 | 4);
        return;
      }
      if (pageNumber > 1) {
        goToPage(pageNumber - 1);
        setViewMode(4);
      }
      return;
    }
    goToPage(pageNumber - 1);
  };

  const handleNext = () => {
    if (viewMode !== 'full') {
      if (viewMode < 4) {
        setViewMode((viewMode + 1) as 1 | 2 | 3 | 4);
        return;
      }
      if (pageNumber < numPages) {
        goToPage(pageNumber + 1);
        setViewMode(1);
      }
      return;
    }
    goToPage(pageNumber + 1);
  };

  const handleFitWidth = () => {
    const containerW = scrollContainerRef.current?.clientWidth
      ? Math.max(320, scrollContainerRef.current.clientWidth - 48)
      : 1000;
    if (viewMode === 'full') {
      // Base page width is 540pt
      const nextScale = Math.max(1.0, Math.min(3.5, Number((containerW / 540).toFixed(2))));
      setScale(nextScale);
    } else {
      setScale(defaultScale);
    }
  };

  const currentChapter = CHAPTERS.find(
    (c) => pageNumber >= c.pdfStartPage && pageNumber <= c.pdfEndPage
  );

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5',
        isFullscreen && 'fixed inset-0 z-[70] bg-background p-3 sm:p-4'
      )}
    >
      {/* Main Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrev}
            disabled={pageNumber <= 1 && (viewMode === 'full' || viewMode === 1)}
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
            onClick={handleNext}
            disabled={pageNumber >= numPages && (viewMode === 'full' || viewMode === 4)}
          >
            Sau
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Single-Slide Zoom Selector */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-muted/80 p-1">
          <button
            onClick={() => setViewMode('full')}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
              viewMode === 'full'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Toàn trang
          </button>
          {([1, 2, 3, 4] as const).map((slot) => (
            <button
              key={slot}
              onClick={() => setViewMode(slot)}
              title={`Phóng to tối đa ${SLIDE_CROP_RECTS[slot].label}`}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                viewMode === slot
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Slide {slot}
            </button>
          ))}
        </div>

        {/* Zoom & Fullscreen Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {currentChapter && (
            <span className="hidden rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary dark:text-indigo-300 xl:inline-block">
              {currentChapter.number}: {currentChapter.shortTitle}
            </span>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale((s) => Math.max(0.8, Number((s - 0.25).toFixed(2))))}
            title="Thu nhỏ"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center text-xs font-semibold text-foreground tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale((s) => Math.min(3.5, Number((s + 0.25).toFixed(2))))}
            title="Phóng to (tối đa 350%)"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleFitWidth}
            title="Phóng vừa chiều rộng khung xem"
            className="hidden sm:inline-flex"
          >
            Vừa khung
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setScale(defaultScale)}
            title="Mức phóng mặc định"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant={isFullscreen ? 'default' : 'outline'}
            size="sm"
            onClick={() => setIsFullscreen((f) => !f)}
            title={isFullscreen ? 'Thoát toàn màn hình (Esc)' : 'Phóng to toàn màn hình'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Thu gọn</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Toàn màn hình</span>
              </>
            )}
          </Button>
          <a
            href={`${PDF_DOCUMENT_URL}#page=${pageNumber}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Mở tab mới</span>
          </a>
        </div>
      </div>

      {/* Canvas Scroll Viewport (safe centering without clipping left when zoomed) */}
      <div
        ref={scrollContainerRef}
        className={cn(
          'relative overflow-auto rounded-2xl border border-border bg-slate-100 p-4 dark:bg-slate-900/75',
          isFullscreen
            ? 'flex-1'
            : compact
              ? 'h-[76vh] min-h-[460px]'
              : 'min-h-[76vh]'
        )}
      >
        {loadingDoc ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 py-12">
            <Skeleton className="h-[560px] w-full" />
            <p className="text-sm text-muted-foreground">Đang tải tài liệu PDF gốc (68 trang)...</p>
          </div>
        ) : error ? (
          <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-3 py-12 text-center">
            <AlertCircle className="h-10 w-10 text-destructive" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <a
              href={`${PDF_DOCUMENT_URL}#page=${pageNumber}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-primary underline"
            >
              Mở tệp SLIDE - CNXHKH - FULL (21-08-2025) trong tab mới
            </a>
          </div>
        ) : (
          <div className="flex w-max min-w-full justify-center">
            <div className="relative inline-block">
              {renderingPage && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-slate-900/10 backdrop-blur-[1px]">
                  <span className="rounded-lg bg-card px-3 py-1.5 text-xs font-medium shadow-md">
                    Đang hiển thị trang {pageNumber}
                    {viewMode !== 'full' ? ` · Slide ${viewMode}` : ''}...
                  </span>
                </div>
              )}
              <canvas
                ref={canvasRef}
                className="block rounded-xl bg-white shadow-lg"
              />
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        Mẹo đọc rõ từng chữ nhỏ: Bấm chọn <strong>Slide 1 / 2 / 3 / 4</strong> trên thanh công cụ để phóng to riêng từng slide lấp đầy khung hình, hoặc bấm <strong>Toàn màn hình</strong>.
      </p>
    </div>
  );
}
