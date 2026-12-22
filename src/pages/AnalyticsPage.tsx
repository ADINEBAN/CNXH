import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  Flame,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ALL_FLASHCARDS,
  CHAPTERS,
  QUESTION_BY_ID,
  TOTAL_LESSONS,
  getQuestionsByChapter,
} from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import {
  BADGE_DEFINITIONS,
  calculateStreak,
  computeLevelFromXp,
  formatDuration,
  getTodayKey,
} from '@/utils/quizHelpers';
import { cn } from '@/utils/cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';

const BADGE_ICONS: Record<string, typeof Award> = {
  BookOpen,
  CheckCircle2,
  Target,
  Layers,
  FileCheck2,
  Award,
  Flame,
  ShieldCheck,
  GraduationCap,
};

export function AnalyticsPage() {
  const navigate = useNavigate();
  const {
    settings,
    completedLessons,
    questionStats,
    wrongAnswers,
    flashcardProgress,
    examHistory,
    dailyActivity,
    totalStudySeconds,
    xp,
  } = useStudyStore();

  const metrics = useMemo(() => {
    const totalAttempts = Object.values(questionStats).reduce((s, x) => s + x.attempts, 0);
    const totalCorrect = Object.values(questionStats).reduce((s, x) => s + x.correct, 0);
    const overallAcc = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    const totalFlashcardReviews = Object.values(flashcardProgress).reduce(
      (s, x) => s + x.totalReviews,
      0
    );
    const masteredWrongCount = Object.values(wrongAnswers).filter((w) => w.mastered).length;
    const streak = calculateStreak(dailyActivity);
    const levelInfo = computeLevelFromXp(xp);

    const chapterStats = CHAPTERS.map((ch) => {
      const doneSec = ch.sections.filter((s) => completedLessons.includes(s.id)).length;
      const lessonPct = Math.round((doneSec / Math.max(1, ch.sections.length)) * 100);
      const chQs = getQuestionsByChapter(ch.id);
      let att = 0;
      let cor = 0;
      for (const q of chQs) {
        const st = questionStats[q.id];
        if (st) {
          att += st.attempts;
          cor += st.correct;
        }
      }
      const accuracy = att > 0 ? Math.round((cor / att) * 100) : 0;
      const mastery = att > 0 ? Math.round(lessonPct * 0.4 + accuracy * 0.6) : Math.round(lessonPct * 0.4);
      return {
        chapterId: ch.id,
        label: `Ch.${ch.id}`,
        fullTitle: ch.shortTitle,
        attempts: att,
        accuracy,
        lessonPct,
        mastery,
      };
    });

    const attemptedChapters = chapterStats.filter((c) => c.attempts > 0);
    const strongest =
      attemptedChapters.length > 0
        ? [...attemptedChapters].sort((a, b) => b.accuracy - a.accuracy)[0]
        : null;
    const weakest =
      attemptedChapters.length > 0
        ? [...attemptedChapters].sort((a, b) => a.accuracy - b.accuracy)[0]
        : null;

    const examTrend = [...examHistory]
      .reverse()
      .slice(-12)
      .map((ex, i) => ({
        name: `Lần ${i + 1}`,
        score: ex.score10,
        date: new Date(ex.date).toLocaleDateString('vi-VN'),
      }));

    const frequentWrong = Object.values(wrongAnswers)
      .filter((w) => !w.mastered && Boolean(QUESTION_BY_ID[w.questionId]))
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .slice(0, 6);

    // GitHub-style heatmap for last 84 days (12 weeks)
    const today = new Date();
    const heatmapDays: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[] = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getTodayKey(d);
      const act = dailyActivity[key];
      const count =
        (act?.questionsAnswered ?? 0) +
        (act?.flashcardsReviewed ?? 0) +
        (act?.lessonsCompleted ?? 0) * 5;
      const level: 0 | 1 | 2 | 3 | 4 =
        count === 0 ? 0 : count < 8 ? 1 : count < 20 ? 2 : count < 40 ? 3 : 4;
      heatmapDays.push({ date: key, count, level });
    }

    const bestExamScore = examHistory.reduce((max, ex) => Math.max(max, ex.score10), 0);

    const unlockedBadges = new Set<string>();
    if (completedLessons.length >= 1) unlockedBadges.add('first-lesson');
    if (totalAttempts >= 20) unlockedBadges.add('quiz-20');
    if (totalAttempts >= 100) unlockedBadges.add('quiz-100');
    if (totalFlashcardReviews >= 25) unlockedBadges.add('flashcard-25');
    if (examHistory.length >= 1) unlockedBadges.add('first-exam');
    if (bestExamScore >= 8) unlockedBadges.add('exam-8plus');
    if (streak >= 3) unlockedBadges.add('streak-3');
    if (masteredWrongCount >= 3) unlockedBadges.add('master-wrong');
    if (completedLessons.length >= TOTAL_LESSONS) unlockedBadges.add('all-chapters');

    const todayKey = getTodayKey();
    const todayQuestions = dailyActivity[todayKey]?.questionsAnswered ?? 0;

    return {
      totalAttempts,
      overallAcc,
      streak,
      levelInfo,
      chapterStats,
      strongest,
      weakest,
      examTrend,
      frequentWrong,
      heatmapDays,
      unlockedBadges,
      todayQuestions,
    };
  }, [
    completedLessons,
    questionStats,
    wrongAnswers,
    flashcardProgress,
    examHistory,
    dailyActivity,
    xp,
  ]);

  const heatColors = [
    'bg-slate-200/80 dark:bg-slate-800',
    'bg-indigo-200 dark:bg-indigo-900/70',
    'bg-indigo-400 dark:bg-indigo-700',
    'bg-indigo-500 dark:bg-indigo-500',
    'bg-indigo-600 dark:bg-indigo-400',
  ];

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Thống kê học tập & Thành tích</h1>
        <p className="text-sm text-muted-foreground">
          Toàn bộ biểu đồ và huy hiệu được tính trực tiếp từ lịch sử học tập thực tế của bạn (không sử dụng số liệu mẫu).
        </p>
      </div>

      {/* Gamification & Overview Strip */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Cấp độ & Kinh nghiệm</span>
            <Sparkles className="h-4 w-4 text-primary" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold">Level {metrics.levelInfo.level}</span>
            <span className="text-sm font-semibold text-primary">{xp} XP</span>
          </div>
          <Progress value={metrics.levelInfo.levelProgress} className="h-2" />
          <p className="text-[11px] text-muted-foreground">
            Còn {Math.max(0, metrics.levelInfo.nextLevelMinXp - xp)} XP để lên Level{' '}
            {metrics.levelInfo.level + 1}
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Tổng thời gian & Streak</span>
            <Clock className="h-4 w-4 text-warning" />
          </div>
          <div className="text-2xl font-bold">{formatDuration(totalStudySeconds)}</div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Flame className="h-3.5 w-3.5 text-warning" />
            <span>Chuỗi học liên tiếp: <strong>{metrics.streak} ngày</strong></span>
          </div>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Tổng câu đã làm</span>
            <Target className="h-4 w-4 text-success" />
          </div>
          <div className="text-2xl font-bold">{metrics.totalAttempts}</div>
          <p className="text-xs text-muted-foreground">
            Tỷ lệ đúng chung:{' '}
            <strong>{metrics.totalAttempts > 0 ? `${metrics.overallAcc}%` : 'Chưa có'}</strong> · Hôm nay:{' '}
            {metrics.todayQuestions}/{settings.dailyQuestionGoal}
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Chương mạnh & yếu nhất</span>
            <TrendingUp className="h-4 w-4 text-secondary" />
          </div>
          {metrics.strongest ? (
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>
                  Mạnh nhất: <strong>Ch.{metrics.strongest.chapterId}</strong> ({metrics.strongest.accuracy}%)
                </span>
              </div>
              {metrics.weakest && (
                <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>
                    Yếu nhất: <strong>Ch.{metrics.weakest.chapterId}</strong> ({metrics.weakest.accuracy}%)
                  </span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground pt-1">
              Chưa có dữ liệu làm trắc nghiệm để xếp hạng chương mạnh / yếu.
            </p>
          )}
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Exam Score Over Time */}
        <Card className="p-5">
          <CardHeader className="p-0 pb-4">
            <CardTitle className="text-base">Điểm thi thử theo thời gian (Thang 10)</CardTitle>
          </CardHeader>
          {metrics.examTrend.length === 0 ? (
            <div className="flex h-[240px] flex-col items-center justify-center gap-2 text-center text-xs text-muted-foreground">
              <FileCheck2 className="h-9 w-9 opacity-30" />
              <p>Bạn chưa hoàn thành bài thi thử nào.</p>
              <Button size="sm" variant="subtle" onClick={() => navigate('/exam')}>
                Làm bài thi thử đầu tiên
              </Button>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={metrics.examTrend}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(val: number) => [`${val} / 10`, 'Điểm thi']}
                    contentStyle={{ borderRadius: '12px' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Per-Chapter Accuracy Bar Chart */}
        <Card className="p-5">
          <CardHeader className="p-0 pb-4">
            <CardTitle className="text-base">Tỷ lệ trả lời đúng theo 7 chương (%)</CardTitle>
          </CardHeader>
          {metrics.totalAttempts === 0 ? (
            <div className="flex h-[240px] flex-col items-center justify-center gap-2 text-center text-xs text-muted-foreground">
              <Target className="h-9 w-9 opacity-30" />
              <p>Chưa có dữ liệu trả lời câu hỏi theo chương.</p>
              <Button size="sm" variant="subtle" onClick={() => navigate('/practice')}>
                Bắt đầu luyện trắc nghiệm
              </Button>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.chapterStats}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(val: number) => [`${val}%`, 'Tỷ lệ đúng']}
                    contentStyle={{ borderRadius: '12px' }}
                  />
                  <Bar dataKey="accuracy" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Radar + GitHub Heatmap Row */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <CardHeader className="p-0 pb-3">
            <CardTitle className="text-base">Biểu đồ Radar mức độ nắm vững 7 chương</CardTitle>
            <p className="text-xs text-muted-foreground">
              Kết hợp tiến độ hoàn thành lý thuyết (40%) và độ chính xác trắc nghiệm (60%).
            </p>
          </CardHeader>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={metrics.chapterStats}>
                <PolarGrid strokeOpacity={0.25} />
                <PolarAngleAxis dataKey="label" tick={{ fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar
                  name="Mức độ nắm vững"
                  dataKey="mastery"
                  stroke="#6366F1"
                  fill="#6366F1"
                  fillOpacity={0.3}
                />
                <Tooltip formatter={(val: number) => [`${val}%`, 'Nắm vững']} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* GitHub-style Activity Heatmap */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <CardHeader className="p-0 pb-3">
              <CardTitle className="text-base">Lịch hoạt động học tập (12 tuần gần nhất)</CardTitle>
              <p className="text-xs text-muted-foreground">
                Mỗi ô thể hiện cường độ trả lời câu hỏi, lật flashcard và hoàn thành bài học trong ngày.
              </p>
            </CardHeader>
            <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto py-3">
              {metrics.heatmapDays.map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.count} hoạt động`}
                  className={cn(
                    'h-4 w-4 rounded-[4px] transition-transform hover:scale-125',
                    heatColors[day.level]
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
            <span>Ít hơn</span>
            <div className="flex items-center gap-1">
              {heatColors.map((cls, i) => (
                <span key={i} className={cn('h-3 w-3 rounded-[3px]', cls)} />
              ))}
            </div>
            <span>Nhiều hơn</span>
          </div>
        </Card>
      </div>

      {/* Frequently Missed Questions */}
      {metrics.frequentWrong.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Những câu thường xuyên trả lời sai</CardTitle>
            <Button size="sm" variant="outline" onClick={() => navigate('/wrong-answers')}>
              Ôn toàn bộ câu sai
            </Button>
          </div>
          <div className="grid gap-2.5 md:grid-cols-2">
            {metrics.frequentWrong.map((w) => {
              const q = QUESTION_BY_ID[w.questionId];
              if (!q) return null;
              return (
                <div
                  key={w.questionId}
                  className="rounded-xl border border-border bg-background/60 p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">Chương {w.chapterId}</Badge>
                    <Badge variant="destructive">Sai {w.wrongCount} lần</Badge>
                  </div>
                  <p className="font-medium text-foreground line-clamp-2">{q.question}</p>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Achievement Badges */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Huy hiệu thành tích</CardTitle>
            <p className="text-xs text-muted-foreground">
              Đã đạt {metrics.unlockedBadges.size} / {BADGE_DEFINITIONS.length} huy hiệu · Tổng Flashcard trong kho: {ALL_FLASHCARDS.length}
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BADGE_DEFINITIONS.map((b) => {
            const unlocked = metrics.unlockedBadges.has(b.id);
            const Icon = BADGE_ICONS[b.icon] ?? Award;
            return (
              <div
                key={b.id}
                className={cn(
                  'flex items-start gap-3 rounded-2xl border p-4 transition-all',
                  unlocked
                    ? 'border-primary/35 bg-primary/[0.05]'
                    : 'border-border bg-background/50 opacity-60'
                )}
              >
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                    unlocked
                      ? 'bg-primary text-white'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{b.title}</span>
                    {unlocked && <Badge variant="success">Đã mở</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{b.description}</p>
                  <p className="text-[11px] text-primary/80">{b.conditionText}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
