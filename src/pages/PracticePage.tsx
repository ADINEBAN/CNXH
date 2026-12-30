import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  FastForward,
  FileText,
  Flag,
  Lightbulb,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  QUESTION_BY_ID,
} from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import type { Difficulty, Question } from '@/types';
import {
  DIFFICULTY_META,
  buildOptionOrders,
  formatClock,
  shuffleArray,
  splitNegativeHighlights,
} from '@/utils/quizHelpers';
import { cn } from '@/utils/cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { PdfSlideModal } from '@/components/pdf/PdfSlideModal';

type SourceFilter = 'all' | 'unanswered' | 'wrong' | 'bookmarked';

const LETTER_LABELS = ['A', 'B', 'C', 'D'] as const;

export function PracticePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    settings,
    updateSettings,
    activeQuiz,
    setActiveQuiz,
    updateActiveQuiz,
    questionStats,
    wrongAnswers,
    questionBookmarks,
    toggleQuestionBookmark,
    recordQuestionAnswer,
  } = useStudyStore();

  const autoNext = Boolean(settings.autoNext);
  const autoNextTimerRef = useRef<number | null>(null);
  const [pendingAutoNext, setPendingAutoNext] = useState(false);

  const clearAutoNextTimer = useCallback(() => {
    if (autoNextTimerRef.current !== null) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
    setPendingAutoNext(false);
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

  // Configurator state
  const preChapter = Number(searchParams.get('chapter'));
  const preQuestionId = searchParams.get('q');
  const autoStart = searchParams.get('autostart') === '1';

  const [selectedChapters, setSelectedChapters] = useState<number[]>(
    preChapter >= 1 && preChapter <= 7 ? [preChapter] : CHAPTERS.map((c) => c.id)
  );
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [customCount, setCustomCount] = useState<string>('25');
  const [useCustomCount, setUseCustomCount] = useState(false);
  const [selectedDifficulties, setSelectedDifficulties] = useState<Difficulty[]>([
    'recognition',
    'comprehension',
    'application',
    'high_application',
  ]);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [enableTimer, setEnableTimer] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(20);

  const [viewMode, setViewMode] = useState<'setup' | 'playing' | 'summary'>(
    autoStart && activeQuiz ? 'playing' : 'setup'
  );
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [pdfModal, setPdfModal] = useState<{ open: boolean; page: number; title?: string }>({
    open: false,
    page: 1,
  });

  // If navigated from global search with ?q=<id>, start a single/chapter focused practice immediately
  useEffect(() => {
    if (preQuestionId && QUESTION_BY_ID[preQuestionId]) {
      const target = QUESTION_BY_ID[preQuestionId];
      const sameChapter = ALL_QUESTIONS.filter(
        (q) => q.chapterId === target.chapterId && q.id !== target.id
      ).slice(0, 9);
      const list = [target, ...sameChapter];
      setActiveQuiz({
        id: `search-${Date.now()}`,
        mode: 'practice',
        questionIds: list.map((q) => q.id),
        optionOrders: buildOptionOrders(list, false),
        answers: {},
        checkedIds: [],
        skippedIds: [],
        flaggedIds: [],
        currentIndex: 0,
        timeLimitSeconds: null,
        startedAt: Date.now(),
        endAt: null,
        configSummary: `Luyện tập từ tìm kiếm (Chương ${target.chapterId})`,
      });
      setViewMode('playing');
    }
  }, [preQuestionId, setActiveQuiz]);

  // Available matching question pool
  const filteredPool = useMemo(() => {
    return ALL_QUESTIONS.filter((q) => {
      if (!selectedChapters.includes(q.chapterId)) return false;
      if (!selectedDifficulties.includes(q.difficulty)) return false;
      if (sourceFilter === 'unanswered' && questionStats[q.id]) return false;
      if (sourceFilter === 'wrong') {
        const w = wrongAnswers[q.id];
        if (!w || w.mastered) return false;
      }
      if (sourceFilter === 'bookmarked' && !questionBookmarks.includes(q.id)) return false;
      return true;
    });
  }, [selectedChapters, selectedDifficulties, sourceFilter, questionStats, wrongAnswers, questionBookmarks]);

  const toggleChapter = (id: number) => {
    setSelectedChapters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].sort((a, b) => a - b)
    );
  };

  const toggleDifficulty = (d: Difficulty) => {
    setSelectedDifficulties((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const startPractice = () => {
    if (filteredPool.length === 0) {
      toast.error('Không có câu hỏi nào khớp với bộ lọc bạn chọn.');
      return;
    }
    const desired = useCustomCount
      ? Math.max(1, parseInt(customCount, 10) || 10)
      : questionCount;
    const ordered = shuffleQuestions ? shuffleArray(filteredPool) : filteredPool;
    const chosen = ordered.slice(0, Math.min(desired, ordered.length));
    const timeLimitSeconds = enableTimer ? Math.max(1, timerMinutes) * 60 : null;
    const now = Date.now();

    setActiveQuiz({
      id: `practice-${now}`,
      mode: sourceFilter === 'wrong' ? 'wrong_review' : sourceFilter === 'bookmarked' ? 'bookmarked' : 'practice',
      questionIds: chosen.map((q) => q.id),
      optionOrders: buildOptionOrders(chosen, shuffleOptions),
      answers: {},
      checkedIds: [],
      skippedIds: [],
      flaggedIds: [],
      currentIndex: 0,
      timeLimitSeconds,
      startedAt: now,
      endAt: timeLimitSeconds ? now + timeLimitSeconds * 1000 : null,
      configSummary: `${chosen.length} câu · ${
        selectedChapters.length === 7
          ? 'Toàn bộ 7 chương'
          : `Chương ${selectedChapters.join(', ')}`
      }`,
    });
    setViewMode('playing');
  };

  // Timer tick when playing with time limit
  useEffect(() => {
    if (viewMode !== 'playing' || !activeQuiz?.endAt) {
      setSecondsLeft(null);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.ceil((activeQuiz.endAt! - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        toast.warning('Đã hết thời gian luyện tập!');
        setViewMode('summary');
      }
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [viewMode, activeQuiz?.endAt]);

  const sessionQuestions: Question[] = useMemo(() => {
    if (!activeQuiz) return [];
    return activeQuiz.questionIds
      .map((id) => QUESTION_BY_ID[id])
      .filter((q): q is Question => Boolean(q));
  }, [activeQuiz]);

  const currentQuestion = sessionQuestions[activeQuiz?.currentIndex ?? 0];
  const isChecked =
    Boolean(currentQuestion && activeQuiz?.checkedIds.includes(currentQuestion.id));
  const selectedAnswer = currentQuestion ? activeQuiz?.answers[currentQuestion.id] : undefined;
  const currentOptionOrder = useMemo<('a' | 'b' | 'c' | 'd')[]>(
    () =>
      (currentQuestion && activeQuiz?.optionOrders[currentQuestion.id]) || [
        'a',
        'b',
        'c',
        'd',
      ],
    [currentQuestion, activeQuiz]
  );

  const goNext = useCallback(() => {
    clearAutoNextTimer();
    if (!activeQuiz) return;
    if (activeQuiz.currentIndex + 1 < sessionQuestions.length) {
      updateActiveQuiz((prev) => ({ ...prev, currentIndex: prev.currentIndex + 1 }));
    } else {
      setViewMode('summary');
    }
  }, [activeQuiz, sessionQuestions.length, updateActiveQuiz, clearAutoNextTimer]);

  const goPrev = useCallback(() => {
    clearAutoNextTimer();
    if (!activeQuiz) return;
    if (activeQuiz.currentIndex > 0) {
      updateActiveQuiz((prev) => ({ ...prev, currentIndex: prev.currentIndex - 1 }));
    }
  }, [activeQuiz, updateActiveQuiz, clearAutoNextTimer]);

  const handleSelectOption = useCallback(
    (optionId: 'a' | 'b' | 'c' | 'd') => {
      if (!activeQuiz || !currentQuestion) return;
      if (activeQuiz.checkedIds.includes(currentQuestion.id)) return;

      const isCorrect = optionId === currentQuestion.correctAnswerId;
      recordQuestionAnswer(currentQuestion, optionId, activeQuiz.mode === 'wrong_review');
      updateActiveQuiz((prev) => ({
        ...prev,
        answers: { ...prev.answers, [currentQuestion.id]: optionId },
        checkedIds: [...prev.checkedIds, currentQuestion.id],
        skippedIds: prev.skippedIds.filter((id) => id !== currentQuestion.id),
      }));

      if (autoNext) {
        clearAutoNextTimer();
        setPendingAutoNext(true);
        const delayMs = isCorrect ? 850 : 1800;
        const isLast = activeQuiz.currentIndex + 1 >= sessionQuestions.length;
        autoNextTimerRef.current = window.setTimeout(() => {
          autoNextTimerRef.current = null;
          setPendingAutoNext(false);
          if (!isLast) {
            updateActiveQuiz((prev) => ({
              ...prev,
              currentIndex: Math.min(prev.questionIds.length - 1, prev.currentIndex + 1),
            }));
          } else {
            setViewMode('summary');
          }
        }, delayMs);
      }
    },
    [
      activeQuiz,
      currentQuestion,
      recordQuestionAnswer,
      updateActiveQuiz,
      autoNext,
      clearAutoNextTimer,
      sessionQuestions.length,
    ]
  );

  // Clear auto-next timer on unmount or when leaving playing view
  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current !== null) {
        window.clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (viewMode !== 'playing') {
      clearAutoNextTimer();
    }
  }, [viewMode, clearAutoNextTimer]);

  const handleSkip = () => {
    clearAutoNextTimer();
    if (!activeQuiz || !currentQuestion) return;
    if (!activeQuiz.checkedIds.includes(currentQuestion.id)) {
      updateActiveQuiz((prev) => ({
        ...prev,
        skippedIds: prev.skippedIds.includes(currentQuestion.id)
          ? prev.skippedIds
          : [...prev.skippedIds, currentQuestion.id],
        currentIndex:
          prev.currentIndex + 1 < sessionQuestions.length
            ? prev.currentIndex + 1
            : prev.currentIndex,
      }));
    } else {
      goNext();
    }
  };

  // Keyboard shortcuts:
  // - 1/2/3/4 or A/B/C/D: select displayed option A/B/C/D
  // - ArrowRight: next question; ArrowLeft: previous question
  // - Enter: next question after checked
  // - N: toggle Auto-Next
  useEffect(() => {
    if (viewMode !== 'playing' || !currentQuestion || pdfModal.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        toggleAutoNext();
        return;
      }

      if (!isChecked) {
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
          const chosenOptionId = currentOptionOrder[idxMap[key]];
          if (chosenOptionId) handleSelectOption(chosenOptionId);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    currentQuestion,
    pdfModal.open,
    isChecked,
    currentOptionOrder,
    handleSelectOption,
    goNext,
    goPrev,
    toggleAutoNext,
  ]);

  // --- SETUP SCREEN ---
  if (viewMode === 'setup') {
    const hasResumable = activeQuiz && activeQuiz.questionIds.length > 0;
    const resumedDone = activeQuiz ? activeQuiz.checkedIds.length : 0;

    return (
      <div className="space-y-6 pb-10">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Luyện trắc nghiệm thông minh</h1>
            <p className="text-sm text-muted-foreground">
              Tùy chỉnh ngân hàng {ALL_QUESTIONS.length} câu hỏi có giải thích chi tiết từng phương án và tham chiếu trang PDF.
            </p>
          </div>
          {hasResumable && (
            <Button onClick={() => setViewMode('playing')} variant="subtle">
              <Play className="h-4 w-4" />
              Tiếp tục bài đang làm ({resumedDone}/{activeQuiz.questionIds.length})
            </Button>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            {/* Chapter selection */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">1. Chọn chương muốn luyện</h2>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedChapters(CHAPTERS.map((c) => c.id))}
                  >
                    Chọn tất cả
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedChapters([])}
                  >
                    Bỏ chọn
                  </Button>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {CHAPTERS.map((ch) => {
                  const active = selectedChapters.includes(ch.id);
                  const chCount = ALL_QUESTIONS.filter((q) => q.chapterId === ch.id).length;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => toggleChapter(ch.id)}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition-all',
                        active
                          ? 'border-primary bg-primary/[0.06] text-foreground'
                          : 'border-border bg-background hover:border-primary/35'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-primary">{ch.number}</div>
                        <div className="text-xs font-medium truncate">{ch.title}</div>
                      </div>
                      <Badge variant={active ? 'default' : 'outline'}>{chCount} câu</Badge>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Count & Difficulty */}
            <Card className="p-5 space-y-5">
              <div className="space-y-3">
                <h2 className="text-base font-semibold">2. Số lượng câu hỏi</h2>
                <div className="flex flex-wrap gap-2">
                  {[10, 20, 30, 40, 50, 100].map((n) => (
                    <button
                      key={n}
                      onClick={() => {
                        setQuestionCount(n);
                        setUseCustomCount(false);
                      }}
                      className={cn(
                        'rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all',
                        !useCustomCount && questionCount === n
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-background hover:border-primary/40'
                      )}
                    >
                      {n} câu
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setUseCustomCount(true)}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-sm font-semibold',
                        useCustomCount
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-background'
                      )}
                    >
                      Tùy chỉnh
                    </button>
                    {useCustomCount && (
                      <input
                        type="number"
                        min={1}
                        max={400}
                        value={customCount}
                        onChange={(e) => setCustomCount(e.target.value)}
                        className="h-9 w-20 rounded-xl border border-input bg-background px-2.5 text-center text-sm font-semibold"
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                <h2 className="text-base font-semibold">3. Mức độ khó</h2>
                <div className="flex flex-wrap gap-2">
                  {(['recognition', 'comprehension', 'application', 'high_application'] as Difficulty[]).map(
                    (d) => {
                      const active = selectedDifficulties.includes(d);
                      return (
                        <button
                          key={d}
                          onClick={() => toggleDifficulty(d)}
                          className={cn(
                            'rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all',
                            active
                              ? 'border-primary bg-primary/10 text-primary dark:text-indigo-200'
                              : 'border-border bg-background text-muted-foreground'
                          )}
                        >
                          {DIFFICULTY_META[d].label}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                <h2 className="text-base font-semibold">4. Bộ lọc & Tùy chọn nâng cao</h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      ['all', 'Tất cả câu hỏi phù hợp'],
                      ['unanswered', 'Chỉ luyện câu chưa làm'],
                      ['wrong', 'Chỉ luyện câu từng làm sai'],
                      ['bookmarked', 'Chỉ luyện câu đã đánh dấu'],
                    ] as [SourceFilter, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      onClick={() => setSourceFilter(val)}
                      className={cn(
                        'rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all',
                        sourceFilter === val
                          ? 'border-primary bg-primary/10 text-primary dark:text-indigo-200'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-2 text-sm">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={shuffleQuestions}
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    <span>Đảo thứ tự câu hỏi</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={shuffleOptions}
                      onChange={(e) => setShuffleOptions(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    <span>Đảo thứ tự đáp án A/B/C/D</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={autoNext}
                      onChange={(e) => updateSettings({ autoNext: e.target.checked })}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    <span>Tự động chuyển câu tiếp theo</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={enableTimer}
                      onChange={(e) => setEnableTimer(e.target.checked)}
                      className="h-4 w-4 rounded accent-primary"
                    />
                    <span>Giới hạn thời gian</span>
                  </label>
                  {enableTimer && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={180}
                        value={timerMinutes}
                        onChange={(e) => setTimerMinutes(Math.max(1, Number(e.target.value) || 10))}
                        className="h-8 w-16 rounded-lg border border-input bg-background px-2 text-center text-sm"
                      />
                      <span className="text-xs text-muted-foreground">phút</span>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Right Launch Summary */}
          <Card className="h-fit p-5 space-y-4 lg:sticky lg:top-20">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              <h3 className="text-base font-bold">Tóm tắt bài luyện</h3>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Số câu khả dụng:</span>
                <span className="font-bold text-primary">{filteredPool.length} câu</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sẽ luyện:</span>
                <span className="font-semibold">
                  {Math.min(
                    filteredPool.length,
                    useCustomCount ? Math.max(1, parseInt(customCount, 10) || 10) : questionCount
                  )}{' '}
                  câu
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Phạm vi:</span>
                <span className="font-medium">
                  {selectedChapters.length === 7
                    ? 'Cả 7 chương'
                    : `${selectedChapters.length} chương`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Thời gian:</span>
                <span className="font-medium">
                  {enableTimer ? `${timerMinutes} phút` : 'Không giới hạn'}
                </span>
              </div>
            </div>
            <Button
              size="lg"
              className="w-full"
              disabled={filteredPool.length === 0}
              onClick={startPractice}
            >
              <Play className="h-4 w-4" />
              Bắt đầu luyện tập
            </Button>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Phím tắt: <kbd className="rounded border px-1">1–4</kbd> hoặc{' '}
              <kbd className="rounded border px-1">A–D</kbd> chọn đáp án,{' '}
              <kbd className="rounded border px-1">←</kbd> <kbd className="rounded border px-1">→</kbd> chuyển câu,{' '}
              <kbd className="rounded border px-1">N</kbd> bật/tắt tự động next.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  // --- SUMMARY SCREEN ---
  if (viewMode === 'summary' && activeQuiz) {
    const checkedCount = activeQuiz.checkedIds.length;
    const correctCount = sessionQuestions.filter(
      (q) => activeQuiz.answers[q.id] === q.correctAnswerId
    ).length;
    const accuracy =
      sessionQuestions.length > 0
        ? Math.round((correctCount / sessionQuestions.length) * 100)
        : 0;
    const wrongInSession = sessionQuestions.filter(
      (q) => activeQuiz.answers[q.id] && activeQuiz.answers[q.id] !== q.correctAnswerId
    );

    return (
      <div className="mx-auto max-w-3xl space-y-6 pb-10">
        <Card className="p-6 text-center space-y-4">
          <Badge variant="default" className="mx-auto">
            Hoàn thành phiên luyện tập
          </Badge>
          <h1 className="text-3xl font-bold">
            Đúng {correctCount}/{sessionQuestions.length} câu ({accuracy}%)
          </h1>
          <p className="text-sm text-muted-foreground">{activeQuiz.configSummary}</p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {correctCount}
              </div>
              <div className="text-xs text-muted-foreground">Trả lời đúng</div>
            </div>
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3">
              <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                {wrongInSession.length}
              </div>
              <div className="text-xs text-muted-foreground">Trả lời sai</div>
            </div>
            <div className="rounded-xl border border-border bg-muted/50 p-3">
              <div className="text-2xl font-bold">
                {sessionQuestions.length - checkedCount}
              </div>
              <div className="text-xs text-muted-foreground">Chưa trả lời</div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5 pt-3">
            <Button onClick={() => setViewMode('setup')}>
              <RotateCcw className="h-4 w-4" />
              Cấu hình bài luyện mới
            </Button>
            {wrongInSession.length > 0 && (
              <Button
                variant="secondary"
                onClick={() => {
                  setActiveQuiz({
                    id: `retry-wrong-${Date.now()}`,
                    mode: 'wrong_review',
                    questionIds: wrongInSession.map((q) => q.id),
                    optionOrders: buildOptionOrders(wrongInSession, true),
                    answers: {},
                    checkedIds: [],
                    skippedIds: [],
                    flaggedIds: [],
                    currentIndex: 0,
                    timeLimitSeconds: null,
                    startedAt: Date.now(),
                    endAt: null,
                    configSummary: `Làm lại ${wrongInSession.length} câu sai`,
                  });
                  setViewMode('playing');
                }}
              >
                Làm lại {wrongInSession.length} câu sai
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewMode('playing')}>
              Xem lại từng câu
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // --- PLAYING SCREEN ---
  if (!activeQuiz || !currentQuestion) {
    return (
      <div className="py-12 text-center">
        <Button onClick={() => setViewMode('setup')}>Quay về cài đặt luyện tập</Button>
      </div>
    );
  }

  const progressPct = Math.round(
    (activeQuiz.checkedIds.length / Math.max(1, sessionQuestions.length)) * 100
  );
  const isBookmarked = questionBookmarks.includes(currentQuestion.id);
  const isFlagged = activeQuiz.flaggedIds.includes(currentQuestion.id);
  const correctDisplayIndex = currentOptionOrder.indexOf(currentQuestion.correctAnswerId);
  const correctDisplayLetter = LETTER_LABELS[correctDisplayIndex] ?? 'A';

  return (
    <div className="space-y-4 pb-10">
      {/* Top Session Progress Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('setup')}
            >
              <ArrowLeft className="h-4 w-4" />
              Cấu hình
            </Button>
            <div className="text-sm font-semibold">
              Câu {activeQuiz.currentIndex + 1} / {sessionQuestions.length}
            </div>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              · {activeQuiz.configSummary}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
            {secondsLeft !== null && (
              <Badge variant={secondsLeft <= 60 ? 'destructive' : 'warning'}>
                <Clock className="h-3.5 w-3.5" />
                {formatClock(secondsLeft)}
              </Badge>
            )}
            <Button size="sm" variant="outline" onClick={() => setViewMode('summary')}>
              Kết thúc phiên
            </Button>
          </div>
        </div>
        <Progress value={progressPct} className="mt-3 h-2" />
      </Card>

      {/* Main Split: Question Card + Desktop Right Number Grid */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <Card className="p-6 space-y-5">
            {/* Meta row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">Chương {currentQuestion.chapterId}</Badge>
                <span
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-xs font-medium',
                    DIFFICULTY_META[currentQuestion.difficulty].colorClass
                  )}
                >
                  {DIFFICULTY_META[currentQuestion.difficulty].label}
                </span>
                <span className="text-xs text-muted-foreground">
                  PDF trang {currentQuestion.sourcePage}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant={isFlagged ? 'subtle' : 'outline'}
                  onClick={() =>
                    updateActiveQuiz((prev) => ({
                      ...prev,
                      flaggedIds: prev.flaggedIds.includes(currentQuestion.id)
                        ? prev.flaggedIds.filter((id) => id !== currentQuestion.id)
                        : [...prev.flaggedIds, currentQuestion.id],
                    }))
                  }
                >
                  <Flag className={cn('h-3.5 w-3.5', isFlagged && 'text-warning fill-warning')} />
                  Cắm cờ
                </Button>
                <Button
                  size="sm"
                  variant={isBookmarked ? 'subtle' : 'outline'}
                  onClick={() => {
                    toggleQuestionBookmark(currentQuestion.id);
                    toast.success(
                      isBookmarked ? 'Đã bỏ đánh dấu câu hỏi.' : 'Đã lưu câu hỏi vào Đã đánh dấu.'
                    );
                  }}
                >
                  <Bookmark className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')} />
                  {isBookmarked ? 'Đã lưu' : 'Đánh dấu'}
                </Button>
              </div>
            </div>

            {/* Question Stem with Highlighted Negative Words */}
            <h2 className="text-lg font-bold leading-relaxed sm:text-xl">
              {splitNegativeHighlights(currentQuestion.question).map((seg, i) =>
                seg.highlight ? (
                  <span
                    key={i}
                    className="mx-0.5 rounded-md bg-rose-500/15 px-1.5 py-0.5 font-extrabold text-rose-600 underline decoration-rose-500/50 dark:text-rose-400"
                  >
                    {seg.text}
                  </span>
                ) : (
                  <span key={i}>{seg.text}</span>
                )
              )}
            </h2>

            {/* 4 Big Answer Cards */}
            <div className="grid gap-3">
              {currentOptionOrder.map((optId, displayIdx) => {
                const option = currentQuestion.options.find((o) => o.id === optId);
                if (!option) return null;
                const letter = LETTER_LABELS[displayIdx];
                const isSelected = selectedAnswer === optId;
                const isRight = optId === currentQuestion.correctAnswerId;

                let cardStyle =
                  'border-border bg-background hover:border-primary/50 hover:bg-primary/[0.03]';
                if (isChecked) {
                  if (isRight) {
                    cardStyle =
                      'border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100';
                  } else if (isSelected) {
                    cardStyle =
                      'border-rose-500 bg-rose-500/10 text-rose-900 dark:text-rose-100';
                  } else {
                    cardStyle = 'border-border bg-background opacity-60';
                  }
                }

                return (
                  <button
                    key={optId}
                    disabled={isChecked}
                    onClick={() => handleSelectOption(optId)}
                    className={cn(
                      'group flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition-all',
                      cardStyle
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                        isChecked && isRight
                          ? 'bg-emerald-500 text-white'
                          : isChecked && isSelected
                            ? 'bg-rose-500 text-white'
                            : 'bg-muted text-foreground group-hover:bg-primary group-hover:text-white'
                      )}
                    >
                      {letter}
                    </span>
                    <span className="flex-1 pt-0.5 text-sm leading-relaxed sm:text-[15px]">
                      {option.text}
                    </span>
                    {!isChecked && (
                      <kbd className="mt-1 hidden h-6 min-w-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted/70 px-1.5 text-[11px] font-semibold text-muted-foreground sm:inline-flex">
                        {displayIdx + 1}
                      </kbd>
                    )}
                    {isChecked && isRight && (
                      <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-500" />
                    )}
                    {isChecked && isSelected && !isRight && (
                      <XCircle className="mt-1 h-5 w-5 shrink-0 text-rose-500" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Detailed Explanations */}
            {isChecked && (
              <div className="space-y-4 rounded-2xl border border-border bg-muted/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    {selectedAnswer === currentQuestion.correctAnswerId ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Chính xác! Đáp án đúng là {correctDisplayLetter}.
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-rose-500" />
                        <span className="text-rose-600 dark:text-rose-400">
                          Chưa đúng. Đáp án chính xác là {correctDisplayLetter}.
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(
                          `/theory/${currentQuestion.chapterId}?section=${encodeURIComponent(
                            currentQuestion.sectionId
                          )}`
                        )
                      }
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Xem lý thuyết liên quan
                    </Button>
                    <Button
                      size="sm"
                      variant="subtle"
                      onClick={() =>
                        setPdfModal({
                          open: true,
                          page: currentQuestion.sourcePage,
                          title: `Tham chiếu câu ${currentQuestion.id.toUpperCase()}`,
                        })
                      }
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Mở PDF trang {currentQuestion.sourcePage}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 text-sm leading-relaxed">
                  <p>
                    <strong className="text-foreground">Giải thích chi tiết: </strong>
                    <span className="text-slate-700 dark:text-slate-300">
                      {currentQuestion.explanation}
                    </span>
                  </p>
                  <div className="rounded-xl border border-primary/20 bg-primary/[0.05] p-3 text-xs leading-relaxed">
                    <span className="inline-flex items-center gap-1 font-semibold text-primary">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Kiến thức cần ghi nhớ:
                    </span>{' '}
                    <span className="text-foreground">{currentQuestion.relatedKnowledge}</span>
                  </div>
                </div>

                {/* Why each option is right / wrong */}
                <div className="space-y-1.5 border-t border-border pt-3">
                  <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Phân tích từng phương án
                  </div>
                  <div className="grid gap-1.5">
                    {currentOptionOrder.map((optId, idx) => {
                      const isRight = optId === currentQuestion.correctAnswerId;
                      return (
                        <div key={optId} className="text-xs leading-relaxed">
                          <span
                            className={cn(
                              'font-bold mr-1.5',
                              isRight ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            )}
                          >
                            {LETTER_LABELS[idx]} ({isRight ? 'Đúng' : 'Sai'}):
                          </span>
                          <span className="text-muted-foreground">
                            {currentQuestion.optionExplanations[optId]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Auto-next notice when active */}
            {pendingAutoNext && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/[0.06] px-3.5 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-primary">
                  <FastForward className="h-3.5 w-3.5 animate-pulse" />
                  Đang tự động chuyển sang câu tiếp theo...
                </span>
                <Button size="sm" variant="outline" onClick={clearAutoNextTimer}>
                  Giữ lại xem giải thích
                </Button>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <Button
                variant="outline"
                onClick={goPrev}
                disabled={activeQuiz.currentIndex === 0}
              >
                <ArrowLeft className="h-4 w-4" />
                Câu trước
                <kbd className="ml-1 hidden rounded border border-border bg-muted px-1 text-[10px] text-muted-foreground sm:inline-block">
                  ←
                </kbd>
              </Button>
              <div className="flex items-center gap-2">
                {!isChecked && (
                  <Button variant="ghost" onClick={handleSkip}>
                    <SkipForward className="h-4 w-4" />
                    Bỏ qua
                  </Button>
                )}
                <Button onClick={goNext}>
                  {activeQuiz.currentIndex + 1 === sessionQuestions.length
                    ? 'Xem kết quả'
                    : 'Câu tiếp theo'}
                  <ArrowRight className="h-4 w-4" />
                  <kbd className="ml-1 hidden rounded bg-white/20 px-1 text-[10px] text-white sm:inline-block">
                    →
                  </kbd>
                </Button>
              </div>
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
        </div>

        {/* Right Question Navigator Panel */}
        <Card className="h-fit p-4 lg:sticky lg:top-20">
          <CardHeader className="p-0 pb-3">
            <CardTitle className="text-sm">Bảng câu hỏi ({sessionQuestions.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0 space-y-3">
            <div className="grid grid-cols-5 gap-1.5 max-h-[360px] overflow-y-auto pr-1">
              {sessionQuestions.map((q, idx) => {
                const checked = activeQuiz.checkedIds.includes(q.id);
                const correct = checked && activeQuiz.answers[q.id] === q.correctAnswerId;
                const flagged = activeQuiz.flaggedIds.includes(q.id);
                const current = idx === activeQuiz.currentIndex;

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      clearAutoNextTimer();
                      updateActiveQuiz((prev) => ({ ...prev, currentIndex: idx }));
                    }}
                    className={cn(
                      'relative flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-all',
                      checked
                        ? correct
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'border-border bg-background text-muted-foreground hover:border-primary/40',
                      current && 'ring-2 ring-secondary ring-offset-1 dark:ring-offset-slate-900'
                    )}
                  >
                    {idx + 1}
                    {flagged && (
                      <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-warning" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 border-t border-border pt-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-emerald-500/40" /> Đúng
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded bg-rose-500/40" /> Sai
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-warning" /> Đánh dấu
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <PdfSlideModal
        open={pdfModal.open}
        page={pdfModal.page}
        title={pdfModal.title}
        onClose={() => setPdfModal((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
