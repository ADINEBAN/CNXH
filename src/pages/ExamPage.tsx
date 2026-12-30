import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FastForward,
  FileCheck2,
  FileText,
  Flag,
  Info,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  CHAPTER_BY_ID,
  QUESTION_BY_ID,
} from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import type { ExamAttemptRecord, Question } from '@/types';
import {
  buildOptionOrders,
  formatClock,
  formatDuration,
  generateBalancedQuestions,
  gradeQuestions,
  splitNegativeHighlights,
} from '@/utils/quizHelpers';
import { cn } from '@/utils/cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { PdfSlideModal } from '@/components/pdf/PdfSlideModal';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

const PRESETS = [
  { id: 'p40', label: '40 câu / 45 phút', count: 40, minutes: 45, desc: 'Cấu hình ôn luyện tiêu chuẩn' },
  { id: 'p50', label: '50 câu / 60 phút', count: 50, minutes: 60, desc: 'Cấu hình đề tổng hợp 7 chương' },
  { id: 'p60', label: '60 câu / 60 phút', count: 60, minutes: 60, desc: 'Cấu hình áp lực thời gian cao' },
];

export function ExamPage() {
  const navigate = useNavigate();
  const {
    settings,
    updateSettings,
    activeExam,
    setActiveExam,
    updateActiveExam,
    examHistory,
    recordExamAttempt,
  } = useStudyStore();

  const autoNext = Boolean(settings.autoNext);
  const autoNextTimerRef = useRef<number | null>(null);

  const clearAutoNextTimer = useCallback(() => {
    if (autoNextTimerRef.current !== null) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
  }, []);

  const toggleAutoNext = useCallback(() => {
    const nextVal = !autoNext;
    updateSettings({ autoNext: nextVal });
    if (!nextVal) clearAutoNextTimer();
    toast.info(
      nextVal
        ? 'Đã BẬT tự động chuyển câu tiếp theo (phím N).'
        : 'Đã TẮT tự động chuyển câu tiếp theo (phím N).'
    );
  }, [autoNext, updateSettings, clearAutoNextTimer]);

  const [selectedPreset, setSelectedPreset] = useState<'p40' | 'p50' | 'p60' | 'custom'>('p40');
  const [customCount, setCustomCount] = useState(30);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [selectedChapters, setSelectedChapters] = useState<number[]>(CHAPTERS.map((c) => c.id));
  const [latestResult, setLatestResult] = useState<ExamAttemptRecord | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [pdfModal, setPdfModal] = useState<{ open: boolean; page: number; title?: string }>({
    open: false,
    page: 1,
  });

  const warned5MinRef = useRef(false);
  const autoSubmittedRef = useRef(false);

  const examQuestions: Question[] = useMemo(() => {
    if (!activeExam) return [];
    return activeExam.questionIds
      .map((id) => QUESTION_BY_ID[id])
      .filter((q): q is Question => Boolean(q));
  }, [activeExam]);

  const examGoNext = useCallback(() => {
    clearAutoNextTimer();
    if (!activeExam) return;
    if (activeExam.currentIndex < examQuestions.length - 1) {
      updateActiveExam((prev) => ({
        ...prev,
        currentIndex: Math.min(prev.questionIds.length - 1, prev.currentIndex + 1),
      }));
    }
  }, [activeExam, examQuestions.length, updateActiveExam, clearAutoNextTimer]);

  const examGoPrev = useCallback(() => {
    clearAutoNextTimer();
    if (!activeExam) return;
    if (activeExam.currentIndex > 0) {
      updateActiveExam((prev) => ({
        ...prev,
        currentIndex: Math.max(0, prev.currentIndex - 1),
      }));
    }
  }, [activeExam, updateActiveExam, clearAutoNextTimer]);

  const handleExamSelectOption = useCallback(
    (questionId: string, optId: 'a' | 'b' | 'c' | 'd') => {
      if (!activeExam || activeExam.submitted) return;
      updateActiveExam((prev) => ({
        ...prev,
        answers: { ...prev.answers, [questionId]: optId },
      }));

      if (autoNext && activeExam.currentIndex < examQuestions.length - 1) {
        clearAutoNextTimer();
        autoNextTimerRef.current = window.setTimeout(() => {
          autoNextTimerRef.current = null;
          updateActiveExam((prev) => ({
            ...prev,
            currentIndex: Math.min(prev.questionIds.length - 1, prev.currentIndex + 1),
          }));
        }, 350);
      }
    },
    [activeExam, autoNext, examQuestions.length, updateActiveExam, clearAutoNextTimer]
  );

  // Clean up auto-next timer on unmount
  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current !== null) {
        window.clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  // Keyboard shortcuts during active exam:
  // - 1/2/3/4 or A/B/C/D: pick displayed option A/B/C/D
  // - ArrowRight: next question; ArrowLeft: previous question
  // - N: toggle Auto-Next
  useEffect(() => {
    if (!activeExam || activeExam.submitted || confirmSubmitOpen || pdfModal.open) return;
    const currentQ = examQuestions[activeExam.currentIndex];
    if (!currentQ) return;
    const order = activeExam.optionOrders[currentQ.id] ?? ['a', 'b', 'c', 'd'];

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        examGoNext();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        examGoPrev();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        toggleAutoNext();
        return;
      }

      const idxMap: Record<string, number> = {
        a: 0,
        '1': 0,
        b: 1,
        '2': 1,
        c: 2,
        '3': 2,
        d: 3,
        '4': 3,
      };
      if (key in idxMap) {
        e.preventDefault();
        const chosenOpt = order[idxMap[key]];
        if (chosenOpt) handleExamSelectOption(currentQ.id, chosenOpt);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeExam,
    examQuestions,
    confirmSubmitOpen,
    pdfModal.open,
    examGoNext,
    examGoPrev,
    toggleAutoNext,
    handleExamSelectOption,
  ]);

  const finalizeSubmit = useCallback(
    (isAuto = false) => {
      if (!activeExam || activeExam.submitted) return;
      const qs = activeExam.questionIds
        .map((id) => QUESTION_BY_ID[id])
        .filter((q): q is Question => Boolean(q));
      const graded = gradeQuestions(qs, activeExam.answers);
      const elapsedSec = Math.min(
        activeExam.durationMinutes * 60,
        Math.max(1, Math.round((Date.now() - activeExam.startedAt) / 1000))
      );

      const attempt: ExamAttemptRecord = {
        id: activeExam.id,
        title: activeExam.title,
        date: new Date().toISOString(),
        durationSeconds: elapsedSec,
        ...graded,
        questionIds: activeExam.questionIds,
        answers: activeExam.answers,
        optionOrders: activeExam.optionOrders,
      };

      recordExamAttempt(attempt, qs);
      setActiveExam(null);
      setLatestResult(attempt);
      setConfirmSubmitOpen(false);
      toast.success(
        isAuto
          ? `Hết giờ! Hệ thống đã tự động nộp bài. Điểm của bạn: ${attempt.score10}/10.`
          : `Đã nộp bài thi thử! Điểm của bạn: ${attempt.score10}/10.`
      );
    },
    [activeExam, recordExamAttempt, setActiveExam]
  );

  // Persistent countdown timer using endAt so page reload never resets remaining time
  useEffect(() => {
    if (!activeExam || activeExam.submitted) return;
    warned5MinRef.current = false;
    autoSubmittedRef.current = false;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((activeExam.endAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining > 0 && remaining <= 300 && !warned5MinRef.current) {
        warned5MinRef.current = true;
        toast.warning('Cảnh báo: Chỉ còn 5 phút làm bài thi thử!');
      }
      if (remaining === 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        finalizeSubmit(true);
      }
    };

    tick();
    const timerId = window.setInterval(tick, 1000);
    return () => window.clearInterval(timerId);
  }, [activeExam, finalizeSubmit]);

  const startNewExam = (questionList?: Question[], customTitle?: string, minsOverride?: number) => {
    const preset = PRESETS.find((p) => p.id === selectedPreset);
    const count = questionList
      ? questionList.length
      : selectedPreset === 'custom'
        ? Math.max(5, Math.min(200, customCount))
        : preset!.count;
    const minutes =
      minsOverride ??
      (selectedPreset === 'custom'
        ? Math.max(5, Math.min(180, customMinutes))
        : preset!.minutes);

    const qs =
      questionList ??
      generateBalancedQuestions(
        ALL_QUESTIONS,
        selectedChapters.length > 0 ? selectedChapters : CHAPTERS.map((c) => c.id),
        count
      );

    if (qs.length === 0) {
      toast.error('Không đủ câu hỏi trong các chương đã chọn.');
      return;
    }

    const now = Date.now();
    setLatestResult(null);
    setActiveExam({
      id: `exam-${now}`,
      title: customTitle ?? `Đề thi thử ${qs.length} câu (${minutes} phút)`,
      questionIds: qs.map((q) => q.id),
      optionOrders: buildOptionOrders(qs, true),
      answers: {},
      flaggedIds: [],
      currentIndex: 0,
      durationMinutes: minutes,
      startedAt: now,
      endAt: now + minutes * 60 * 1000,
      submitted: false,
    });
  };

  // --- ACTIVE EXAM INTERFACE (University CBT Style) ---
  if (activeExam && !activeExam.submitted) {
    const currentQ = examQuestions[activeExam.currentIndex];
    const order = currentQ ? activeExam.optionOrders[currentQ.id] ?? ['a', 'b', 'c', 'd'] : [];
    const answeredCount = Object.keys(activeExam.answers).length;
    const unansweredCount = examQuestions.length - answeredCount;
    const isLowTime = secondsLeft > 0 && secondsLeft <= 300;
    const isFlagged = currentQ ? activeExam.flaggedIds.includes(currentQ.id) : false;

    return (
      <div className="space-y-4 pb-10">
        {/* Top Exam Header Bar */}
        <Card className={cn('p-4', isLowTime && 'border-rose-500/50 bg-rose-500/[0.04]')}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold">{activeExam.title}</h1>
                <p className="text-xs text-muted-foreground">
                  Đã trả lời {answeredCount}/{examQuestions.length} · Còn trống {unansweredCount} câu
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                size="sm"
                variant={autoNext ? 'default' : 'outline'}
                onClick={toggleAutoNext}
                title="Bật/tắt tự động chuyển sang câu tiếp theo sau khi chọn đáp án (Phím N)"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Tự động next: {autoNext ? 'BẬT' : 'TẮT'}</span>
                <kbd
                  className={cn(
                    'hidden rounded px-1 py-0.5 text-[10px] font-bold sm:inline-block',
                    autoNext ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                  )}
                >
                  N
                </kbd>
              </Button>
              <div
                className={cn(
                  'flex items-center gap-2 rounded-xl border px-3.5 py-2 text-base font-bold tabular-nums',
                  isLowTime
                    ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 animate-pulse'
                    : 'border-border bg-background text-foreground'
                )}
              >
                <Clock className="h-4 w-4" />
                {formatClock(secondsLeft)}
              </div>
              <Button onClick={() => setConfirmSubmitOpen(true)}>
                <Send className="h-4 w-4" />
                Nộp bài
              </Button>
            </div>
          </div>
          {isLowTime && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
              Còn dưới 5 phút! Hãy rà soát các câu chưa trả lời trước khi hệ thống tự động nộp bài.
            </div>
          )}
        </Card>

        {/* Main Exam Grid */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          {currentQ && (
            <Card className="p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="default">Câu {activeExam.currentIndex + 1}</Badge>
                  <Badge variant="outline">Chương {currentQ.chapterId}</Badge>
                </div>
                <Button
                  size="sm"
                  variant={isFlagged ? 'subtle' : 'outline'}
                  onClick={() =>
                    updateActiveExam((prev) => ({
                      ...prev,
                      flaggedIds: prev.flaggedIds.includes(currentQ.id)
                        ? prev.flaggedIds.filter((id) => id !== currentQ.id)
                        : [...prev.flaggedIds, currentQ.id],
                    }))
                  }
                >
                  <Flag className={cn('h-3.5 w-3.5', isFlagged && 'fill-warning text-warning')} />
                  {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}
                </Button>
              </div>

              <h2 className="text-lg font-bold leading-relaxed sm:text-xl">
                {splitNegativeHighlights(currentQ.question).map((seg, i) =>
                  seg.highlight ? (
                    <span
                      key={i}
                      className="mx-0.5 rounded-md bg-rose-500/15 px-1.5 py-0.5 font-extrabold text-rose-600 underline dark:text-rose-400"
                    >
                      {seg.text}
                    </span>
                  ) : (
                    <span key={i}>{seg.text}</span>
                  )
                )}
              </h2>

              <div className="grid gap-3">
                {order.map((optId, idx) => {
                  const opt = currentQ.options.find((o) => o.id === optId);
                  if (!opt) return null;
                  const chosen = activeExam.answers[currentQ.id] === optId;
                  return (
                    <button
                      key={optId}
                      onClick={() => handleExamSelectOption(currentQ.id, optId)}
                      className={cn(
                        'flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all',
                        chosen
                          ? 'border-blue-500 bg-blue-500/10 text-foreground'
                          : 'border-border bg-background hover:border-primary/45'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                          chosen ? 'bg-blue-500 text-white' : 'bg-muted text-foreground'
                        )}
                      >
                        {LETTERS[idx]}
                      </span>
                      <span className="flex-1 pt-0.5 text-sm leading-relaxed sm:text-[15px]">
                        {opt.text}
                      </span>
                      <kbd
                        className={cn(
                          'mt-1 hidden h-6 min-w-6 shrink-0 items-center justify-center rounded-md border px-1.5 text-[11px] font-semibold sm:inline-flex',
                          chosen
                            ? 'border-blue-500/40 bg-blue-500/15 text-blue-600 dark:text-blue-300'
                            : 'border-border bg-muted/70 text-muted-foreground'
                        )}
                      >
                        {idx + 1}
                      </kbd>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-4">
                <Button
                  variant="outline"
                  disabled={activeExam.currentIndex === 0}
                  onClick={examGoPrev}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Câu trước
                  <kbd className="ml-1 hidden rounded border border-border bg-muted px-1 text-[10px] text-muted-foreground sm:inline-block">
                    ←
                  </kbd>
                </Button>
                <Button
                  disabled={activeExam.currentIndex >= examQuestions.length - 1}
                  onClick={examGoNext}
                >
                  Câu tiếp theo
                  <ArrowRight className="h-4 w-4" />
                  <kbd className="ml-1 hidden rounded bg-white/20 px-1 text-[10px] text-white sm:inline-block">
                    →
                  </kbd>
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span>
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-semibold">1–4</kbd>{' '}
                  /{' '}
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-semibold">A–D</kbd>{' '}
                  chọn đáp án
                </span>
                <span>
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-semibold">←</kbd>{' '}
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-semibold">→</kbd>{' '}
                  chuyển câu
                </span>
                <span>
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-semibold">N</kbd>{' '}
                  bật/tắt tự động next
                </span>
              </div>
            </Card>
          )}

          {/* Question Status Grid (Grey / Blue / Orange / Purple border) */}
          <Card className="h-fit p-4 lg:sticky lg:top-20 space-y-4">
            <h3 className="text-sm font-bold">Phiếu trả lời ({examQuestions.length} câu)</h3>
            <div className="grid grid-cols-5 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {examQuestions.map((q, idx) => {
                const answered = Boolean(activeExam.answers[q.id]);
                const flagged = activeExam.flaggedIds.includes(q.id);
                const isCurrent = idx === activeExam.currentIndex;

                // Priority color: Orange if flagged, Blue if answered, Grey if unanswered; Purple border if current
                let stateClass =
                  'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-transparent';
                if (flagged) {
                  stateClass =
                    'bg-amber-500 text-white border-amber-500';
                } else if (answered) {
                  stateClass =
                    'bg-blue-500 text-white border-blue-500';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      clearAutoNextTimer();
                      updateActiveExam((prev) => ({ ...prev, currentIndex: idx }));
                    }}
                    className={cn(
                      'flex h-9 items-center justify-center rounded-lg border-2 text-xs font-bold transition-all',
                      stateClass,
                      isCurrent && 'border-purple-500 ring-2 ring-purple-500/40'
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-slate-300 dark:bg-slate-700" /> Chưa trả lời
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-blue-500" /> Đã trả lời
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-amber-500" /> Đã đánh dấu
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border-2 border-purple-500" /> Câu hiện tại
              </span>
            </div>
          </Card>
        </div>

        {/* Confirm Submit Modal */}
        <Dialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Xác nhận nộp bài thi thử?</DialogTitle>
              <DialogDescription>
                Sau khi nộp bài, hệ thống sẽ chấm điểm theo thang 10 và hiển thị đáp án kèm giải thích chi tiết.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <div className="flex justify-between rounded-xl bg-muted/60 px-4 py-2.5">
                <span>Số câu đã trả lời:</span>
                <strong className="text-blue-600 dark:text-blue-400">
                  {answeredCount} / {examQuestions.length}
                </strong>
              </div>
              <div className="flex justify-between rounded-xl bg-muted/60 px-4 py-2.5">
                <span>Số câu chưa trả lời (bỏ trống):</span>
                <strong className={unansweredCount > 0 ? 'text-rose-500' : 'text-emerald-500'}>
                  {unansweredCount} câu
                </strong>
              </div>
              <div className="flex justify-between rounded-xl bg-muted/60 px-4 py-2.5">
                <span>Thời gian còn lại:</span>
                <strong>{formatClock(secondsLeft)}</strong>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmSubmitOpen(false)}>
                Tiếp tục làm bài
              </Button>
              <Button onClick={() => finalizeSubmit(false)}>Xác nhận nộp bài</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // --- RESULT SCREEN ---
  if (latestResult) {
    const resultQuestions = latestResult.questionIds
      .map((id) => QUESTION_BY_ID[id])
      .filter((q): q is Question => Boolean(q));
    const wrongOrBlank = resultQuestions.filter(
      (q) => latestResult.answers[q.id] !== q.correctAnswerId
    );
    const chartData = Object.entries(latestResult.chapterBreakdown)
      .map(([chId, val]) => ({
        chapter: `Ch.${chId}`,
        chapterId: Number(chId),
        accuracy: val.total > 0 ? Math.round((val.correct / val.total) * 100) : 0,
        correct: val.correct,
        total: val.total,
      }))
      .sort((a, b) => a.chapterId - b.chapterId);

    const weakChapters = chartData
      .filter((c) => c.accuracy < 75)
      .sort((a, b) => a.accuracy - b.accuracy);

    return (
      <div className="space-y-6 pb-12">
        <Card className="p-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <Badge variant={latestResult.score10 >= 8 ? 'success' : latestResult.score10 >= 5 ? 'default' : 'destructive'}>
                Kết quả thi thử · {latestResult.title}
              </Badge>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-extrabold tracking-tight text-primary">
                  {latestResult.score10.toFixed(2)}
                </span>
                <span className="text-lg font-semibold text-muted-foreground">/ 10 điểm</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Tỷ lệ chính xác: <strong>{latestResult.accuracy}%</strong> · Thời gian làm bài:{' '}
                <strong>{formatDuration(latestResult.durationSeconds)}</strong>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:w-[360px]">
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-center">
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {latestResult.correctCount}
                </div>
                <div className="text-xs text-muted-foreground">Câu đúng</div>
              </div>
              <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3.5 text-center">
                <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                  {latestResult.wrongCount}
                </div>
                <div className="text-xs text-muted-foreground">Câu sai</div>
              </div>
              <div className="rounded-2xl border border-border bg-muted/60 p-3.5 text-center">
                <div className="text-2xl font-bold">{latestResult.unansweredCount}</div>
                <div className="text-xs text-muted-foreground">Bỏ trống</div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5 border-t border-border pt-4">
            <Button
              onClick={() =>
                startNewExam(
                  resultQuestions,
                  `Làm lại: ${latestResult.title}`,
                  Math.max(10, Math.ceil(resultQuestions.length * 1.1))
                )
              }
            >
              <RotateCcw className="h-4 w-4" />
              Làm lại đề này
            </Button>
            {wrongOrBlank.length > 0 && (
              <Button
                variant="secondary"
                onClick={() =>
                  startNewExam(
                    wrongOrBlank,
                    `Ôn lại ${wrongOrBlank.length} câu sai/trống`,
                    Math.max(5, wrongOrBlank.length)
                  )
                }
              >
                Chỉ làm lại câu sai ({wrongOrBlank.length})
              </Button>
            )}
            <Button variant="outline" onClick={() => setLatestResult(null)}>
              Tạo đề thi mới
            </Button>
          </div>
        </Card>

        {/* Chart & Chapter Breakdown */}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-base">Biểu đồ tỷ lệ đúng theo từng chương (%)</CardTitle>
            </CardHeader>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="chapter" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(val: number) => [`${val}%`, 'Tỷ lệ đúng']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  />
                  <Bar dataKey="accuracy" fill="#6366F1" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <CardHeader className="p-0 pb-2">
              <CardTitle className="text-base">Điểm từng chương & Đề xuất ôn lại</CardTitle>
            </CardHeader>
            <div className="space-y-2">
              {chartData.map((row) => {
                const ch = CHAPTER_BY_ID[row.chapterId];
                return (
                  <div
                    key={row.chapterId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium truncate">
                      {ch?.number}: {ch?.shortTitle}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-muted-foreground">
                        {row.correct}/{row.total} câu
                      </span>
                      <Badge
                        variant={
                          row.accuracy >= 80
                            ? 'success'
                            : row.accuracy >= 50
                              ? 'warning'
                              : 'destructive'
                        }
                      >
                        {row.accuracy}%
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
            {weakChapters.length > 0 && (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3 text-xs space-y-2">
                <div className="font-semibold text-amber-700 dark:text-amber-300">
                  Đề xuất kiến thức cần ôn ngay:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {weakChapters.map((w) => (
                    <Button
                      key={w.chapterId}
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/theory/${w.chapterId}?mode=cram`)}
                    >
                      <BookOpen className="h-3 w-3" />
                      Ôn cấp tốc Chương {w.chapterId}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Wrong Questions Detailed Review */}
        {wrongOrBlank.length > 0 && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-bold">
              Danh sách câu sai & bỏ trống kèm giải thích ({wrongOrBlank.length} câu)
            </h2>
            <div className="space-y-4">
              {wrongOrBlank.map((q, idx) => {
                const chosenId = latestResult.answers[q.id];
                const chosenOpt = q.options.find((o) => o.id === chosenId);
                const correctOpt = q.options.find((o) => o.id === q.correctAnswerId);
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-border bg-background/60 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive">Câu {idx + 1}</Badge>
                        <Badge variant="outline">Chương {q.chapterId}</Badge>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setPdfModal({
                            open: true,
                            page: q.sourcePage,
                            title: `Câu ${q.id.toUpperCase()}`,
                          })
                        }
                      >
                        <FileText className="h-3.5 w-3.5" />
                        PDF tr.{q.sourcePage}
                      </Button>
                    </div>
                    <p className="text-sm font-semibold leading-relaxed">{q.question}</p>
                    <div className="grid gap-2 sm:grid-cols-2 text-xs">
                      <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5">
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                        <div>
                          <span className="font-semibold">Bạn chọn: </span>
                          {chosenOpt ? chosenOpt.text : 'Bỏ trống (chưa chọn)'}
                        </div>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <div>
                          <span className="font-semibold">Đáp án đúng: </span>
                          {correctOpt?.text}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      <strong className="text-foreground">Giải thích: </strong>
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>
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

  // --- EXAM LOBBY / CONFIGURATOR ---
  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Thi thử trắc nghiệm</h1>
        <p className="text-sm text-muted-foreground">
          Mô phỏng phòng thi trắc nghiệm đại học: đồng hồ đếm ngược, phân bổ đều các chương, ẩn đáp án trong lúc thi và chấm điểm thang 10.
        </p>
      </div>

      <Card className="border-indigo-500/25 bg-indigo-500/[0.04] p-4">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>
            <strong>Lưu ý minh bạch:</strong> Các cấu hình đề thi dưới đây (40 câu/45 phút, 50 câu/60 phút, 60 câu/60 phút hoặc tùy chỉnh) là cấu hình luyện tập phổ biến giúp rèn kỹ năng làm bài, <strong>không</strong> khẳng định đây là cấu trúc đề thi chính thức của nhà trường.
          </span>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          {/* Preset Cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPreset(p.id as 'p40' | 'p50' | 'p60')}
                className={cn(
                  'rounded-2xl border-2 p-5 text-left transition-all',
                  selectedPreset === p.id
                    ? 'border-primary bg-primary/[0.06]'
                    : 'border-border bg-card hover:border-primary/40'
                )}
              >
                <div className="text-base font-bold">{p.label}</div>
                <p className="mt-1 text-xs text-muted-foreground">{p.desc}</p>
              </button>
            ))}

            <button
              onClick={() => setSelectedPreset('custom')}
              className={cn(
                'rounded-2xl border-2 p-5 text-left transition-all',
                selectedPreset === 'custom'
                  ? 'border-primary bg-primary/[0.06]'
                  : 'border-border bg-card hover:border-primary/40'
              )}
            >
              <div className="text-base font-bold">Đề thi tùy chỉnh</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Tự chọn số câu hỏi và thời gian làm bài
              </p>
            </button>
          </div>

          {selectedPreset === 'custom' && (
            <Card className="p-5 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Số câu hỏi (5 – 200)</label>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={customCount}
                  onChange={(e) => setCustomCount(Number(e.target.value) || 20)}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">Thời gian làm bài (phút)</label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value) || 30)}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold"
                />
              </div>
            </Card>
          )}

          {/* Chapter Scope */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Phạm vi chương ra đề</h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedChapters(CHAPTERS.map((c) => c.id))}
              >
                Chọn cả 7 chương
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {CHAPTERS.map((ch) => {
                const active = selectedChapters.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    onClick={() =>
                      setSelectedChapters((prev) =>
                        prev.includes(ch.id)
                          ? prev.filter((id) => id !== ch.id)
                          : [...prev, ch.id].sort((a, b) => a - b)
                      )
                    }
                    className={cn(
                      'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all',
                      active
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-background text-muted-foreground'
                    )}
                  >
                    {ch.number}
                  </button>
                );
              })}
            </div>
          </Card>

          <Button size="lg" className="w-full sm:w-auto px-8" onClick={() => startNewExam()}>
            <Play className="h-4 w-4" />
            Bắt đầu làm bài thi thử
          </Button>
        </div>

        {/* Recent Exam History */}
        <Card className="p-5 space-y-3 h-fit">
          <h3 className="text-base font-bold">Lịch sử thi thử gần đây</h3>
          {examHistory.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Chưa có bài thi thử nào. Kết quả các lần thi thực tế của bạn sẽ được lưu tại đây.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {examHistory.slice(0, 10).map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => setLatestResult(ex)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-background/60 p-3 text-left transition-colors hover:border-primary/40"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{ex.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(ex.date).toLocaleString('vi-VN')} · {ex.correctCount}/{ex.totalQuestions} đúng
                    </div>
                  </div>
                  <Badge variant={ex.score10 >= 8 ? 'success' : ex.score10 >= 5 ? 'default' : 'destructive'}>
                    {ex.score10.toFixed(1)}đ
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
