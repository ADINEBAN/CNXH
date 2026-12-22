import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  ListChecks,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import {
  ALL_FLASHCARDS,
  ALL_QUESTIONS,
  CHAPTERS,
  TOTAL_LESSONS,
  getQuestionsByChapter,
} from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import {
  buildOptionOrders,
  calculateStreak,
  computeLevelFromXp,
  formatDuration,
  generateBalancedQuestions,
  getTodayKey,
} from '@/utils/quizHelpers';
import { isCardDue } from '@/utils/sm2';
import { getChapterIcon } from '@/utils/chapterIcons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    settings,
    completedLessons,
    lastReadLesson,
    questionStats,
    flashcardProgress,
    dailyActivity,
    totalStudySeconds,
    xp,
    setActiveQuiz,
  } = useStudyStore();

  const stats = useMemo(() => {
    const completedSet = new Set(completedLessons);
    const completedChaptersCount = CHAPTERS.filter((ch) =>
      ch.sections.every((sec) => completedSet.has(sec.id))
    ).length;

    const totalAttempts = Object.values(questionStats).reduce((s, x) => s + x.attempts, 0);
    const totalCorrect = Object.values(questionStats).reduce((s, x) => s + x.correct, 0);
    const uniquePracticed = Object.keys(questionStats).length;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    const lessonPct =
      TOTAL_LESSONS > 0 ? Math.round((completedLessons.length / TOTAL_LESSONS) * 100) : 0;
    const quizPct =
      ALL_QUESTIONS.length > 0 ? Math.round((uniquePracticed / ALL_QUESTIONS.length) * 100) : 0;
    const overallProgress = Math.round(lessonPct * 0.5 + quizPct * 0.5);

    const streak = calculateStreak(dailyActivity);
    const dueFlashcards = ALL_FLASHCARDS.filter((fc) =>
      isCardDue(flashcardProgress[fc.id])
    ).length;

    const todayKey = getTodayKey();
    const today = dailyActivity[todayKey];
    const todayQuestions = today?.questionsAnswered ?? 0;
    const todayGoalPct = Math.min(
      100,
      Math.round((todayQuestions / Math.max(1, settings.dailyQuestionGoal)) * 100)
    );

    const chapterMetrics = CHAPTERS.map((ch) => {
      const doneSec = ch.sections.filter((sec) => completedSet.has(sec.id)).length;
      const chPct = Math.round((doneSec / Math.max(1, ch.sections.length)) * 100);
      const chQs = getQuestionsByChapter(ch.id);
      let chAttempts = 0;
      let chCorrect = 0;
      for (const q of chQs) {
        const st = questionStats[q.id];
        if (st) {
          chAttempts += st.attempts;
          chCorrect += st.correct;
        }
      }
      const chAccuracy = chAttempts > 0 ? Math.round((chCorrect / chAttempts) * 100) : null;
      const chErrorRate = chAttempts > 0 ? 100 - (chAccuracy ?? 0) : null;

      return {
        chapter: ch,
        doneSec,
        totalSec: ch.sections.length,
        totalQuestions: chQs.length,
        completionPct: chPct,
        attempts: chAttempts,
        accuracy: chAccuracy,
        errorRate: chErrorRate,
      };
    });

    const reviewRecommendations = chapterMetrics
      .filter((m) => m.attempts > 0 && (m.errorRate ?? 0) > 0)
      .sort((a, b) => (b.errorRate ?? 0) - (a.errorRate ?? 0))
      .slice(0, 3);

    return {
      completedChaptersCount,
      totalAttempts,
      uniquePracticed,
      accuracy,
      overallProgress,
      streak,
      dueFlashcards,
      todayQuestions,
      todayGoalPct,
      chapterMetrics,
      reviewRecommendations,
    };
  }, [
    completedLessons,
    questionStats,
    dailyActivity,
    flashcardProgress,
    settings.dailyQuestionGoal,
  ]);

  const levelInfo = computeLevelFromXp(xp);

  const daysUntilExam = useMemo(() => {
    if (!settings.examDate) return null;
    const target = new Date(`${settings.examDate}T00:00:00`);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000));
  }, [settings.examDate]);

  const handleQuick10 = () => {
    const selected = generateBalancedQuestions(
      ALL_QUESTIONS,
      CHAPTERS.map((c) => c.id),
      10
    );
    setActiveQuiz({
      id: `quick10-${Date.now()}`,
      mode: 'quick10',
      questionIds: selected.map((q) => q.id),
      optionOrders: buildOptionOrders(selected, true),
      answers: {},
      checkedIds: [],
      skippedIds: [],
      flaggedIds: [],
      currentIndex: 0,
      timeLimitSeconds: null,
      startedAt: Date.now(),
      endAt: null,
      configSummary: 'Luyện tập nhanh 10 câu (7 chương)',
    });
    navigate('/practice?autostart=1');
  };

  const handleContinueLesson = () => {
    if (lastReadLesson) {
      navigate(
        `/theory/${lastReadLesson.chapterId}?section=${encodeURIComponent(
          lastReadLesson.sectionId
        )}&mode=${lastReadLesson.mode}`
      );
      return;
    }
    navigate('/theory/1');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting & Quick Actions Hero */}
      <Card className="overflow-hidden border-border bg-card">
        <div className="flex flex-col justify-between gap-6 p-6 lg:flex-row lg:items-center">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">
                <Sparkles className="h-3 w-3" />
                Cấp độ {levelInfo.level} · {xp} XP
              </Badge>
              <Badge variant="outline">
                7 chương · {ALL_QUESTIONS.length} câu hỏi · {ALL_FLASHCARDS.length} flashcard
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Chào {settings.studentName || 'Azin'}, hôm nay bạn muốn học gì?
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Hệ thống ôn thi môn Chủ nghĩa xã hội khoa học bám sát trọn bộ 67 trang slide giảng viên.
              Học theo 3 chế độ, ghi nhớ dài lâu bằng Flashcard và luyện đề sát kiến thức gốc.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button onClick={handleContinueLesson} size="default">
                <Play className="h-4 w-4" />
                {lastReadLesson
                  ? `Tiếp tục Chương ${lastReadLesson.chapterId}`
                  : 'Bắt đầu học Chương 1'}
              </Button>
              <Button onClick={handleQuick10} variant="secondary" size="default">
                <ListChecks className="h-4 w-4" />
                Luyện tập nhanh 10 câu
              </Button>
              <Button onClick={() => navigate('/sprint')} variant="outline" size="default">
                <Zap className="h-4 w-4 text-warning" />
                Ôn thi nước rút
              </Button>
            </div>
          </div>

          {/* Right compact panel: Exam Countdown & Daily Goal */}
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-[360px] lg:flex-col">
            <div className="flex-1 rounded-2xl border border-border bg-background/70 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-primary" />
                  Mục tiêu hôm nay
                </span>
                <span className="font-semibold text-foreground">
                  {stats.todayQuestions}/{settings.dailyQuestionGoal} câu
                </span>
              </div>
              <Progress value={stats.todayGoalPct} className="mt-2.5 h-2" />
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{stats.todayGoalPct}% mục tiêu câu hỏi</span>
                <button
                  onClick={() => navigate('/settings')}
                  className="text-primary hover:underline"
                >
                  Chỉnh mục tiêu
                </button>
              </div>
            </div>

            <div className="flex-1 rounded-2xl border border-border bg-background/70 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5 text-secondary" />
                  Đếm ngược ngày thi
                </span>
                <button
                  onClick={() => navigate('/settings')}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  {settings.examDate ? 'Đổi ngày' : 'Thiết lập'}
                </button>
              </div>
              {daysUntilExam !== null ? (
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-foreground">
                    {daysUntilExam > 0
                      ? `Còn ${daysUntilExam} ngày`
                      : daysUntilExam === 0
                        ? 'Hôm nay thi!'
                        : 'Đã qua ngày thi'}
                  </span>
                  <span className="text-xs text-muted-foreground">({settings.examDate})</span>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Chưa đặt ngày thi. Thiết lập lịch thi để tự động đếm ngược và lên kế hoạch nước rút.
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Tổng tiến độ</span>
            <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats.overallProgress}%</div>
          <Progress value={stats.overallProgress} className="mt-2 h-1.5" />
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Chương hoàn thành</span>
            <BookOpen className="h-4 w-4 text-secondary" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats.completedChaptersCount}/7</div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {completedLessons.length}/{TOTAL_LESSONS} mục bài học
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Câu đã luyện</span>
            <ListChecks className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats.totalAttempts}</div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {stats.uniquePracticed}/{ALL_QUESTIONS.length} câu độc lập
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Tỷ lệ trả lời đúng</span>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {stats.totalAttempts > 0 ? `${stats.accuracy}%` : '—'}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {stats.totalAttempts > 0 ? 'Trên tổng lượt đã làm' : 'Chưa có dữ liệu làm bài'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Chuỗi học tập</span>
            <Flame className="h-4 w-4 text-warning" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats.streak} ngày</div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Tổng thời gian: {formatDuration(totalStudySeconds)}
          </p>
        </Card>

        <Card
          onClick={() => navigate('/flashcards?filter=due')}
          className="cursor-pointer p-4 transition-all hover:border-primary/40"
        >
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Flashcard hôm nay</span>
            <Layers className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats.dueFlashcards}</div>
          <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-primary">
            Ôn ngay <ArrowRight className="h-3 w-3" />
          </p>
        </Card>
      </div>

      {/* "Bạn cần ôn lại" Section — purely driven by real user data */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-warning" />
              Bạn cần ôn lại
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tự động đề xuất các chương có tỷ lệ trả lời sai cao nhất dựa trên kết quả làm bài thực tế của bạn.
            </p>
          </div>
          {stats.reviewRecommendations.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => navigate('/wrong-answers')}>
              Xem tất cả câu sai
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {stats.reviewRecommendations.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-background/60 p-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {stats.totalAttempts === 0
                    ? 'Chưa có dữ liệu lỗi sai để phân tích.'
                    : 'Tuyệt vời! Hiện tại bạn chưa có chương nào có tỷ lệ sai.'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stats.totalAttempts === 0
                    ? 'Hãy làm thử bài luyện tập nhanh 10 câu để hệ thống nhận diện ngay điểm yếu theo từng chương.'
                    : 'Tiếp tục duy trì phong độ bằng cách thử sức với một đề thi thử đầy đủ.'}
                </p>
              </div>
              <Button size="sm" variant="subtle" onClick={handleQuick10}>
                Luyện nhanh 10 câu
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {stats.reviewRecommendations.map((item) => {
                const Icon = getChapterIcon(item.chapter.icon);
                return (
                  <div
                    key={item.chapter.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: item.chapter.accentColor }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-muted-foreground">
                            {item.chapter.number}
                          </span>
                          <Badge variant="destructive">Sai {item.errorRate}%</Badge>
                        </div>
                        <h4 className="mt-0.5 text-sm font-semibold line-clamp-1">
                          {item.chapter.title}
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Đúng {item.accuracy}% sau {item.attempts} lượt trả lời
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => navigate(`/theory/${item.chapter.id}?mode=cram`)}
                      >
                        Ôn cấp tốc
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => navigate(`/practice?chapter=${item.chapter.id}`)}
                      >
                        Luyện lại
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 7 Chapters Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight">7 Chương giáo trình CNXHKH</h2>
            <p className="text-xs text-muted-foreground">
              Theo đúng cấu trúc 67 trang slide giảng dạy (Chương 1 đến Chương 7)
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/documents')}>
            <Clock className="h-3.5 w-3.5" />
            Xem slide gốc
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {stats.chapterMetrics.map((m) => {
            const Icon = getChapterIcon(m.chapter.icon);
            return (
              <Card
                key={m.chapter.id}
                className="group flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                        style={{ backgroundColor: m.chapter.accentColor }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {m.chapter.number} · Trang {m.chapter.pdfStartPage}–{m.chapter.pdfEndPage}
                        </span>
                        <h3 className="text-sm font-bold leading-snug text-foreground line-clamp-2">
                          {m.chapter.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                    {m.chapter.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="rounded-lg bg-muted px-2.5 py-1 font-medium text-foreground">
                      {m.totalSec} bài học
                    </span>
                    <span className="rounded-lg bg-muted px-2.5 py-1 font-medium text-foreground">
                      {m.totalQuestions} câu trắc nghiệm
                    </span>
                    <span className="rounded-lg bg-muted px-2.5 py-1 font-medium text-foreground">
                      Đúng: {m.accuracy !== null ? `${m.accuracy}%` : 'Chưa làm'}
                    </span>
                  </div>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Hoàn thành lý thuyết ({m.doneSec}/{m.totalSec})
                      </span>
                      <span className="font-semibold">{m.completionPct}%</span>
                    </div>
                    <Progress
                      value={m.completionPct}
                      color={m.chapter.accentColor}
                      className="h-1.5"
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2.5 border-t border-border pt-4">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/theory/${m.chapter.id}`)}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Học ngay
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate(`/practice?chapter=${m.chapter.id}`)}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    Luyện tập
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
