import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  FileText,
  Info,
  Lightbulb,
  ListChecks,
  Minus,
  Plus,
  Quote,
  Sparkles,
  StickyNote,
  Zap,
} from 'lucide-react';
import { CHAPTERS, CHAPTER_BY_ID, QUESTION_BY_ID } from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import type { ContentBlock, LessonSection, Question } from '@/types';
import { getChapterIcon } from '@/utils/chapterIcons';
import { cn } from '@/utils/cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { PdfSlideModal } from '@/components/pdf/PdfSlideModal';

type StudyMode = 'full' | 'summary' | 'cram';

function highlightKeywords(text: string, keywords: string[]) {
  if (!keywords || keywords.length === 0) return text;
  const clean = keywords
    .filter((k) => k.trim().length >= 3)
    .sort((a, b) => b.length - a.length)
    .slice(0, 10);
  if (clean.length === 0) return text;

  const escaped = clean.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const isHit = clean.some((k) => k.toLowerCase() === part.toLowerCase());
    return isHit ? (
      <mark
        key={idx}
        className="rounded bg-primary/12 px-1 py-0.5 font-medium text-primary dark:bg-primary/25 dark:text-indigo-200"
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    );
  });
}

function SectionQuickQuiz({
  questionIds,
  onOpenPdf,
}: {
  questionIds: string[];
  onOpenPdf: (page: number, title?: string) => void;
}) {
  const recordQuestionAnswer = useStudyStore((s) => s.recordQuestionAnswer);
  const questions = useMemo(
    () => questionIds.map((id) => QUESTION_BY_ID[id]).filter((q): q is Question => Boolean(q)),
    [questionIds]
  );

  const [selectedMap, setSelectedMap] = useState<Record<string, 'a' | 'b' | 'c' | 'd'>>({});
  const [expanded, setExpanded] = useState(false);

  if (questions.length === 0) return null;

  const answeredCount = Object.keys(selectedMap).length;
  const correctCount = questions.filter((q) => selectedMap[q.id] === q.correctAnswerId).length;

  const handleChoose = (q: Question, optId: 'a' | 'b' | 'c' | 'd') => {
    if (selectedMap[q.id]) return;
    setSelectedMap((prev) => ({ ...prev, [q.id]: optId }));
    recordQuestionAnswer(q, optId);
  };

  return (
    <Card className="mt-6 border-primary/25 bg-primary/[0.02]">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-base">
                Trắc nghiệm nhanh cuối bài ({questions.length} câu)
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Kiểm tra mức độ nắm chắc kiến thức vừa đọc ngay tại chỗ
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {answeredCount > 0 && (
              <Badge variant={correctCount === questions.length ? 'success' : 'default'}>
                Đúng {correctCount}/{answeredCount}
              </Badge>
            )}
            <Button variant="subtle" size="sm" onClick={() => setExpanded((e) => !e)}>
              {expanded ? (
                <>
                  Thu gọn <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Làm ngay <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-4">
          {questions.map((q, idx) => {
            const chosen = selectedMap[q.id];
            return (
              <div
                key={q.id}
                className="rounded-xl border border-border bg-card p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold leading-relaxed">
                    Câu {idx + 1}. {q.question}
                  </p>
                  <button
                    onClick={() => onOpenPdf(q.sourcePage, `Câu ${q.id.toUpperCase()}`)}
                    className="shrink-0 text-[11px] font-medium text-primary hover:underline"
                  >
                    PDF tr.{q.sourcePage}
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const isChosen = chosen === opt.id;
                    const isCorrect = opt.id === q.correctAnswerId;
                    let cls =
                      'border-border bg-background hover:border-primary/40 hover:bg-primary/[0.03]';
                    if (chosen) {
                      if (isCorrect) {
                        cls =
                          'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
                      } else if (isChosen) {
                        cls =
                          'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300';
                      } else {
                        cls = 'border-border bg-background opacity-65';
                      }
                    }
                    return (
                      <button
                        key={opt.id}
                        disabled={Boolean(chosen)}
                        onClick={() => handleChoose(q, opt.id)}
                        className={cn(
                          'flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition-all',
                          cls
                        )}
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-current/25 text-[11px] font-bold uppercase">
                          {opt.id}
                        </span>
                        <span className="leading-relaxed">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                {chosen && (
                  <div className="rounded-xl border border-border bg-muted/50 p-3 text-xs leading-relaxed">
                    <span className="font-semibold text-foreground">Giải thích: </span>
                    <span className="text-muted-foreground">{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
          {answeredCount > 0 && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setSelectedMap({})}>
                Làm lại 5 câu này
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export function TheoryPage() {
  const { chapterId: chapterIdParam } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const chapterId = Math.max(1, Math.min(7, Number(chapterIdParam) || 1));
  const chapter = CHAPTER_BY_ID[chapterId] ?? CHAPTERS[0];

  const modeParam = searchParams.get('mode') as StudyMode | null;
  const mode: StudyMode =
    modeParam === 'summary' || modeParam === 'cram' ? modeParam : 'full';

  const sectionParam = searchParams.get('section');
  const activeSection: LessonSection =
    chapter.sections.find((s) => s.id === sectionParam || s.code === sectionParam) ??
    chapter.sections[0];

  const {
    settings,
    updateSettings,
    completedLessons,
    toggleLessonComplete,
    setLastReadLesson,
    readingScrollPositions,
    saveScrollPosition,
    sectionBookmarks,
    toggleSectionBookmark,
    notes,
    saveNote,
  } = useStudyStore();

  const [pdfModal, setPdfModal] = useState<{ open: boolean; page: number; title?: string }>({
    open: false,
    page: chapter.pdfStartPage,
  });
  const [showGlossary, setShowGlossary] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [revealedSelfChecks, setRevealedSelfChecks] = useState<Record<number, boolean>>({});

  // Sync note draft when switching section
  useEffect(() => {
    setNoteDraft(notes[activeSection.id] ?? '');
  }, [activeSection.id, notes]);

  // Save last read position
  useEffect(() => {
    setLastReadLesson(chapter.id, activeSection.id, mode);
  }, [chapter.id, activeSection.id, mode, setLastReadLesson]);

  // Restore scroll position for this section
  const scrollKey = `${chapter.id}-${activeSection.id}-${mode}`;
  useEffect(() => {
    const saved = readingScrollPositions[scrollKey];
    if (typeof saved === 'number' && saved > 40) {
      window.scrollTo({ top: saved, behavior: 'instant' as ScrollBehavior });
    } else {
      window.scrollTo({ top: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollKey]);

  // Auto-save scroll position while reading
  useEffect(() => {
    let timeout: number | undefined;
    const onScroll = () => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        saveScrollPosition(scrollKey, window.scrollY);
      }, 350);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timeout);
    };
  }, [scrollKey, saveScrollPosition]);

  const setMode = (nextMode: StudyMode) => {
    const next = new URLSearchParams(searchParams);
    next.set('mode', nextMode);
    setSearchParams(next, { replace: true });
  };

  const selectSection = (secId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', secId);
    next.set('mode', 'full');
    setSearchParams(next);
  };

  // Flatten all sections across 7 chapters for Prev / Next lesson navigation
  const allLessonsFlat = useMemo(
    () =>
      CHAPTERS.flatMap((ch) =>
        ch.sections.map((sec) => ({ chapterId: ch.id, sectionId: sec.id, title: sec.title, code: sec.code }))
      ),
    []
  );
  const currentFlatIdx = allLessonsFlat.findIndex(
    (item) => item.chapterId === chapter.id && item.sectionId === activeSection.id
  );
  const prevLesson = currentFlatIdx > 0 ? allLessonsFlat[currentFlatIdx - 1] : null;
  const nextLesson =
    currentFlatIdx >= 0 && currentFlatIdx < allLessonsFlat.length - 1
      ? allLessonsFlat[currentFlatIdx + 1]
      : null;

  const isCompleted = completedLessons.includes(activeSection.id);
  const isBookmarked = sectionBookmarks.some((b) => b.id === activeSection.id);
  const chapterDoneCount = chapter.sections.filter((s) =>
    completedLessons.includes(s.id)
  ).length;
  const chapterProgress = Math.round(
    (chapterDoneCount / Math.max(1, chapter.sections.length)) * 100
  );

  const ChapterIcon = getChapterIcon(chapter.icon);

  const handleToggleComplete = () => {
    toggleLessonComplete(activeSection.id);
    toast.success(
      isCompleted
        ? 'Đã bỏ đánh dấu hoàn thành mục này.'
        : 'Đã đánh dấu hoàn thành bài học (+25 XP)!'
    );
  };

  const handleToggleBookmark = () => {
    const excerpt =
      activeSection.blocks.find((b) => b.text)?.text?.slice(0, 140) || activeSection.title;
    toggleSectionBookmark({
      id: activeSection.id,
      chapterId: chapter.id,
      sectionId: activeSection.id,
      title: `${chapter.number} · ${activeSection.code} ${activeSection.title}`,
      excerpt,
      sourcePage: activeSection.sourcePages[0] ?? chapter.pdfStartPage,
    });
    toast.success(isBookmarked ? 'Đã gỡ khỏi danh sách đánh dấu.' : 'Đã lưu vào mục Đã đánh dấu!');
  };

  const handleSaveNote = () => {
    saveNote(activeSection.id, noteDraft);
    toast.success('Đã lưu ghi chú cá nhân.');
  };

  const renderBlock = (block: ContentBlock, idx: number) => {
    const pageTag = block.sourcePage ? (
      <button
        onClick={() => setPdfModal({ open: true, page: block.sourcePage!, title: block.title || activeSection.title })}
        className="ml-2 inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary dark:bg-slate-800"
      >
        <FileText className="h-3 w-3" />
        Tr.{block.sourcePage}
      </button>
    ) : null;

    switch (block.type) {
      case 'paragraph':
        return (
          <div key={idx} className="space-y-1.5">
            {block.title && (
              <h4 className="font-semibold text-foreground flex items-center flex-wrap">
                {block.title}
                {pageTag}
              </h4>
            )}
            <p className="leading-[1.8] text-slate-700 dark:text-slate-300">
              {highlightKeywords(block.text ?? '', activeSection.keywords)}
              {!block.title && pageTag}
            </p>
          </div>
        );

      case 'list':
        return (
          <div key={idx} className="space-y-2 rounded-xl border border-border bg-background/50 p-4">
            {block.title && (
              <h4 className="font-semibold text-foreground flex items-center flex-wrap">
                {block.title}
                {pageTag}
              </h4>
            )}
            <ul className="space-y-2 pl-1">
              {(block.items ?? []).map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 leading-relaxed text-slate-700 dark:text-slate-300"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{highlightKeywords(item, activeSection.keywords)}</span>
                </li>
              ))}
            </ul>
          </div>
        );

      case 'quote':
        return (
          <blockquote
            key={idx}
            className="rounded-xl border-l-4 border-primary bg-primary/[0.04] p-4 dark:bg-primary/10"
          >
            <div className="flex items-start gap-2.5">
              <Quote className="mt-1 h-4 w-4 shrink-0 text-primary" />
              <div className="space-y-1.5">
                <p className="italic leading-relaxed text-foreground">
                  &ldquo;{block.text}&rdquo;
                </p>
                <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-muted-foreground">
                  {block.author && <span>— {block.author}</span>}
                  {pageTag}
                </div>
              </div>
            </div>
          </blockquote>
        );

      case 'callout':
        return (
          <div
            key={idx}
            className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.05] p-4"
          >
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="space-y-1">
                {block.title && (
                  <div className="font-semibold text-foreground flex items-center flex-wrap">
                    {block.title}
                    {pageTag}
                  </div>
                )}
                {block.text && (
                  <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                    {highlightKeywords(block.text, activeSection.keywords)}
                  </p>
                )}
                {block.items && block.items.length > 0 && (
                  <ul className="mt-1.5 space-y-1">
                    {block.items.map((it, i) => (
                      <li key={i} className="text-slate-700 dark:text-slate-300">
                        • {it}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        );

      case 'example_ai':
        return (
          <div
            key={idx}
            className="rounded-xl border border-violet-500/25 bg-violet-500/[0.05] p-4"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
                <Sparkles className="h-3.5 w-3.5" />
                {block.title || 'Ví dụ minh họa giúp dễ hiểu'}
              </span>
              <Badge variant="secondary" className="text-[10px]">
                Ví dụ minh họa do AI tạo (ngoài slide gốc)
              </Badge>
            </div>
            <p className="leading-relaxed text-slate-700 dark:text-slate-300">{block.text}</p>
          </div>
        );

      case 'needs_check':
        return (
          <div
            key={idx}
            className="rounded-xl border border-amber-500/35 bg-amber-500/[0.07] p-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div className="space-y-1">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                    {block.title || 'Lưu ý cần kiểm tra đối chiếu tài liệu gốc'}
                  </span>
                  <Badge variant="warning" className="text-[10px]">
                    Cần kiểm tra
                  </Badge>
                  {pageTag}
                </div>
                <p className="text-sm leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                  {block.text}
                </p>
              </div>
            </div>
          </div>
        );

      case 'table':
        if (!block.table) return null;
        return (
          <div key={idx} className="space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="font-semibold text-foreground">{block.table.title}</h4>
              {block.table.sourcePage && (
                <button
                  onClick={() =>
                    setPdfModal({
                      open: true,
                      page: block.table!.sourcePage!,
                      title: block.table!.title,
                    })
                  }
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Xem bảng trên PDF tr.{block.table.sourcePage}
                </button>
              )}
            </div>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/60">
                    {block.table.headers.map((h, i) => (
                      <th key={i} className="px-3.5 py-2.5 font-semibold text-foreground">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {block.table.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-muted/30">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={cn(
                            'px-3.5 py-2.5 align-top leading-relaxed',
                            cIdx === 0 ? 'font-medium text-foreground' : 'text-slate-700 dark:text-slate-300'
                          )}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'timeline':
        if (!block.timeline) return null;
        return (
          <div key={idx} className="space-y-3">
            {block.title && <h4 className="font-semibold text-foreground">{block.title}</h4>}
            <div className="relative space-y-4 border-l-2 border-primary/30 pl-5 ml-2">
              {block.timeline.map((item, tIdx) => (
                <div key={tIdx} className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-primary bg-card" />
                  <div className="rounded-xl border border-border bg-background/60 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="default">{item.period}</Badge>
                      <button
                        onClick={() =>
                          setPdfModal({ open: true, page: item.sourcePage, title: item.title })
                        }
                        className="text-[11px] text-primary hover:underline"
                      >
                        PDF tr.{item.sourcePage}
                      </button>
                    </div>
                    <h5 className="mt-1.5 font-semibold text-foreground">{item.title}</h5>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Chapter Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CHAPTERS.map((ch) => {
          const active = ch.id === chapter.id;
          const done = ch.sections.filter((s) => completedLessons.includes(s.id)).length;
          return (
            <button
              key={ch.id}
              onClick={() => navigate(`/theory/${ch.id}?mode=${mode}`)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all',
                active
                  ? 'border-primary bg-primary text-white shadow-sm'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
              )}
            >
              <span>{ch.number}</span>
              <span className="hidden sm:inline opacity-90">· {ch.shortTitle}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px]',
                  active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                )}
              >
                {done}/{ch.sections.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Chapter Banner & 3 Mode Tabs */}
      <Card className="p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white"
              style={{ backgroundColor: chapter.accentColor }}
            >
              <ChapterIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{chapter.number}</span>
                <span>·</span>
                <span>
                  Trang PDF {chapter.pdfStartPage}–{chapter.pdfEndPage} ({chapter.slideRange})
                </span>
              </div>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">
                {chapter.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Font size control */}
            <div className="flex items-center rounded-xl border border-border bg-background p-1">
              <button
                onClick={() =>
                  updateSettings({ fontSize: Math.max(14, settings.fontSize - 1) })
                }
                title="Giảm cỡ chữ"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs font-medium">{settings.fontSize}px</span>
              <button
                onClick={() =>
                  updateSettings({ fontSize: Math.min(20, settings.fontSize + 1) })
                }
                title="Tăng cỡ chữ"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowGlossary((g) => !g)}
            >
              <BookMarked className="h-3.5 w-3.5" />
              Từ viết tắt ({chapter.abbreviations.length})
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setPdfModal({
                  open: true,
                  page:
                    mode === 'full'
                      ? activeSection.sourcePages[0] ?? chapter.pdfStartPage
                      : chapter.pdfStartPage,
                  title: `${chapter.number}: ${chapter.shortTitle}`,
                })
              }
            >
              <FileText className="h-3.5 w-3.5" />
              Xem slide gốc
            </Button>
          </div>
        </div>

        {/* 3 Modes Switcher + Chapter Progress */}
        <div className="mt-5 flex flex-col justify-between gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-xl bg-muted p-1">
            <button
              onClick={() => setMode('full')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all',
                mode === 'full'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <BookOpen className="h-3.5 w-3.5" />
              A. Học đầy đủ
            </button>
            <button
              onClick={() => setMode('summary')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all',
                mode === 'summary'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              B. Học tóm tắt
            </button>
            <button
              onClick={() => setMode('cram')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all',
                mode === 'cram'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Zap className="h-3.5 w-3.5" />
              C. Ôn thi cấp tốc
            </button>
          </div>

          <div className="flex items-center gap-3 sm:w-56">
            <Progress value={chapterProgress} color={chapter.accentColor} className="h-2" />
            <span className="shrink-0 text-xs font-semibold text-muted-foreground">
              {chapterProgress}%
            </span>
          </div>
        </div>

        {/* Abbreviations Drawer */}
        {showGlossary && (
          <div className="mt-4 rounded-xl border border-border bg-background/70 p-4">
            <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Bảng giải thích ký hiệu & từ viết tắt trong {chapter.number}
            </h4>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {chapter.abbreviations.map((ab) => (
                <div
                  key={ab.short}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-xs"
                >
                  <span className="font-bold text-primary">{ab.short}:</span>{' '}
                  <span className="text-foreground">{ab.full}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* MODE A: FULL STUDY */}
      {mode === 'full' && (
        <div className="grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          {/* TOC Sidebar */}
          <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
            <Card className="p-3.5">
              <h3 className="mb-2.5 px-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Mục lục {chapter.number}
              </h3>
              <div className="space-y-1">
                {chapter.sections.map((sec) => {
                  const active = sec.id === activeSection.id;
                  const done = completedLessons.includes(sec.id);
                  return (
                    <button
                      key={sec.id}
                      onClick={() => selectSection(sec.id)}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors',
                        active
                          ? 'bg-primary/10 font-semibold text-primary dark:bg-primary/20 dark:text-indigo-200'
                          : 'text-slate-600 hover:bg-muted dark:text-slate-400'
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      ) : (
                        <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40" />
                      )}
                      <span className="leading-snug">
                        <span className="font-semibold">{sec.code}</span> {sec.title}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 border-t border-border pt-3 flex flex-col gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate(`/practice?chapter=${chapter.id}`)}
                >
                  Luyện trắc nghiệm {chapter.number}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="w-full"
                  onClick={() => navigate(`/mindmap?chapter=${chapter.id}`)}
                >
                  Xem sơ đồ tư duy
                </Button>
              </div>
            </Card>
          </aside>

          {/* Main Reading Pane */}
          <div className="min-w-0 space-y-5">
            <Card className="p-6">
              {/* Section Header */}
              <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">Mục {activeSection.code}</Badge>
                    <button
                      onClick={() =>
                        setPdfModal({
                          open: true,
                          page: activeSection.sourcePages[0] ?? chapter.pdfStartPage,
                          title: `${activeSection.code} ${activeSection.title}`,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground hover:border-primary/40 hover:text-primary"
                    >
                      <FileText className="h-3 w-3" />
                      PDF trang {activeSection.sourcePages.join(', ')}
                    </button>
                  </div>
                  <h2 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">
                    {activeSection.code} {activeSection.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    variant={isBookmarked ? 'subtle' : 'outline'}
                    size="sm"
                    onClick={handleToggleBookmark}
                  >
                    <Bookmark className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')} />
                    {isBookmarked ? 'Đã lưu' : 'Đánh dấu'}
                  </Button>
                  <Button
                    variant={noteOpen ? 'subtle' : 'outline'}
                    size="sm"
                    onClick={() => setNoteOpen((o) => !o)}
                  >
                    <StickyNote className="h-3.5 w-3.5" />
                    Ghi chú {notes[activeSection.id] ? '•' : ''}
                  </Button>
                  <Button
                    variant={isCompleted ? 'success' : 'default'}
                    size="sm"
                    onClick={handleToggleComplete}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isCompleted ? 'Đã học' : 'Đánh dấu đã học'}
                  </Button>
                </div>
              </div>

              {/* Personal Note Box */}
              {noteOpen && (
                <div className="mt-4 rounded-xl border border-border bg-background p-4 space-y-2.5">
                  <label className="text-xs font-semibold text-foreground">
                    Ghi chú cá nhân cho mục {activeSection.code}
                  </label>
                  <textarea
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Ghi lại ý cần nhớ, câu hỏi cho giảng viên hoặc mẹo riêng của bạn..."
                    className="w-full rounded-xl border border-input bg-card p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setNoteOpen(false)}>
                      Đóng
                    </Button>
                    <Button size="sm" onClick={handleSaveNote}>
                      Lưu ghi chú
                    </Button>
                  </div>
                </div>
              )}

              {/* Keywords Strip */}
              {activeSection.keywords.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground mr-1">Từ khóa:</span>
                  {activeSection.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-lg bg-muted px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {/* Content Blocks */}
              <div
                className="mt-6 space-y-5"
                style={{ fontSize: `${settings.fontSize}px` }}
              >
                {activeSection.blocks.map((block, idx) => renderBlock(block, idx))}
              </div>

              {/* Prev / Next Lesson Footer */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                {prevLesson ? (
                  <Button
                    variant="outline"
                    onClick={() =>
                      navigate(
                        `/theory/${prevLesson.chapterId}?section=${encodeURIComponent(
                          prevLesson.sectionId
                        )}&mode=full`
                      )
                    }
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span className="max-w-[200px] truncate">
                      Bài trước: {prevLesson.code}
                    </span>
                  </Button>
                ) : (
                  <div />
                )}

                {nextLesson ? (
                  <Button
                    onClick={() =>
                      navigate(
                        `/theory/${nextLesson.chapterId}?section=${encodeURIComponent(
                          nextLesson.sectionId
                        )}&mode=full`
                      )
                    }
                  >
                    <span className="max-w-[220px] truncate">
                      Bài tiếp: {nextLesson.code}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button variant="success" onClick={() => navigate('/exam')}>
                    Hoàn thành! Vào Thi thử
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>

            {/* 5 Quick Check Questions */}
            <SectionQuickQuiz
              key={activeSection.id}
              questionIds={activeSection.quickCheckQuestionIds}
              onOpenPdf={(page, title) => setPdfModal({ open: true, page, title })}
            />
          </div>
        </div>
      )}

      {/* MODE B: SUMMARY STUDY */}
      {mode === 'summary' && (
        <div className="grid gap-5 lg:grid-cols-2" style={{ fontSize: `${settings.fontSize}px` }}>
          <Card className="lg:col-span-2 p-6">
            <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              Kiến thức trọng tâm {chapter.number}
            </h2>
            <ul className="space-y-2.5">
              {chapter.summary.coreBullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-relaxed text-slate-700 dark:text-slate-300">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-bold mb-3">Định nghĩa quan trọng</h3>
            <div className="space-y-3">
              {chapter.summary.keyDefinitions.map((d, i) => (
                <div key={i} className="rounded-xl border border-border bg-background/60 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-primary">{d.term}</span>
                    <button
                      onClick={() => setPdfModal({ open: true, page: d.sourcePage, title: d.term })}
                      className="text-xs text-muted-foreground hover:text-primary"
                    >
                      Tr.{d.sourcePage}
                    </button>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {d.definition}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <div className="space-y-5">
            <Card className="p-6">
              <h3 className="text-base font-bold mb-3">Các con số cần ghi nhớ</h3>
              <div className="space-y-2.5">
                {chapter.summary.keyNumbers.map((n, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3">
                    <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-sm font-bold text-primary shrink-0">
                      {n.number}
                    </span>
                    <div className="flex-1 text-sm leading-relaxed">
                      {n.meaning}{' '}
                      <button
                        onClick={() => setPdfModal({ open: true, page: n.sourcePage })}
                        className="text-xs text-primary hover:underline"
                      >
                        (Tr.{n.sourcePage})
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {chapter.summary.keyDates.length > 0 && (
              <Card className="p-6">
                <h3 className="text-base font-bold mb-3">Mốc thời gian cần nhớ</h3>
                <div className="space-y-2.5">
                  {chapter.summary.keyDates.map((d, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm">
                      <Badge variant="secondary" className="shrink-0 mt-0.5">
                        {d.date}
                      </Badge>
                      <span className="leading-relaxed text-slate-700 dark:text-slate-300">
                        {d.event}{' '}
                        <button
                          onClick={() => setPdfModal({ open: true, page: d.sourcePage })}
                          className="text-xs text-primary hover:underline"
                        >
                          (Tr.{d.sourcePage})
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {chapter.summary.keyPeopleWorks.length > 0 && (
            <Card className="p-6">
              <h3 className="text-base font-bold mb-3">Nhân vật & Tác phẩm tiêu biểu</h3>
              <div className="space-y-2.5">
                {chapter.summary.keyPeopleWorks.map((p, i) => (
                  <div key={i} className="rounded-xl border border-border bg-background/60 p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{p.name}</span>
                      <button
                        onClick={() => setPdfModal({ open: true, page: p.sourcePage, title: p.name })}
                        className="text-xs text-primary hover:underline"
                      >
                        Tr.{p.sourcePage}
                      </button>
                    </div>
                    <p className="mt-1 text-muted-foreground leading-relaxed">{p.contribution}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-6 border-amber-500/30 bg-amber-500/[0.03]">
            <h3 className="text-base font-bold mb-3 flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              Nội dung dễ nhầm lẫn cần lưu ý
            </h3>
            <div className="space-y-3">
              {chapter.summary.commonConfusions.map((c, i) => (
                <div key={i} className="rounded-xl border border-amber-500/20 bg-card p-3.5 text-sm">
                  <div className="font-semibold text-foreground">{c.topic}</div>
                  <p className="mt-1 text-muted-foreground leading-relaxed">
                    {c.clarify}{' '}
                    <button
                      onClick={() => setPdfModal({ open: true, page: c.sourcePage })}
                      className="text-xs text-primary hover:underline"
                    >
                      (Tr.{c.sourcePage})
                    </button>
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* MODE C: CRAM MODE */}
      {mode === 'cram' && (
        <div className="space-y-5" style={{ fontSize: `${settings.fontSize}px` }}>
          <Card className="border-amber-500/30 bg-amber-500/[0.05] p-4">
            <div className="flex items-start gap-2.5 text-sm">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  <span>Ôn thi cấp tốc {chapter.number}</span>
                  <Badge variant="warning">Thời lượng đọc: {chapter.cram.estimatedMinutes}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{chapter.cram.examDisclaimer}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-bold mb-3">Cốt lõi cần nắm chắc trong 5–10 phút</h3>
            <div className="space-y-2.5">
              {chapter.cram.coreOverview.map((line, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3.5 text-sm leading-relaxed"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-base font-bold mb-3">Mẹo ghi nhớ nhanh</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {chapter.cram.memoryTips.map((tip, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-primary/20 bg-primary/[0.04] p-4 space-y-1"
                >
                  <div className="font-semibold text-sm text-primary">{tip.title}</div>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {tip.tip}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {chapter.cram.distinctionTables.map((tbl, idx) => (
            <Card key={idx} className="p-6">
              <h3 className="text-base font-bold mb-3">{tbl.title}</h3>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/60">
                      {tbl.headers.map((h, i) => (
                        <th key={i} className="px-3.5 py-2.5 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-card">
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={cn(
                              'px-3.5 py-2.5 align-top',
                              cIdx === 0 && 'font-medium text-foreground'
                            )}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}

          <Card className="p-6">
            <h3 className="text-base font-bold mb-3">Câu hỏi tự kiểm tra nhanh</h3>
            <div className="space-y-3">
              {chapter.cram.selfChecks.map((sc, i) => {
                const open = Boolean(revealedSelfChecks[i]);
                return (
                  <div key={i} className="rounded-xl border border-border bg-background/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold">
                        {i + 1}. {sc.question}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setRevealedSelfChecks((prev) => ({ ...prev, [i]: !prev[i] }))
                        }
                      >
                        {open ? 'Ẩn đáp án' : 'Xem đáp án'}
                      </Button>
                    </div>
                    {open && (
                      <div className="mt-3 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-200">
                        {sc.answer}{' '}
                        <button
                          onClick={() => setPdfModal({ open: true, page: sc.sourcePage })}
                          className="ml-1 text-xs font-semibold underline"
                        >
                          (PDF tr.{sc.sourcePage})
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Slide PDF Modal */}
      <PdfSlideModal
        open={pdfModal.open}
        page={pdfModal.page}
        title={pdfModal.title}
        onClose={() => setPdfModal((p) => ({ ...p, open: false }))}
      />
    </div>
  );
}
