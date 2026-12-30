import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/Dialog';
import { PdfCanvasViewer } from '@/components/pdf/PdfCanvasViewer';

interface PdfSlideModalProps {
  open: boolean;
  page: number;
  title?: string;
  onClose: () => void;
}

export function PdfSlideModal({ open, page, title, onClose }: PdfSlideModalProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="w-[97vw] max-w-[1440px] max-h-[96vh] overflow-y-auto p-3.5 sm:p-5">
        <DialogHeader className="mb-2 pr-8">
          <DialogTitle className="text-base sm:text-lg">
            {title ? `Slide gốc — ${title}` : `Tài liệu gốc — Trang PDF ${page}`}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nguồn: SLIDE - CNXHKH - FULL (bản gửi sinh viên 21-08-2025 · GV: Lương Xuân Thành · VKU) · Tham chiếu trang {page}/68
          </DialogDescription>
        </DialogHeader>
        <PdfCanvasViewer initialPage={page} compact />
      </DialogContent>
    </Dialog>
  );
}
