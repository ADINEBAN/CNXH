import type { FlashcardProgress, SM2Rating } from '@/types';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Thuật toán Spaced Repetition (biến thể SM-2) lên lịch ôn tập Flashcard.
 * - again (Quên): ôn lại sau 10 phút, reset repetitions = 0
 * - hard (Khó): ôn lại sau 1 ngày (hoặc 1.2x interval)
 * - good (Nhớ): 1 ngày -> 6 ngày -> interval * easeFactor
 * - easy (Dễ): 4 ngày -> interval * easeFactor * 1.3
 */
export function scheduleFlashcard(
  prev: FlashcardProgress | undefined,
  cardId: string,
  rating: SM2Rating,
  now: Date = new Date()
): FlashcardProgress {
  const prevReps = prev?.repetitions ?? 0;
  const prevInterval = prev?.intervalDays ?? 0;
  const prevEase = prev?.easeFactor ?? 2.5;
  const totalReviews = (prev?.totalReviews ?? 0) + 1;

  let repetitions = prevReps;
  let intervalDays = prevInterval;
  let easeFactor = prevEase;
  let dueTimeMs = now.getTime();

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, prevEase - 0.2);
    dueTimeMs = now.getTime() + 10 * 60 * 1000; // 10 phút sau ôn lại
  } else if (rating === 'hard') {
    repetitions = Math.max(1, prevReps);
    intervalDays = prevInterval <= 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.2));
    easeFactor = Math.max(1.3, prevEase - 0.15);
    dueTimeMs = now.getTime() + intervalDays * DAY_MS;
  } else if (rating === 'good') {
    repetitions = prevReps + 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(prevInterval * prevEase));
    }
    dueTimeMs = now.getTime() + intervalDays * DAY_MS;
  } else {
    // easy
    repetitions = prevReps + 1;
    if (repetitions === 1) {
      intervalDays = 4;
    } else if (repetitions === 2) {
      intervalDays = 10;
    } else {
      intervalDays = Math.max(2, Math.round(prevInterval * prevEase * 1.3));
    }
    easeFactor = Math.min(3.0, prevEase + 0.15);
    dueTimeMs = now.getTime() + intervalDays * DAY_MS;
  }

  return {
    cardId,
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    dueDate: new Date(dueTimeMs).toISOString(),
    lastReviewedAt: now.toISOString(),
    lastRating: rating,
    totalReviews,
  };
}

export function isCardDue(progress: FlashcardProgress | undefined, now: Date = new Date()): boolean {
  if (!progress) return true;
  return new Date(progress.dueDate).getTime() <= now.getTime();
}

export function isCardMastered(progress: FlashcardProgress | undefined): boolean {
  if (!progress) return false;
  return progress.repetitions >= 2 && progress.intervalDays >= 4 && progress.lastRating !== 'again';
}

export function formatNextIntervalLabel(prev: FlashcardProgress | undefined, rating: SM2Rating): string {
  const simulated = scheduleFlashcard(prev, 'preview', rating);
  if (simulated.intervalDays === 0) return '10 phút';
  if (simulated.intervalDays === 1) return '1 ngày';
  if (simulated.intervalDays < 30) return `${simulated.intervalDays} ngày`;
  const months = Math.round(simulated.intervalDays / 30);
  return `${months} tháng`;
}
