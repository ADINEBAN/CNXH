import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ActiveExamSession,
  ActiveQuizSession,
  DailyActivity,
  ExamAttemptRecord,
  FlashcardProgress,
  Question,
  SectionBookmark,
  SM2Rating,
  StudySettings,
  WrongAnswerRecord,
} from '@/types';
import { getTodayKey } from '@/utils/quizHelpers';
import { scheduleFlashcard } from '@/utils/sm2';

export interface QuestionStat {
  attempts: number;
  correct: number;
  lastAttemptAt: string;
  lastCorrect: boolean;
}

export interface StudyPersistedState {
  settings: StudySettings;
  completedLessons: string[]; // section.id
  lastReadLesson: { chapterId: number; sectionId: string; mode: 'full' | 'summary' | 'cram' } | null;
  readingScrollPositions: Record<string, number>; // `${chapterId}-${sectionId}` -> scrollY
  sectionBookmarks: SectionBookmark[];
  questionBookmarks: string[]; // question.id
  notes: Record<string, string>; // section.id -> note text

  questionStats: Record<string, QuestionStat>;
  wrongAnswers: Record<string, WrongAnswerRecord>;

  flashcardProgress: Record<string, FlashcardProgress>;
  examHistory: ExamAttemptRecord[];
  dailyActivity: Record<string, DailyActivity>;
  xp: number;
  totalStudySeconds: number;

  activeQuiz: ActiveQuizSession | null;
  activeExam: ActiveExamSession | null;
}

export interface StudyStore extends StudyPersistedState {
  focusMode: boolean;
  setFocusMode: (enabled: boolean) => void;
  toggleFocusMode: () => void;

  // Settings
  updateSettings: (partial: Partial<StudySettings>) => void;
  toggleTheme: () => void;

  // Theory / Lessons
  toggleLessonComplete: (sectionId: string) => void;
  setLastReadLesson: (chapterId: number, sectionId: string, mode: 'full' | 'summary' | 'cram') => void;
  saveScrollPosition: (key: string, y: number) => void;
  toggleSectionBookmark: (bookmark: Omit<SectionBookmark, 'createdAt'>) => void;
  removeSectionBookmark: (id: string) => void;
  saveNote: (sectionId: string, text: string) => void;

  // Question Bookmarks & Answering
  toggleQuestionBookmark: (questionId: string) => void;
  recordQuestionAnswer: (
    question: Question,
    selectedId: 'a' | 'b' | 'c' | 'd',
    isWrongReviewTurn?: boolean
  ) => void;

  // Active Quiz Session
  setActiveQuiz: (session: ActiveQuizSession | null) => void;
  updateActiveQuiz: (updater: (prev: ActiveQuizSession) => ActiveQuizSession) => void;

  // Active Exam Session & History
  setActiveExam: (session: ActiveExamSession | null) => void;
  updateActiveExam: (updater: (prev: ActiveExamSession) => ActiveExamSession) => void;
  recordExamAttempt: (attempt: ExamAttemptRecord, questions: Question[]) => void;

  // Flashcards
  reviewFlashcard: (cardId: string, rating: SM2Rating) => void;

  // Study Time
  addStudySeconds: (seconds: number) => void;

  // Data portability
  exportData: () => string;
  importData: (jsonString: string) => { ok: boolean; error?: string };
  resetAllProgress: () => void;
}

const DEFAULT_SETTINGS: StudySettings = {
  theme: 'light',
  fontSize: 16,
  sidebarCollapsed: false,
  dailyQuestionGoal: 20,
  dailyMinutesGoal: 30,
  examDate: null,
  studentName: 'Azin',
  autoNext: false,
};

const INITIAL_PERSISTED: StudyPersistedState = {
  settings: DEFAULT_SETTINGS,
  completedLessons: [],
  lastReadLesson: null,
  readingScrollPositions: {},
  sectionBookmarks: [],
  questionBookmarks: [],
  notes: {},
  questionStats: {},
  wrongAnswers: {},
  flashcardProgress: {},
  examHistory: [],
  dailyActivity: {},
  xp: 0,
  totalStudySeconds: 0,
  activeQuiz: null,
  activeExam: null,
};

function ensureDaily(
  dailyActivity: Record<string, DailyActivity>,
  todayKey: string
): DailyActivity {
  return (
    dailyActivity[todayKey] ?? {
      date: todayKey,
      questionsAnswered: 0,
      correctAnswers: 0,
      flashcardsReviewed: 0,
      lessonsCompleted: 0,
      studySeconds: 0,
    }
  );
}

export const useStudyStore = create<StudyStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_PERSISTED,
      focusMode: false,

      setFocusMode: (enabled) => set({ focusMode: enabled }),
      toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),

      updateSettings: (partial) =>
        set((s) => ({
          settings: { ...s.settings, ...partial },
        })),

      toggleTheme: () =>
        set((s) => ({
          settings: {
            ...s.settings,
            theme: s.settings.theme === 'dark' ? 'light' : 'dark',
          },
        })),

      toggleLessonComplete: (sectionId) =>
        set((s) => {
          const exists = s.completedLessons.includes(sectionId);
          const todayKey = getTodayKey();
          const today = ensureDaily(s.dailyActivity, todayKey);

          if (exists) {
            return {
              completedLessons: s.completedLessons.filter((id) => id !== sectionId),
            };
          }
          return {
            completedLessons: [...s.completedLessons, sectionId],
            xp: s.xp + 25,
            dailyActivity: {
              ...s.dailyActivity,
              [todayKey]: {
                ...today,
                lessonsCompleted: today.lessonsCompleted + 1,
              },
            },
          };
        }),

      setLastReadLesson: (chapterId, sectionId, mode) =>
        set({ lastReadLesson: { chapterId, sectionId, mode } }),

      saveScrollPosition: (key, y) =>
        set((s) => ({
          readingScrollPositions: {
            ...s.readingScrollPositions,
            [key]: y,
          },
        })),

      toggleSectionBookmark: (bookmark) =>
        set((s) => {
          const exists = s.sectionBookmarks.some((b) => b.id === bookmark.id);
          if (exists) {
            return {
              sectionBookmarks: s.sectionBookmarks.filter((b) => b.id !== bookmark.id),
            };
          }
          return {
            sectionBookmarks: [
              { ...bookmark, createdAt: new Date().toISOString() },
              ...s.sectionBookmarks,
            ],
          };
        }),

      removeSectionBookmark: (id) =>
        set((s) => ({
          sectionBookmarks: s.sectionBookmarks.filter((b) => b.id !== id),
        })),

      saveNote: (sectionId, text) =>
        set((s) => {
          const next = { ...s.notes };
          if (text.trim().length === 0) {
            delete next[sectionId];
          } else {
            next[sectionId] = text;
          }
          return { notes: next };
        }),

      toggleQuestionBookmark: (questionId) =>
        set((s) => {
          const exists = s.questionBookmarks.includes(questionId);
          return {
            questionBookmarks: exists
              ? s.questionBookmarks.filter((id) => id !== questionId)
              : [questionId, ...s.questionBookmarks],
          };
        }),

      recordQuestionAnswer: (question, selectedId, _isWrongReviewTurn = false) =>
        set((s) => {
          const nowIso = new Date().toISOString();
          const todayKey = getTodayKey();
          const today = ensureDaily(s.dailyActivity, todayKey);
          const isCorrect = selectedId === question.correctAnswerId;

          const prevStat = s.questionStats[question.id];
          const nextStat: QuestionStat = {
            attempts: (prevStat?.attempts ?? 0) + 1,
            correct: (prevStat?.correct ?? 0) + (isCorrect ? 1 : 0),
            lastAttemptAt: nowIso,
            lastCorrect: isCorrect,
          };

          const nextWrong = { ...s.wrongAnswers };
          const existingWrong = nextWrong[question.id];

          if (!isCorrect) {
            nextWrong[question.id] = {
              questionId: question.id,
              chapterId: question.chapterId,
              totalAttempts: (existingWrong?.totalAttempts ?? 0) + 1,
              wrongCount: (existingWrong?.wrongCount ?? 0) + 1,
              consecutiveCorrect: 0,
              lastSelectedId: selectedId,
              correctAnswerId: question.correctAnswerId,
              lastAttemptAt: nowIso,
              mastered: false,
            };
          } else if (existingWrong) {
            const nextConsecutive = existingWrong.consecutiveCorrect + 1;
            nextWrong[question.id] = {
              ...existingWrong,
              totalAttempts: existingWrong.totalAttempts + 1,
              consecutiveCorrect: nextConsecutive,
              lastSelectedId: selectedId,
              lastAttemptAt: nowIso,
              mastered: nextConsecutive >= 3,
            };
          }

          return {
            questionStats: {
              ...s.questionStats,
              [question.id]: nextStat,
            },
            wrongAnswers: nextWrong,
            xp: s.xp + (isCorrect ? 10 : 3),
            dailyActivity: {
              ...s.dailyActivity,
              [todayKey]: {
                ...today,
                questionsAnswered: today.questionsAnswered + 1,
                correctAnswers: today.correctAnswers + (isCorrect ? 1 : 0),
              },
            },
          };
        }),

      setActiveQuiz: (session) => set({ activeQuiz: session }),

      updateActiveQuiz: (updater) =>
        set((s) => (s.activeQuiz ? { activeQuiz: updater(s.activeQuiz) } : {})),

      setActiveExam: (session) => set({ activeExam: session }),

      updateActiveExam: (updater) =>
        set((s) => (s.activeExam ? { activeExam: updater(s.activeExam) } : {})),

      recordExamAttempt: (attempt, questions) =>
        set((s) => {
          const nowIso = new Date().toISOString();
          const todayKey = getTodayKey();
          const today = ensureDaily(s.dailyActivity, todayKey);

          const nextStats = { ...s.questionStats };
          const nextWrong = { ...s.wrongAnswers };
          let answeredNow = 0;
          let correctNow = 0;

          for (const q of questions) {
            const chosen = attempt.answers[q.id];
            if (!chosen) continue;
            answeredNow += 1;
            const isCorrect = chosen === q.correctAnswerId;
            if (isCorrect) correctNow += 1;

            const prevStat = nextStats[q.id];
            nextStats[q.id] = {
              attempts: (prevStat?.attempts ?? 0) + 1,
              correct: (prevStat?.correct ?? 0) + (isCorrect ? 1 : 0),
              lastAttemptAt: nowIso,
              lastCorrect: isCorrect,
            };

            const existingWrong = nextWrong[q.id];
            if (!isCorrect) {
              nextWrong[q.id] = {
                questionId: q.id,
                chapterId: q.chapterId,
                totalAttempts: (existingWrong?.totalAttempts ?? 0) + 1,
                wrongCount: (existingWrong?.wrongCount ?? 0) + 1,
                consecutiveCorrect: 0,
                lastSelectedId: chosen,
                correctAnswerId: q.correctAnswerId,
                lastAttemptAt: nowIso,
                mastered: false,
              };
            } else if (existingWrong) {
              const nextConsecutive = existingWrong.consecutiveCorrect + 1;
              nextWrong[q.id] = {
                ...existingWrong,
                totalAttempts: existingWrong.totalAttempts + 1,
                consecutiveCorrect: nextConsecutive,
                lastSelectedId: chosen,
                lastAttemptAt: nowIso,
                mastered: nextConsecutive >= 3,
              };
            }
          }

          const examBonusXp = 40 + correctNow * 8;

          return {
            examHistory: [attempt, ...s.examHistory].slice(0, 50),
            questionStats: nextStats,
            wrongAnswers: nextWrong,
            xp: s.xp + examBonusXp,
            dailyActivity: {
              ...s.dailyActivity,
              [todayKey]: {
                ...today,
                questionsAnswered: today.questionsAnswered + answeredNow,
                correctAnswers: today.correctAnswers + correctNow,
              },
            },
          };
        }),

      reviewFlashcard: (cardId, rating) =>
        set((s) => {
          const prev = s.flashcardProgress[cardId];
          const updated = scheduleFlashcard(prev, cardId, rating);
          const todayKey = getTodayKey();
          const today = ensureDaily(s.dailyActivity, todayKey);
          const xpGain = rating === 'again' ? 2 : rating === 'hard' ? 4 : rating === 'good' ? 6 : 8;

          return {
            flashcardProgress: {
              ...s.flashcardProgress,
              [cardId]: updated,
            },
            xp: s.xp + xpGain,
            dailyActivity: {
              ...s.dailyActivity,
              [todayKey]: {
                ...today,
                flashcardsReviewed: today.flashcardsReviewed + 1,
              },
            },
          };
        }),

      addStudySeconds: (seconds) =>
        set((s) => {
          if (seconds <= 0) return {};
          const todayKey = getTodayKey();
          const today = ensureDaily(s.dailyActivity, todayKey);
          return {
            totalStudySeconds: s.totalStudySeconds + seconds,
            dailyActivity: {
              ...s.dailyActivity,
              [todayKey]: {
                ...today,
                studySeconds: today.studySeconds + seconds,
              },
            },
          };
        }),

      exportData: () => {
        const s = get();
        const payload = {
          app: 'CNXHKH Study',
          version: 1,
          exportedAt: new Date().toISOString(),
          data: {
            settings: s.settings,
            completedLessons: s.completedLessons,
            lastReadLesson: s.lastReadLesson,
            readingScrollPositions: s.readingScrollPositions,
            sectionBookmarks: s.sectionBookmarks,
            questionBookmarks: s.questionBookmarks,
            notes: s.notes,
            questionStats: s.questionStats,
            wrongAnswers: s.wrongAnswers,
            flashcardProgress: s.flashcardProgress,
            examHistory: s.examHistory,
            dailyActivity: s.dailyActivity,
            xp: s.xp,
            totalStudySeconds: s.totalStudySeconds,
          },
        };
        return JSON.stringify(payload, null, 2);
      },

      importData: (jsonString) => {
        try {
          const parsed = JSON.parse(jsonString);
          const payload = parsed?.data ?? parsed;
          if (!payload || typeof payload !== 'object') {
            return { ok: false, error: 'Định dạng tệp JSON không hợp lệ.' };
          }
          set({
            settings: { ...DEFAULT_SETTINGS, ...(payload.settings ?? {}) },
            completedLessons: Array.isArray(payload.completedLessons) ? payload.completedLessons : [],
            lastReadLesson: payload.lastReadLesson ?? null,
            readingScrollPositions: payload.readingScrollPositions ?? {},
            sectionBookmarks: Array.isArray(payload.sectionBookmarks) ? payload.sectionBookmarks : [],
            questionBookmarks: Array.isArray(payload.questionBookmarks) ? payload.questionBookmarks : [],
            notes: payload.notes ?? {},
            questionStats: payload.questionStats ?? {},
            wrongAnswers: payload.wrongAnswers ?? {},
            flashcardProgress: payload.flashcardProgress ?? {},
            examHistory: Array.isArray(payload.examHistory) ? payload.examHistory : [],
            dailyActivity: payload.dailyActivity ?? {},
            xp: typeof payload.xp === 'number' ? payload.xp : 0,
            totalStudySeconds: typeof payload.totalStudySeconds === 'number' ? payload.totalStudySeconds : 0,
            activeQuiz: null,
            activeExam: null,
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'Không thể đọc tệp JSON. Vui lòng kiểm tra lại tệp sao lưu.' };
        }
      },

      resetAllProgress: () =>
        set((s) => ({
          ...INITIAL_PERSISTED,
          settings: {
            ...DEFAULT_SETTINGS,
            theme: s.settings.theme,
            studentName: s.settings.studentName,
          },
        })),
    }),
    {
      name: 'cnxhkh-study-v1',
      partialize: (state) => ({
        settings: state.settings,
        completedLessons: state.completedLessons,
        lastReadLesson: state.lastReadLesson,
        readingScrollPositions: state.readingScrollPositions,
        sectionBookmarks: state.sectionBookmarks,
        questionBookmarks: state.questionBookmarks,
        notes: state.notes,
        questionStats: state.questionStats,
        wrongAnswers: state.wrongAnswers,
        flashcardProgress: state.flashcardProgress,
        examHistory: state.examHistory,
        dailyActivity: state.dailyActivity,
        xp: state.xp,
        totalStudySeconds: state.totalStudySeconds,
        activeQuiz: state.activeQuiz,
        activeExam: state.activeExam,
      }),
    }
  )
);
