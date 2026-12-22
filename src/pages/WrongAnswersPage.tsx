import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileText,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { CHAPTERS, QUESTION_BY_ID } from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import { buildOptionOrders } from '@/utils/quizHelpers';
import { cn } from '@/utils/cn';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PdfSlideModal } from '@/components/pdf/PdfSlideModal';

export function WrongAnswersPage() {
  const navigate = useNavigate();
  const { wrongAnswers, setActiveQuiz } = useStudyStore();

  const [chapterFilter, setChapterFilter] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<'active' | 'mastered' | 'all'>('active');
  const [pdfModal, setPdfModal] = useState<{ open: boolean; page: number; title?: string }>({
    open: false,
    page: 1,
  });

  const allRecords = useMemo(() => {
    return Object.values(wrongAnswers)
      .filter((r) => Boolean(QUESTION_BY_ID[r.questionId]))
      .sort((a, b) => {
        if (a.mastered !== b.mastered) return a.mastered ? 1 : -1;
        if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
        return new Date(b.lastAttemptAt).getTime() - new Date(a.lastAttemptAt).getTime();
      });
  }, [wrongAnswers]);

  const activeRecords = allRecords.filter((r) => !r.mastered);
  const masteredRecords = allRecords.filter((r) => r.mastered);

  const visibleRecords = useMemo(() => {
    return allRecords.filter((r) => {
      if (chapterFilter !== 0 && r.chapterId !== chapterFilter) return false;
      if (statusFilter === 'active' && r.mastered) return false;
      if (statusFilter === 'mastered' && !r.mastered) return false;
      return true;
    });
  }, [allRecords, chapterFilter, statusFilter]);

  const handleReviewAllWrong = () => {
    const targets = (statusFilter === 'active' ? visibleRecords : activeRecords)
      .map((r) => QUESTION_BY_ID[r.questionId])
      .filter(Boolean);
    if (targets.length === 0) return;

    setActiveQuiz({
      id: `wrong-review-${Date.now()}`,
      mode: 'wrong_review',
      questionIds: targets.map((q) => q.id),
      optionOrders: buildOptionOrders(targets, true),
      answers: {},
      checkedIds: [],
      skippedIds: [],
      flaggedIds: [],
      currentIndex: 0,
      timeLimitSeconds: null,
      startedAt: Date.now(),
      endAt: null,
      configSummary: `Ôn lại ${targets.length} câu trả lời sai`,
    });
    navigate('/practice?autostart=1');
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hệ thống ôn lại câu sai</h1>
          <p className="text-sm text-muted-foreground">
            Ưu tiên hiển thị câu sai nhiều lần. Trả lời đúng <strong>3 lần liên tiếp</strong> trong các lượt ôn khác nhau để chuyển sang trạng thái &ldquo;Đã nắm vững&rdquo;.
          </p>
        </div>
        {activeRecords.length > 0 && (
          <Button onClick={handleReviewAllWrong}>
            <Play className="h-4 w-4" />
            Ôn toàn bộ câu sai ({activeRecords.length})
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Câu sai cần ôn</p>
            <p className="mt-1 text-2xl font-bold text-rose-500">{activeRecords.length}</p>
          </div>
          <AlertTriangle className="h-8 w-8 text-rose-500/30" />
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Đã nắm vững (đúng 3 lần liên tiếp)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-500">{masteredRecords.length}</p>
          </div>
          <ShieldCheck className="h-8 w-8 text-emerald-500/30" />
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Tổng câu từng sai</p>
            <p className="mt-1 text-2xl font-bold">{allRecords.length}</p>
          </div>
          <CheckCircle2 className="h-8 w-8 text-primary/30" />
        </Card>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setChapterFilter(0)}
            className={cn(
              'rounded-xl px-3 py-1.5 text-xs font-semibold',
              chapterFilter === 0 ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
            )}
          >
            Tất cả chương
          </button>
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setChapterFilter(ch.id)}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-semibold',
                chapterFilter === ch.id ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
              )}
            >
              {ch.number}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-muted p-1">
          {(
            [
              ['active', `Cần ôn (${activeRecords.length})`],
              ['mastered', `Đã nắm vững (${masteredRecords.length})`],
              ['all', 'Tất cả'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold',
                statusFilter === val ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* Wrong Questions List */}
      {visibleRecords.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 py-14 text-center">
          <ShieldCheck className="h-12 w-12 text-success" />
          <h3 className="text-base font-bold">
            {allRecords.length === 0
              ? 'Bạn chưa có câu trả lời sai nào'
              : 'Không có câu hỏi nào trong bộ lọc hiện tại'}
          </h3>
          <p className="max-w-md text-xs text-muted-foreground">
            {allRecords.length === 0
              ? 'Mỗi khi bạn làm sai câu nào ở mục Luyện trắc nghiệm hoặc Thi thử, hệ thống sẽ tự động ghi nhận tại đây để ôn tập có trọng điểm.'
              : 'Thử chuyển sang tab khác hoặc tiếp tục luyện đề mới.'}
          </p>
          <Button variant="subtle" onClick={() => navigate('/practice')}>
            Đi tới Luyện trắc nghiệm
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleRecords.map((rec) => {
            const q = QUESTION_BY_ID[rec.questionId];
            if (!q) return null;
            const chosenOpt = q.options.find((o) => o.id === rec.lastSelectedId);
            const rightOpt = q.options.find((o) => o.id === q.correctAnswerId);

            return (
              <Card key={rec.questionId} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">Chương {rec.chapterId}</Badge>
                    <Badge variant="destructive">Sai {rec.wrongCount} lần</Badge>
                    <Badge variant="outline">Tổng làm: {rec.totalAttempts}</Badge>
                    {rec.mastered ? (
                      <Badge variant="success">
                        <ShieldCheck className="h-3 w-3" />
                        Đã nắm vững
                      </Badge>
                    ) : (
                      <Badge variant="warning">
                        Tiến độ ghi nhớ: {rec.consecutiveCorrect}/3 lần đúng liên tiếp
                      </Badge>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Gần nhất: {new Date(rec.lastAttemptAt).toLocaleString('vi-VN')}
                  </span>
                </div>

                <h3 className="text-sm font-bold leading-relaxed sm:text-base">{q.question}</h3>

                <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-3">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <div>
                      <span className="font-semibold">Đáp án chọn gần nhất: </span>
                      {chosenOpt?.text}
                    </div>
                  </div>
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <div>
                      <span className="font-semibold">Đáp án chính xác: </span>
                      {rightOpt?.text}
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Giải thích: </strong>
                  {q.explanation}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate(`/theory/${q.chapterId}?section=${encodeURIComponent(q.sectionId)}`)
                    }
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Xem lý thuyết
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setPdfModal({ open: true, page: q.sourcePage, title: q.id.toUpperCase() })
                    }
                  >
                    <FileText className="h-3.5 w-3.5" />
                    PDF tr.{q.sourcePage}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <PdfSlideModal
        open={pdfModal.open}
        page={pdfModal.page}
        title={pdfModal.title}
        onClose={() => setPdfModal((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
