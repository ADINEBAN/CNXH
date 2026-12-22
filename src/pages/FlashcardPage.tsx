import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { ALL_FLASHCARDS, CHAPTERS } from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import type { Flashcard, SM2Rating } from '@/types';
import { formatNextIntervalLabel, isCardDue, isCardMastered } from '@/utils/sm2';
import { shuffleArray } from '@/utils/quizHelpers';
import { cn } from '@/utils/cn';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { PdfSlideModal } from '@/components/pdf/PdfSlideModal';

type DeckFilter = 'all' | 'due' | 'unmastered';

const CATEGORY_LABELS: Record<Flashcard['category'], string> = {
  concept: 'Khái niệm',
  question: 'Câu hỏi',
  keyword: 'Từ khóa',
  timeline: 'Mốc thời gian',
  person: 'Nhân vật / Tác phẩm',
  number: 'Con số cần nhớ',
};

export function FlashcardPage() {
  const [searchParams] = useSearchParams();
  const initialChapter = Number(searchParams.get('chapter')) || 0;
  const initialFilter = (searchParams.get('filter') as DeckFilter) || 'all';

  const { flashcardProgress, reviewFlashcard } = useStudyStore();

  const [selectedChapter, setSelectedChapter] = useState<number>(initialChapter);
  const [filter, setFilter] = useState<DeckFilter>(
    initialFilter === 'due' || initialFilter === 'unmastered' ? initialFilter : 'all'
  );
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [pdfModal, setPdfModal] = useState<{ open: boolean; page: number; title?: string }>({
    open: false,
    page: 1,
  });

  const touchStartX = useRef<number | null>(null);

  const filteredCards = useMemo(() => {
    let base = ALL_FLASHCARDS.filter((fc) =>
      selectedChapter === 0 ? true : fc.chapterId === selectedChapter
    );
    if (filter === 'due') {
      base = base.filter((fc) => isCardDue(flashcardProgress[fc.id]));
    } else if (filter === 'unmastered') {
      base = base.filter((fc) => !isCardMastered(flashcardProgress[fc.id]));
    }

    if (shuffledOrder) {
      const orderIdx = new Map(shuffledOrder.map((id, i) => [id, i]));
      return [...base].sort(
        (a, b) => (orderIdx.get(a.id) ?? 9999) - (orderIdx.get(b.id) ?? 9999)
      );
    }
    return base;
  }, [selectedChapter, filter, flashcardProgress, shuffledOrder]);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [selectedChapter, filter]);

  const safeIndex = Math.min(index, Math.max(0, filteredCards.length - 1));
  const currentCard = filteredCards[safeIndex];
  const currentProgress = currentCard ? flashcardProgress[currentCard.id] : undefined;

  const totalMastered = useMemo(
    () => ALL_FLASHCARDS.filter((fc) => isCardMastered(flashcardProgress[fc.id])).length,
    [flashcardProgress]
  );
  const totalDue = useMemo(
    () => ALL_FLASHCARDS.filter((fc) => isCardDue(flashcardProgress[fc.id])).length,
    [flashcardProgress]
  );

  const handleRate = useCallback(
    (rating: SM2Rating) => {
      if (!currentCard) return;
      reviewFlashcard(currentCard.id, rating);
      setSessionReviewed((c) => c + 1);
      setFlipped(false);
      if (filter === 'all') {
        setIndex((i) => (i + 1 < filteredCards.length ? i + 1 : 0));
      } else {
        setIndex((i) => (i >= filteredCards.length - 1 ? 0 : i));
      }
    },
    [currentCard, reviewFlashcard, filter, filteredCards.length]
  );

  const handleShuffle = () => {
    const ids = shuffleArray(ALL_FLASHCARDS.map((c) => c.id));
    setShuffledOrder(ids);
    setIndex(0);
    setFlipped(false);
    toast.success('Đã xáo trộn thứ tự thẻ Flashcard!');
  };

  // Keyboard shortcuts: Space to flip, 1-4 to rate when flipped, ArrowLeft/Right to navigate
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        setFlipped(false);
        setIndex((i) => (filteredCards.length ? (i + 1) % filteredCards.length : 0));
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setIndex((i) =>
          filteredCards.length ? (i - 1 + filteredCards.length) % filteredCards.length : 0
        );
      } else if (flipped) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipped, filteredCards.length, handleRate]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || filteredCards.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 55) return;
    setFlipped(false);
    if (dx < 0) {
      setIndex((i) => (i + 1) % filteredCards.length);
    } else {
      setIndex((i) => (i - 1 + filteredCards.length) % filteredCards.length);
    }
  };

  const masteredPct = Math.round((totalMastered / Math.max(1, ALL_FLASHCARDS.length)) * 100);

  return (
    <div className="space-y-5 pb-10">
      {/* Header & Summary */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Flashcard thông minh</h1>
          <p className="text-sm text-muted-foreground">
            Ôn luyện {ALL_FLASHCARDS.length} thẻ kiến thức cốt lõi với thuật toán lặp lại ngắt quãng (Spaced Repetition).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span>
              Đã thuộc: <strong>{totalMastered}</strong>/{ALL_FLASHCARDS.length} ({masteredPct}%)
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs">
            <Layers className="h-4 w-4 text-primary" />
            <span>
              Đến hạn ôn: <strong>{totalDue}</strong>
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={handleShuffle}>
            <Shuffle className="h-3.5 w-3.5" />
            Xáo trộn
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSelectedChapter(0)}
              className={cn(
                'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                selectedChapter === 0
                  ? 'bg-primary text-white'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
            >
              Tất cả 7 chương
            </button>
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                onClick={() => setSelectedChapter(ch.id)}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                  selectedChapter === ch.id
                    ? 'bg-primary text-white'
                    : 'bg-muted text-muted-foreground hover:text-foreground'
                )}
              >
                {ch.number}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-muted p-1">
            {(
              [
                ['all', 'Tất cả thẻ'],
                ['due', 'Đến hạn hôm nay'],
                ['unmastered', 'Chưa thuộc'],
              ] as [DeckFilter, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilter(val)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                  filter === val
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <Progress value={masteredPct} className="h-1.5" />
      </Card>

      {/* Main 3D Flashcard Area */}
      {!currentCard ? (
        <Card className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <CheckCircle2 className="h-12 w-12 text-success" />
          <h3 className="text-lg font-bold">Tuyệt vời! Bạn đã hoàn thành nhóm thẻ này</h3>
          <p className="max-w-md text-sm text-muted-foreground">
            Không còn thẻ nào thuộc bộ lọc hiện tại. Bạn có thể chuyển sang &ldquo;Tất cả thẻ&rdquo; hoặc chọn chương khác để tiếp tục ôn luyện.
          </p>
          <Button
            onClick={() => {
              setFilter('all');
              setSelectedChapter(0);
            }}
          >
            Xem toàn bộ {ALL_FLASHCARDS.length} thẻ
          </Button>
        </Card>
      ) : (
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Counter & Quick Info */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Thẻ <strong className="text-foreground">{safeIndex + 1}</strong> / {filteredCards.length}
              {sessionReviewed > 0 && ` · Đã ôn ${sessionReviewed} lượt trong phiên`}
            </span>
            <span className="hidden sm:inline">
              Phím <kbd className="rounded border border-border px-1.5 py-0.5">Space</kbd> để lật · Vuốt ngang trên điện thoại
            </span>
          </div>

          {/* 3D Flip Container */}
          <div
            className="perspective-1200 cursor-pointer select-none"
            onClick={() => setFlipped((f) => !f)}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div
              className={cn(
                'preserve-3d relative min-h-[340px] w-full transition-transform duration-500 ease-out sm:min-h-[380px]',
                flipped && 'rotate-y-180'
              )}
            >
              {/* FRONT FACE */}
              <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-soft dark:shadow-soft-dark sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="default">Chương {currentCard.chapterId}</Badge>
                    <Badge variant="outline">{CATEGORY_LABELS[currentCard.category]}</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">Mặt trước · Nhấn để lật</span>
                </div>

                <div className="my-auto py-6 text-center space-y-3">
                  <h2 className="text-xl font-bold leading-snug text-foreground sm:text-2xl">
                    {currentCard.front}
                  </h2>
                  {currentCard.frontHint && (
                    <p className="text-sm text-muted-foreground">
                      Gợi ý: {currentCard.frontHint}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <RotateCw className="h-3.5 w-3.5" />
                    Chạm thẻ hoặc bấm Space để xem đáp án
                  </span>
                  <span>PDF tr.{currentCard.sourcePage}</span>
                </div>
              </div>

              {/* BACK FACE */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-2xl border border-primary/35 bg-card p-6 shadow-soft dark:shadow-soft-dark sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="success">Đáp án & Định nghĩa</Badge>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPdfModal({
                        open: true,
                        page: currentCard.sourcePage,
                        title: `Flashcard Chương ${currentCard.chapterId}`,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Slide PDF tr.{currentCard.sourcePage}
                  </button>
                </div>

                <div className="my-auto space-y-3.5 overflow-y-auto py-3">
                  <p className="text-base font-bold leading-relaxed text-foreground sm:text-lg">
                    {currentCard.back}
                  </p>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {currentCard.explanation}
                  </p>
                  {currentCard.memoryTip && (
                    <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/[0.05] p-3 text-xs leading-relaxed">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <div>
                        <span className="font-semibold text-primary">Mẹo ghi nhớ: </span>
                        <span className="text-foreground">{currentCard.memoryTip}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-border pt-3 text-center text-xs text-muted-foreground">
                  Hãy đánh giá mức độ nhớ của bạn bên dưới để lên lịch ôn tiếp theo
                </div>
              </div>
            </div>
          </div>

          {/* SM-2 Rating Controls */}
          {flipped ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  {
                    rating: 'again',
                    label: 'Quên',
                    keyHint: '1',
                    cls: 'border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400',
                  },
                  {
                    rating: 'hard',
                    label: 'Khó',
                    keyHint: '2',
                    cls: 'border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400',
                  },
                  {
                    rating: 'good',
                    label: 'Nhớ',
                    keyHint: '3',
                    cls: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300',
                  },
                  {
                    rating: 'easy',
                    label: 'Dễ',
                    keyHint: '4',
                    cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400',
                  },
                ] as { rating: SM2Rating; label: string; keyHint: string; cls: string }[]
              ).map((item) => (
                <button
                  key={item.rating}
                  onClick={() => handleRate(item.rating)}
                  className={cn(
                    'flex flex-col items-center justify-center gap-0.5 rounded-2xl border px-3 py-3 font-semibold transition-all active:scale-[0.98]',
                    item.cls
                  )}
                >
                  <span className="text-sm">
                    {item.label}{' '}
                    <span className="text-[11px] opacity-60">({item.keyHint})</span>
                  </span>
                  <span className="text-[11px] font-normal opacity-85">
                    Ôn lại sau {formatNextIntervalLabel(currentProgress, item.rating)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setFlipped(false);
                  setIndex((i) => (i - 1 + filteredCards.length) % filteredCards.length);
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Thẻ trước
              </Button>
              <Button onClick={() => setFlipped(true)} className="px-6">
                Lật xem đáp án (Space)
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setFlipped(false);
                  setIndex((i) => (i + 1) % filteredCards.length);
                }}
              >
                Thẻ sau
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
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
