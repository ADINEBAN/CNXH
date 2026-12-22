import type { BadgeDefinition, DailyActivity, Difficulty, Question } from '@/types';

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildOptionOrders(
  questions: Question[],
  shouldShuffle: boolean
): Record<string, ('a' | 'b' | 'c' | 'd')[]> {
  const base: ('a' | 'b' | 'c' | 'd')[] = ['a', 'b', 'c', 'd'];
  const orders: Record<string, ('a' | 'b' | 'c' | 'd')[]> = {};
  for (const q of questions) {
    orders[q.id] = shouldShuffle ? shuffleArray(base) : [...base];
  }
  return orders;
}

/**
 * Chọn đề thi phân bổ hợp lý theo tỷ trọng các chương, không trùng lặp câu hỏi.
 */
export function generateBalancedQuestions(
  allQuestions: Question[],
  selectedChapterIds: number[],
  totalCount: number
): Question[] {
  const pool = allQuestions.filter((q) => selectedChapterIds.includes(q.chapterId));
  if (pool.length <= totalCount) {
    return shuffleArray(pool);
  }

  const byChapter = new Map<number, Question[]>();
  for (const chId of selectedChapterIds) {
    const chQs = shuffleArray(pool.filter((q) => q.chapterId === chId));
    if (chQs.length > 0) {
      byChapter.set(chId, chQs);
    }
  }

  const totalPoolSize = pool.length;
  const chosen: Question[] = [];
  const chosenIds = new Set<string>();

  // Phân bổ theo tỷ lệ số câu hiện có của từng chương
  const entries = Array.from(byChapter.entries());
  for (const [, chQs] of entries) {
    const proportional = Math.max(1, Math.round((chQs.length / totalPoolSize) * totalCount));
    const take = Math.min(proportional, chQs.length);
    for (let i = 0; i < take && chosen.length < totalCount; i++) {
      if (!chosenIds.has(chQs[i].id)) {
        chosen.push(chQs[i]);
        chosenIds.add(chQs[i].id);
      }
    }
  }

  // Bù phần còn thiếu nếu làm tròn thiếu
  if (chosen.length < totalCount) {
    const remaining = shuffleArray(pool.filter((q) => !chosenIds.has(q.id)));
    for (const q of remaining) {
      if (chosen.length >= totalCount) break;
      chosen.push(q);
      chosenIds.add(q.id);
    }
  }

  return shuffleArray(chosen.slice(0, totalCount));
}

export function gradeQuestions(
  questions: Question[],
  answers: Record<string, 'a' | 'b' | 'c' | 'd'>
) {
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  const chapterBreakdown: Record<number, { total: number; correct: number }> = {};

  for (const q of questions) {
    if (!chapterBreakdown[q.chapterId]) {
      chapterBreakdown[q.chapterId] = { total: 0, correct: 0 };
    }
    chapterBreakdown[q.chapterId].total += 1;

    const chosen = answers[q.id];
    if (!chosen) {
      unansweredCount += 1;
    } else if (chosen === q.correctAnswerId) {
      correctCount += 1;
      chapterBreakdown[q.chapterId].correct += 1;
    } else {
      wrongCount += 1;
    }
  }

  const total = questions.length;
  const score10 = total > 0 ? Number(((correctCount / total) * 10).toFixed(2)) : 0;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return {
    totalQuestions: total,
    correctCount,
    wrongCount,
    unansweredCount,
    score10,
    accuracy,
    chapterBreakdown,
  };
}

export function getTodayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateStreak(dailyActivity: Record<string, DailyActivity>): number {
  const activeDates = Object.values(dailyActivity)
    .filter(
      (d) =>
        d.questionsAnswered > 0 ||
        d.flashcardsReviewed > 0 ||
        d.lessonsCompleted > 0 ||
        d.studySeconds >= 60
    )
    .map((d) => d.date)
    .sort()
    .reverse();

  if (activeDates.length === 0) return 0;

  const activeSet = new Set(activeDates);
  const today = new Date();
  const todayKey = getTodayKey(today);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayKey = getTodayKey(yesterday);

  let cursor: Date;
  if (activeSet.has(todayKey)) {
    cursor = today;
  } else if (activeSet.has(yesterdayKey)) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (true) {
    const key = getTodayKey(cursor);
    if (activeSet.has(key)) {
      streak += 1;
      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeLevelFromXp(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const currentLevelMinXp = (level - 1) * (level - 1) * 50;
  const nextLevelMinXp = level * level * 50;
  const levelProgress =
    nextLevelMinXp > currentLevelMinXp
      ? Math.min(100, Math.round(((xp - currentLevelMinXp) / (nextLevelMinXp - currentLevelMinXp)) * 100))
      : 0;
  return {
    level,
    currentLevelMinXp,
    nextLevelMinXp,
    levelProgress,
  };
}

export function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0 phút';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return minutes > 0 ? `${hours}g ${minutes}p` : `${hours} giờ`;
  }
  return `${Math.max(1, minutes)} phút`;
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DIFFICULTY_META: Record<
  Difficulty,
  { label: string; shortLabel: string; colorClass: string }
> = {
  recognition: {
    label: 'Nhận biết',
    shortLabel: 'Nhận biết',
    colorClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  comprehension: {
    label: 'Thông hiểu',
    shortLabel: 'Thông hiểu',
    colorClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  },
  application: {
    label: 'Vận dụng',
    shortLabel: 'Vận dụng',
    colorClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  high_application: {
    label: 'Vận dụng cao',
    shortLabel: 'VD cao',
    colorClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  },
};

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-lesson',
    title: 'Khởi hành vững chắc',
    description: 'Hoàn thành bài học lý thuyết đầu tiên.',
    icon: 'BookOpen',
    conditionText: 'Hoàn thành ít nhất 1 mục lý thuyết',
  },
  {
    id: 'quiz-20',
    title: 'Nhịp độ ổn định',
    description: 'Trả lời từ 20 câu trắc nghiệm trở lên.',
    icon: 'CheckCircle2',
    conditionText: 'Luyện tập ít nhất 20 câu hỏi',
  },
  {
    id: 'quiz-100',
    title: 'Chinh phục 100 câu',
    description: 'Hoàn thành mốc 100 lượt làm câu hỏi trắc nghiệm.',
    icon: 'Target',
    conditionText: 'Luyện tập ít nhất 100 câu hỏi',
  },
  {
    id: 'flashcard-25',
    title: 'Trí nhớ bền bỉ',
    description: 'Ôn tập ít nhất 25 lượt Flashcard.',
    icon: 'Layers',
    conditionText: 'Ôn tập 25 lượt thẻ nhớ',
  },
  {
    id: 'first-exam',
    title: 'Bước vào phòng thi',
    description: 'Hoàn thành bài thi thử đầu tiên.',
    icon: 'FileCheck2',
    conditionText: 'Nộp 1 đề thi thử',
  },
  {
    id: 'exam-8plus',
    title: 'Điểm giỏi xuất sắc',
    description: 'Đạt từ 8.0/10 điểm trở lên trong một bài thi thử.',
    icon: 'Award',
    conditionText: 'Đạt ≥ 8.0 điểm ở chế độ Thi thử',
  },
  {
    id: 'streak-3',
    title: 'Chuỗi 3 ngày liên tiếp',
    description: 'Duy trì học tập đều đặn 3 ngày liên tục.',
    icon: 'Flame',
    conditionText: 'Đạt Streak 3 ngày',
  },
  {
    id: 'master-wrong',
    title: 'Vượt qua điểm yếu',
    description: 'Chuyển ít nhất 3 câu từng làm sai sang trạng thái Đã nắm vững.',
    icon: 'ShieldCheck',
    conditionText: 'Nắm vững 3 câu từng sai (đúng 3 lần liên tiếp)',
  },
  {
    id: 'all-chapters',
    title: 'Thông thạo 7 chương',
    description: 'Hoàn thành toàn bộ bài học lý thuyết của cả 7 chương.',
    icon: 'GraduationCap',
    conditionText: 'Hoàn thành 100% bài học 7 chương',
  },
];

export function splitNegativeHighlights(text: string): { text: string; highlight: boolean }[] {
  const regex = /(\bKHÔNG\b|\bSAI\b|\bNGOẠI TRỪ\b)/g;
  const parts = text.split(regex);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      highlight: part === 'KHÔNG' || part === 'SAI' || part === 'NGOẠI TRỪ',
    }));
}
