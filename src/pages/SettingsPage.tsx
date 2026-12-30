import { useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Calendar,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  User,
} from 'lucide-react';
import { useStudyStore } from '@/stores/useStudyStore';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';

export function SettingsPage() {
  const { settings, updateSettings, exportData, importData, resetAllProgress } = useStudyStore();
  const [resetOpen, setResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cnxhkh-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã xuất dữ liệu học tập ra tệp JSON!');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importData(String(reader.result ?? ''));
      if (result.ok) {
        toast.success('Đã khôi phục dữ liệu học tập từ tệp JSON thành công!');
      } else {
        toast.error(result.error ?? 'Nhập dữ liệu thất bại.');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmReset = () => {
    resetAllProgress();
    setResetOpen(false);
    toast.success('Đã đặt lại toàn bộ tiến độ học tập về trạng thái ban đầu.');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Cài đặt & Quản lý dữ liệu</h1>
        <p className="text-sm text-muted-foreground">
          Tùy chỉnh giao diện, mục tiêu ôn thi, ngày thi và sao lưu/khôi phục tiến độ ngoại tuyến.
        </p>
      </div>

      {/* Profile & Exam Date */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <User className="h-4 w-4 text-primary" />
          Thông tin học tập & Lịch thi
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Tên hiển thị lời chào
            </label>
            <input
              type="text"
              value={settings.studentName}
              onChange={(e) => updateSettings({ studentName: e.target.value })}
              placeholder="Azin"
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              Ngày thi dự kiến (đếm ngược trên Tổng quan)
            </label>
            <input
              type="date"
              value={settings.examDate ?? ''}
              onChange={(e) =>
                updateSettings({ examDate: e.target.value ? e.target.value : null })
              }
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Mục tiêu số câu trắc nghiệm mỗi ngày
            </label>
            <input
              type="number"
              min={5}
              max={200}
              value={settings.dailyQuestionGoal}
              onChange={(e) =>
                updateSettings({
                  dailyQuestionGoal: Math.max(5, Math.min(200, Number(e.target.value) || 20)),
                })
              }
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">
              Cỡ chữ khi đọc lý thuyết ({settings.fontSize}px)
            </label>
            <input
              type="range"
              min={14}
              max={20}
              value={settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
              className="mt-2 w-full accent-primary"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-background/70 p-3.5">
          <div>
            <div className="text-sm font-semibold">Tự động chuyển câu tiếp theo (Auto-next)</div>
            <div className="text-xs text-muted-foreground">
              Tự động sang câu kế tiếp sau khi chọn đáp án trong Luyện trắc nghiệm & Thi thử (bật/tắt nhanh bằng phím N).
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(settings.autoNext)}
            onChange={(e) => updateSettings({ autoNext: e.target.checked })}
            className="h-4 w-4 shrink-0 rounded accent-primary"
          />
        </label>
      </Card>

      {/* Appearance */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold">Giao diện hiển thị</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={() => updateSettings({ theme: 'light' })}
            className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
              settings.theme === 'light'
                ? 'border-primary bg-primary/[0.06]'
                : 'border-border bg-background'
            }`}
          >
            <Sun className="h-5 w-5 text-amber-500" />
            <div>
              <div className="text-sm font-bold">Chế độ Sáng (Light Mode)</div>
              <div className="text-xs text-muted-foreground">Nền sáng dịu #F8FAFC, dễ đọc ban ngày</div>
            </div>
          </button>

          <button
            onClick={() => updateSettings({ theme: 'dark' })}
            className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
              settings.theme === 'dark'
                ? 'border-primary bg-primary/[0.08]'
                : 'border-border bg-background'
            }`}
          >
            <Moon className="h-5 w-5 text-indigo-400" />
            <div>
              <div className="text-sm font-bold">Chế độ Tối (Dark Mode)</div>
              <div className="text-xs text-muted-foreground">Nền tối sâu #0B1120, bảo vệ mắt ban đêm</div>
            </div>
          </button>
        </div>
      </Card>

      {/* Data Backup / Restore */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold">Sao lưu & Khôi phục dữ liệu (JSON)</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Toàn bộ tiến độ bài học, lịch sử thi thử, danh sách câu sai, ghi chú và lịch ôn Flashcard được lưu cục bộ trên trình duyệt (LocalStorage). Bạn có thể xuất ra tệp JSON để chuyển sang thiết bị khác.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Xuất dữ liệu học tập (.json)
          </Button>
          <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Nhập dữ liệu từ tệp (.json)
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="border-rose-500/30 bg-rose-500/[0.03] p-6 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-4 w-4" />
          Đặt lại toàn bộ tiến độ
        </h2>
        <p className="text-xs text-muted-foreground">
          Thao tác này sẽ xóa toàn bộ bài học đã đánh dấu, lịch sử luyện tập, điểm thi thử, flashcard và ghi chú cá nhân. Nên xuất tệp JSON sao lưu trước khi đặt lại.
        </p>
        <Button variant="destructive" onClick={() => setResetOpen(true)}>
          <RotateCcw className="h-4 w-4" />
          Đặt lại tiến độ học tập
        </Button>
      </Card>

      {/* Reset Confirmation Modal */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xác nhận đặt lại toàn bộ tiến độ?</DialogTitle>
            <DialogDescription>
              Hành động này không thể hoàn tác. Mọi thống kê, câu trả lời sai, ghi chú và lịch ôn tập sẽ trở về 0.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Hủy bỏ
            </Button>
            <Button variant="destructive" onClick={handleConfirmReset}>
              Đồng ý đặt lại
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
