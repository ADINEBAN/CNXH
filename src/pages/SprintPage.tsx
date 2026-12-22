import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Layers,
  ListChecks,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  ALL_FLASHCARDS,
  ALL_QUESTIONS,
  CHAPTERS,
  QUESTION_BY_ID,
  getQuestionsByChapter,
} from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import { buildOptionOrders, generateBalancedQuestions } from '@/utils/quizHelpers';
import { isCardMastered } from '@/utils/sm2';
import { cn } from '@/utils/cn';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

type SprintDurationId = '30m' | '1h' | '2h' | '1d' | '3d' | '7d';

const DURATION_OPTIONS: { id: SprintDurationId; label: string; totalMinutes: number; subtitle: string }[] = [
  { id: '30m', label: '30 phút', totalMinutes: 30, subtitle: 'Chốt gấp điểm yếu & câu sai' },
  { id: '1h', label: '1 giờ', totalMinutes: 60, subtitle: 'Ôn cấp tốc 2 chương yếu + đề ngắn' },
  { id: '2h', label: '2 giờ', totalMinutes: 120, subtitle: 'Tổng rà soát lý thuyết, thẻ nhớ & luyện đề' },
  { id: '1d', label: '1 ngày', totalMinutes: 300, subtitle: 'Phủ 7 chương + 2 đề thi thử chuẩn' },
  { id: '3d', label: '3 ngày', totalMinutes: 540, subtitle: 'Học sâu từng cụm chương & tối ưu điểm' },
  { id: '7d', label: '7 ngày', totalMinutes: 840, subtitle: 'Lộ trình 1 chương/ngày + tổng duyệt' },
];

interface SprintSessionBlock {
  id: string;
  phase: string;
  durationMinutes: number;
  kind: 'theory' | 'flashcard' | 'quiz' | 'exam';
  title: string;
  reason: string;
  actionLabel: string;
  onAction: () => void;
}

export function SprintPage() {
  const navigate = useNavigate();
  const {
    completedLessons,
    questionStats,
    wrongAnswers,
    flashcardProgress,
    setActiveQuiz,
  } = useStudyStore();

  const [selectedDuration, setSelectedDuration] = useState<SprintDurationId>('1h');

  const analysis = useMemo(() => {
    const completedSet = new Set(completedLessons);
    const chapterPriority = CHAPTERS.map((ch) => {
      const doneCount = ch.sections.filter((s) => completedSet.has(s.id)).length;
      const unlearnedRatio = 1 - doneCount / Math.max(1, ch.sections.length);
      const chQs = getQuestionsByChapter(ch.id);
      let attempts = 0;
      let wrong = 0;
      for (const q of chQs) {
        const st = questionStats[q.id];
        if (st) {
          attempts += st.attempts;
          wrong += st.attempts - st.correct;
        }
      }
      const errorRate = attempts > 0 ? wrong / attempts : 0;
      // Higher priority score = needs more urgent review
      const priorityScore = errorRate * 60 + unlearnedRatio * 40;
      return {
        chapter: ch,
        unlearnedRatio,
        errorRate: Math.round(errorRate * 100),
        attempts,
        priorityScore,
      };
    }).sort((a, b) => b.priorityScore - a.priorityScore);

    const activeWrongQs = Object.values(wrongAnswers)
      .filter((w) => !w.mastered && Boolean(QUESTION_BY_ID[w.questionId]))
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .map((w) => QUESTION_BY_ID[w.questionId]);

    const unmasteredCards = ALL_FLASHCARDS.filter(
      (fc) => !isCardMastered(flashcardProgress[fc.id])
    );

    return {
      chapterPriority,
      activeWrongQs,
      unmasteredCards,
    };
  }, [completedLessons, questionStats, wrongAnswers, flashcardProgress]);

  const launchTargetedQuiz = (chapterIds: number[], count: number, label: string, preferWrong = false) => {
    let qs = preferWrong && analysis.activeWrongQs.length > 0
      ? analysis.activeWrongQs.slice(0, count)
      : generateBalancedQuestions(ALL_QUESTIONS, chapterIds, count);

    if (preferWrong && qs.length < count) {
      const ids = new Set(qs.map((q) => q.id));
      const extra = generateBalancedQuestions(
        ALL_QUESTIONS.filter((q) => !ids.has(q.id)),
        chapterIds,
        count - qs.length
      );
      qs = [...qs, ...extra];
    }

    setActiveQuiz({
      id: `sprint-${Date.now()}`,
      mode: 'sprint',
      questionIds: qs.map((q) => q.id),
      optionOrders: buildOptionOrders(qs, true),
      answers: {},
      checkedIds: [],
      skippedIds: [],
      flaggedIds: [],
      currentIndex: 0,
      timeLimitSeconds: null,
      startedAt: Date.now(),
      endAt: null,
      configSummary: label,
    });
    navigate('/practice?autostart=1');
  };

  const plan: SprintSessionBlock[] = useMemo(() => {
    const top1 = analysis.chapterPriority[0];
    const top2 = analysis.chapterPriority[1];
    const top3 = analysis.chapterPriority[2];
    const wrongCount = analysis.activeWrongQs.length;
    const unmasteredCount = analysis.unmasteredCards.length;

    const topReason = (item: typeof top1) =>
      item.attempts > 0 && item.errorRate > 0
        ? `Tỷ lệ sai hiện tại ${item.errorRate}% (${item.chapter.number})`
        : item.unlearnedRatio > 0
          ? `Chưa hoàn thành ${Math.round(item.unlearnedRatio * 100)}% bài học lý thuyết`
          : `Ôn củng cố trọng tâm ${item.chapter.number}`;

    if (selectedDuration === '30m') {
      return [
        {
          id: 's30-1',
          phase: 'Phiên 1 · 0–10 phút',
          durationMinutes: 10,
          kind: 'theory',
          title: `Đọc Ôn thi cấp tốc ${top1.chapter.number}: ${top1.chapter.shortTitle}`,
          reason: topReason(top1),
          actionLabel: 'Mở Ôn cấp tốc',
          onAction: () => navigate(`/theory/${top1.chapter.id}?mode=cram`),
        },
        {
          id: 's30-2',
          phase: 'Phiên 2 · 10–18 phút',
          durationMinutes: 8,
          kind: 'flashcard',
          title: `Lật nhanh 15 Flashcard chưa thuộc (${unmasteredCount} thẻ tồn)`,
          reason: 'Khắc sâu khái niệm, con số và mốc thời gian quan trọng.',
          actionLabel: 'Học Flashcard',
          onAction: () => navigate('/flashcards?filter=unmastered'),
        },
        {
          id: 's30-3',
          phase: 'Phiên 3 · 18–30 phút',
          durationMinutes: 12,
          kind: 'quiz',
          title:
            wrongCount > 0
              ? `Xử lý ngay ${Math.min(15, wrongCount)} câu từng làm sai`
              : `Luyện tốc độ 15 câu trọng tâm ${top1.chapter.number} & ${top2.chapter.number}`,
          reason:
            wrongCount > 0
              ? 'Ưu tiên triệt tiêu lỗi sai lặp lại trước khi vào phòng thi.'
              : 'Kiểm tra phản xạ trắc nghiệm các chương ưu tiên cao nhất.',
          actionLabel: 'Luyện ngay 15 câu',
          onAction: () =>
            launchTargetedQuiz(
              [top1.chapter.id, top2.chapter.id],
              15,
              'Nước rút 30 phút: 15 câu trọng tâm',
              wrongCount > 0
            ),
        },
      ];
    }

    if (selectedDuration === '1h') {
      return [
        {
          id: 's1h-1',
          phase: 'Phiên 1 · 15 phút',
          durationMinutes: 15,
          kind: 'theory',
          title: `Ôn cấp tốc ${top1.chapter.number} & ${top2.chapter.number}`,
          reason: `${topReason(top1)} · Ưu tiên tiếp theo: ${top2.chapter.number}`,
          actionLabel: `Vào ${top1.chapter.number}`,
          onAction: () => navigate(`/theory/${top1.chapter.id}?mode=cram`),
        },
        {
          id: 's1h-2',
          phase: 'Phiên 2 · 15 phút',
          durationMinutes: 15,
          kind: 'flashcard',
          title: `Ôn tập Flashcard đến hạn & chưa thuộc (${top1.chapter.number})`,
          reason: `Còn ${unmasteredCount} thẻ chưa nắm vững trên toàn bộ 7 chương.`,
          actionLabel: 'Luyện Flashcard',
          onAction: () => navigate(`/flashcards?chapter=${top1.chapter.id}&filter=unmastered`),
        },
        {
          id: 's1h-3',
          phase: 'Phiên 3 · 30 phút',
          durationMinutes: 30,
          kind: 'quiz',
          title: 'Luyện 30 câu tổng hợp (ưu tiên câu sai + chương yếu)',
          reason: 'Rèn tốc độ đọc đề và loại trừ đáp án nhiễu có giải thích ngay.',
          actionLabel: 'Bắt đầu 30 câu',
          onAction: () =>
            launchTargetedQuiz(
              [top1.chapter.id, top2.chapter.id, top3.chapter.id],
              30,
              'Nước rút 1 giờ: 30 câu ưu tiên',
              wrongCount > 0
            ),
        },
      ];
    }

    if (selectedDuration === '2h') {
      return [
        {
          id: 's2h-1',
          phase: 'Phiên 1 · 30 phút',
          durationMinutes: 30,
          kind: 'theory',
          title: `Đọc nhanh tóm tắt 3 chương ưu tiên: Ch.${top1.chapter.id}, Ch.${top2.chapter.id}, Ch.${top3.chapter.id}`,
          reason: 'Nắm trọn định nghĩa, mốc thời gian và bảng phân biệt khái niệm dễ nhầm.',
          actionLabel: 'Mở Học tóm tắt',
          onAction: () => navigate(`/theory/${top1.chapter.id}?mode=summary`),
        },
        {
          id: 's2h-2',
          phase: 'Phiên 2 · 20 phút',
          durationMinutes: 20,
          kind: 'flashcard',
          title: 'Quét 35 Flashcard chưa thuộc trải đều 7 chương',
          reason: `Hiện còn ${unmasteredCount} thẻ cần củng cố bằng Spaced Repetition.`,
          actionLabel: 'Mở Flashcard',
          onAction: () => navigate('/flashcards?filter=unmastered'),
        },
        {
          id: 's2h-3',
          phase: 'Phiên 3 · 25 phút',
          durationMinutes: 25,
          kind: 'quiz',
          title:
            wrongCount > 0
              ? `Ôn triệt để ${Math.min(25, wrongCount)} câu từng làm sai`
              : 'Luyện tập 25 câu mức Thông hiểu & Vận dụng',
          reason: 'Củng cố các điểm hổng kiến thức trước khi làm đề bấm giờ.',
          actionLabel: 'Luyện ngay',
          onAction: () =>
            launchTargetedQuiz(
              CHAPTERS.map((c) => c.id),
              25,
              'Nước rút 2 giờ: Chốt lỗ hổng',
              wrongCount > 0
            ),
        },
        {
          id: 's2h-4',
          phase: 'Phiên 4 · 45 phút',
          durationMinutes: 45,
          kind: 'exam',
          title: 'Làm 1 đề Thi thử chuẩn 40 câu / 45 phút',
          reason: 'Kiểm định năng lực thực tế trên thang 10 trước khi kết thúc buổi học.',
          actionLabel: 'Vào phòng thi thử',
          onAction: () => navigate('/exam'),
        },
      ];
    }

    if (selectedDuration === '1d') {
      return [
        {
          id: 's1d-1',
          phase: 'Buổi sáng · 90 phút',
          durationMinutes: 90,
          kind: 'theory',
          title: 'Ôn cấp tốc + Sơ đồ tư duy Chương 1, 2, 3, 4',
          reason: '4 chương chiếm tỷ trọng câu hỏi lớn nhất (245/400 câu hỏi trong ngân hàng).',
          actionLabel: 'Học từ Chương 1',
          onAction: () => navigate('/theory/1?mode=cram'),
        },
        {
          id: 's1d-2',
          phase: 'Buổi chiều · 90 phút',
          durationMinutes: 90,
          kind: 'theory',
          title: 'Ôn cấp tốc Chương 5, 6, 7 & quét Flashcard',
          reason: 'Hoàn tất 155 câu kiến thức về Cơ cấu XH, Dân tộc – Tôn giáo và Gia đình.',
          actionLabel: 'Học từ Chương 5',
          onAction: () => navigate('/theory/5?mode=cram'),
        },
        {
          id: 's1d-3',
          phase: 'Buổi tối (Phần 1) · 60 phút',
          durationMinutes: 60,
          kind: 'quiz',
          title: 'Tổng luyện 50 câu ưu tiên chương yếu & câu từng sai',
          reason: `Tập trung vào ${top1.chapter.number} (${topReason(top1)}) và danh sách câu sai.`,
          actionLabel: 'Luyện 50 câu',
          onAction: () =>
            launchTargetedQuiz(
              CHAPTERS.map((c) => c.id),
              50,
              'Nước rút 1 ngày: 50 câu tổng hợp',
              wrongCount > 0
            ),
        },
        {
          id: 's1d-4',
          phase: 'Buổi tối (Phần 2) · 60 phút',
          durationMinutes: 60,
          kind: 'exam',
          title: 'Thi thử 50 câu / 60 phút và phân tích bảng điểm',
          reason: 'Đánh giá tổng thể cả 7 chương trước ngày thi.',
          actionLabel: 'Thi thử ngay',
          onAction: () => navigate('/exam'),
        },
      ];
    }

    if (selectedDuration === '3d') {
      return [
        {
          id: 's3d-1',
          phase: 'Ngày 1 · 180 phút',
          durationMinutes: 180,
          kind: 'theory',
          title: 'Chinh phục Chương 1, 2, 3 (Học đầy đủ + Flashcard + 60 câu)',
          reason: 'Nắm vững nền tảng CNXHKH, Sứ mệnh lịch sử GCCN và Thời kỳ quá độ.',
          actionLabel: 'Bắt đầu Ngày 1',
          onAction: () => navigate('/theory/1?mode=full'),
        },
        {
          id: 's3d-2',
          phase: 'Ngày 2 · 180 phút',
          durationMinutes: 180,
          kind: 'theory',
          title: 'Chinh phục Chương 4, 5, 6, 7 (Học tóm tắt + Sơ đồ tư duy + 80 câu)',
          reason: 'Bao phủ trọn vẹn Dân chủ – Nhà nước, Liên minh giai cấp, Dân tộc – Tôn giáo và Gia đình.',
          actionLabel: 'Bắt đầu Ngày 2',
          onAction: () => navigate('/theory/4?mode=summary'),
        },
        {
          id: 's3d-3',
          phase: 'Ngày 3 · 180 phút',
          durationMinutes: 180,
          kind: 'exam',
          title: 'Xóa sạch câu sai + Làm 2 đề Thi thử 50 câu / 60 phút',
          reason: 'Ôn Spaced Repetition toàn bộ thẻ đến hạn và nâng điểm thi ổn định ≥ 8.5.',
          actionLabel: 'Vào Thi thử',
          onAction: () => navigate('/exam'),
        },
      ];
    }

    // 7d
    return [
      ...CHAPTERS.slice(0, 6).map((ch, idx) => ({
        id: `s7d-${ch.id}`,
        phase: `Ngày ${idx + 1} · 110 phút`,
        durationMinutes: 110,
        kind: 'theory' as const,
        title: `Chuyên sâu ${ch.number}: ${ch.shortTitle}`,
        reason: `Đọc kỹ lý thuyết (${ch.sections.length} mục) → Lật Flashcard ${ch.number} → Luyện trọn câu trắc nghiệm ${ch.number}.`,
        actionLabel: `Học ${ch.number}`,
        onAction: () => navigate(`/theory/${ch.id}?mode=full`),
      })),
      {
        id: 's7d-7',
        phase: 'Ngày 7 · 180 phút',
        durationMinutes: 180,
        kind: 'exam',
        title: 'Hoàn tất Chương 7 + Tổng ôn Câu sai + 2 đề Thi thử 60 câu',
        reason: 'Chốt toàn bộ 7 chương, ôn lại thẻ đến hạn và thi thử chuẩn tâm lý phòng thi.',
        actionLabel: 'Học Chương 7 & Thi thử',
        onAction: () => navigate('/theory/7?mode=full'),
      },
    ];
  }, [selectedDuration, analysis, navigate]);

  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Badge variant="warning">
            <Zap className="h-3 w-3" />
            Cá nhân hóa theo dữ liệu học thật
          </Badge>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Ôn thi nước rút</h1>
        <p className="text-sm text-muted-foreground">
          Chọn quỹ thời gian còn lại trước giờ thi — hệ thống tự động lập kế hoạch kết hợp Lý thuyết, Flashcard và Trắc nghiệm dựa trên chương bạn chưa học, chương sai nhiều và thẻ chưa thuộc.
        </p>
      </div>

      {/* Time Selector */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {DURATION_OPTIONS.map((opt) => {
          const active = selectedDuration === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setSelectedDuration(opt.id)}
              className={cn(
                'flex flex-col items-start rounded-2xl border-2 p-4 text-left transition-all',
                active
                  ? 'border-primary bg-primary/[0.06] shadow-sm'
                  : 'border-border bg-card hover:border-primary/40'
              )}
            >
              <span className="flex items-center gap-1.5 text-base font-bold">
                <Clock className="h-4 w-4 text-primary" />
                {opt.label}
              </span>
              <span className="mt-1 text-[11px] leading-snug text-muted-foreground">
                {opt.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Diagnostic Banner */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Sparkles className="h-4 w-4 text-primary" />
              Phân tích ưu tiên hiện tại của bạn
            </div>
            <p className="text-xs text-muted-foreground">
              Chương cần ưu tiên nhất:{' '}
              <strong className="text-foreground">
                {analysis.chapterPriority[0].chapter.number} ({analysis.chapterPriority[0].chapter.shortTitle})
              </strong>{' '}
              · Câu sai chưa nắm vững:{' '}
              <strong className="text-rose-500">{analysis.activeWrongQs.length}</strong> · Flashcard chưa thuộc:{' '}
              <strong className="text-primary">{analysis.unmasteredCards.length}</strong>
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/analytics')}>
            Xem thống kê chi tiết
          </Button>
        </div>
      </Card>

      {/* Generated Study Sessions */}
      <div className="space-y-3">
        <h2 className="text-base font-bold">
          Lộ trình đề xuất ({plan.length} phiên học)
        </h2>
        {plan.map((step) => {
          const Icon =
            step.kind === 'theory'
              ? BookOpen
              : step.kind === 'flashcard'
                ? Layers
                : step.kind === 'quiz'
                  ? ListChecks
                  : Zap;
          return (
            <Card
              key={step.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">{step.phase}</Badge>
                    <Badge variant="outline">{step.durationMinutes} phút</Badge>
                  </div>
                  <h3 className="text-sm font-bold sm:text-base">{step.title}</h3>
                  <p className="text-xs text-muted-foreground">{step.reason}</p>
                </div>
              </div>

              <Button onClick={step.onAction} className="shrink-0">
                {step.actionLabel}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
