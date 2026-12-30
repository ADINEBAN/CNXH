import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileText } from 'lucide-react';
import { CHAPTERS } from '@/services/dataService';
import { PdfCanvasViewer } from '@/components/pdf/PdfCanvasViewer';
import { cn } from '@/utils/cn';
import { Card } from '@/components/ui/Card';

export function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const initialPage = Math.max(1, Math.min(68, Number(searchParams.get('page')) || 1));
  const [targetPage, setTargetPage] = useState(initialPage);
  const [currentPage, setCurrentPage] = useState(initialPage);

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tài liệu slide gốc (PDF)</h1>
          <p className="text-sm text-muted-foreground">
            SLIDE - CNXHKH - FULL (bản gửi sinh viên 21-08-2025) · 68 trang có bôi màu đỏ & xanh trọng tâm thi (GV: Lương Xuân Thành · VKU).
          </p>
        </div>
        <a
          href="/documents/cnxhkh.pdf?v=20250821"
          download="SLIDE-CNXHKH-FULL-21-08-2025.pdf"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white shadow-sm hover:bg-primary/90"
        >
          <Download className="h-4 w-4" />
          Tải xuống PDF gốc
        </a>
      </div>

      {/* Chapter Quick Jump Bar */}
      <Card className="p-3.5">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground mr-1">
            <FileText className="h-3.5 w-3.5" />
            Nhảy nhanh:
          </span>
          {CHAPTERS.map((ch) => {
            const active =
              currentPage >= ch.pdfStartPage && currentPage <= ch.pdfEndPage;
            return (
              <button
                key={ch.id}
                onClick={() => setTargetPage(ch.pdfStartPage)}
                className={cn(
                  'shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all',
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                )}
              >
                {ch.number} (tr.{ch.pdfStartPage})
              </button>
            );
          })}
        </div>
      </Card>

      <PdfCanvasViewer initialPage={targetPage} onPageChange={setCurrentPage} />
    </div>
  );
}
