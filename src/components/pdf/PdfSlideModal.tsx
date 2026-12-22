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
      <DialogContent className="max-w-5xl p-4 sm:p-5">
        <DialogHeader className="mb-2">
          <DialogTitle className="text-base">
            {title ? `Slide gốc — ${title}` : `Tài liệu gốc — Trang PDF ${page}`}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nguồn: SLIDE - CNXHKH - FULL.pdf (GV: Lương Xuân Thành · VKU) · Tham chiếu trang {page}/67
          </DialogDescription>
        </DialogHeader>
        <PdfCanvasViewer initialPage={page} compact />
      </DialogContent>
    </Dialog>
  );
}
