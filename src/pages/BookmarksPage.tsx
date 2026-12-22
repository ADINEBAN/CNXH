import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BookOpen,
  Bookmark,
  FileText,
  ListChecks,
  Play,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { CHAPTERS, QUESTION_BY_ID } from '@/services/dataService';
import { useStudyStore } from '@/stores/useStudyStore';
import { buildOptionOrders } from '@/utils/quizHelpers';
import { cn } from '@/utils/cn';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PdfSlideModal } from '@/components/pdf/PdfSlideModal';

export function BookmarksPage() {
  const navigate = useNavigate();
  const {
    sectionBookmarks,
    removeSectionBookmark,
    questionBookmarks,
    toggleQuestionBookmark,
    notes,
    saveNote,
    setActiveQuiz,
  } = useStudyStore();

  const [tab, setTab] = useState<'questions' | 'sections' | 'notes'>('questions');
  const [pdfModal, setPdfModal] = useState<{ open: boolean; page: number; title?: string }>({
    open: false,
    page: 1,
  });

  const savedQuestions = questionBookmarks
    .map((id) => QUESTION_BY_ID[id])
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  const noteEntries = Object.entries(notes).map(([sectionId, text]) => {
    let chapterId = 1;
    let title = sectionId;
    for (const ch of CHAPTERS) {
      const sec = ch.sections.find((s) => s.id === sectionId);
      if (sec) {
        chapterId = ch.id;
        title = `${ch.number} · ${sec.code} ${sec.title}`;
        break;
      }
    }
    return { sectionId, chapterId, title, text };
  });

  const handlePracticeBookmarked = () => {
    if (savedQuestions.length === 0) return;
    setActiveQuiz({
      id: `bookmarked-${Date.now()}`,
      mode: 'bookmarked',
      questionIds: savedQuestions.map((q) => q.id),
      optionOrders: buildOptionOrders(savedQuestions, true),
      answers: {},
      checkedIds: [],
      skippedIds: [],
      flaggedIds: [],
      currentIndex: 0,
      timeLimitSeconds: null,
      startedAt: Date.now(),
      endAt: null,
      configSummary: `Luyện ${savedQuestions.length} câu hỏi đã đánh dấu`,
    });
    navigate('/practice?autostart=1');
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Đã đánh dấu & Ghi chú</h1>
          <p className="text-sm text-muted-foreground">
            Lưu trữ các câu hỏi cần xem lại, mục lý thuyết trọng tâm và ghi chú cá nhân của bạn.
          </p>
        </div>
        {savedQuestions.length > 0 && (
          <Button onClick={handlePracticeBookmarked}>
            <Play className="h-4 w-4" />
            Luyện câu đã đánh dấu ({savedQuestions.length})
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl bg-muted p-1">
        <button
          onClick={() => setTab('questions')}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all',
            tab === 'questions' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          )}
        >
          <ListChecks className="h-3.5 w-3.5" />
          Câu hỏi ({savedQuestions.length})
        </button>
        <button
          onClick={() => setTab('sections')}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all',
            tab === 'sections' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          )}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Lý thuyết ({sectionBookmarks.length})
        </button>
        <button
          onClick={() => setTab('notes')}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all',
            tab === 'notes' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
          )}
        >
          <StickyNote className="h-3.5 w-3.5" />
          Ghi chú ({noteEntries.length})
        </button>
      </div>

      {/* Saved Questions */}
      {tab === 'questions' && (
        <div className="space-y-3">
          {savedQuestions.length === 0 ? (
            <Card className="py-14 text-center space-y-2">
              <Bookmark className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-semibold">Chưa có câu hỏi nào được đánh dấu</p>
              <p className="text-xs text-muted-foreground">
                Nhấn nút &ldquo;Đánh dấu&rdquo; khi luyện trắc nghiệm để lưu lại các câu quan trọng hoặc khó nhớ.
              </p>
            </Card>
          ) : (
            savedQuestions.map((q) => {
              const rightOpt = q.options.find((o) => o.id === q.correctAnswerId);
              return (
                <Card key={q.id} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Chương {q.chapterId}</Badge>
                      <span className="text-xs text-muted-foreground">PDF tr.{q.sourcePage}</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        toggleQuestionBookmark(q.id);
                        toast.success('Đã bỏ đánh dấu câu hỏi.');
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      Gỡ
                    </Button>
                  </div>
                  <h3 className="text-sm font-bold leading-relaxed">{q.question}</h3>
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-xs">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      Đáp án đúng:{' '}
                    </span>
                    {rightOpt?.text}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{q.explanation}</p>
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(`/theory/${q.chapterId}?section=${encodeURIComponent(q.sectionId)}`)
                      }
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Mở bài học
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPdfModal({ open: true, page: q.sourcePage })}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Slide gốc
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Saved Theory Sections */}
      {tab === 'sections' && (
        <div className="grid gap-3 md:grid-cols-2">
          {sectionBookmarks.length === 0 ? (
            <Card className="md:col-span-2 py-14 text-center space-y-2">
              <BookOpen className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-semibold">Chưa có mục lý thuyết nào được lưu</p>
              <p className="text-xs text-muted-foreground">
                Khi đọc lý thuyết ở chế độ Học đầy đủ, nhấn &ldquo;Đánh dấu&rdquo; để lưu nhanh mục đó.
              </p>
            </Card>
          ) : (
            sectionBookmarks.map((b) => (
              <Card key={b.id} className="p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default">Chương {b.chapterId}</Badge>
                    <button
                      onClick={() => {
                        removeSectionBookmark(b.id);
                        toast.success('Đã gỡ đánh dấu mục lý thuyết.');
                      }}
                      className="text-xs text-muted-foreground hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <h3 className="text-sm font-bold">{b.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{b.excerpt}</p>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="text-[11px] text-muted-foreground">PDF tr.{b.sourcePage}</span>
                  <Button
                    size="sm"
                    variant="subtle"
                    onClick={() =>
                      navigate(`/theory/${b.chapterId}?section=${encodeURIComponent(b.sectionId)}`)
                    }
                  >
                    Đọc tiếp
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Personal Notes */}
      {tab === 'notes' && (
        <div className="grid gap-3 md:grid-cols-2">
          {noteEntries.length === 0 ? (
            <Card className="md:col-span-2 py-14 text-center space-y-2">
              <StickyNote className="mx-auto h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-semibold">Chưa có ghi chú cá nhân nào</p>
              <p className="text-xs text-muted-foreground">
                Mở nút &ldquo;Ghi chú&rdquo; trong từng bài học lý thuyết để viết tóm tắt của riêng bạn.
              </p>
            </Card>
          ) : (
            noteEntries.map((n) => (
              <Card key={n.sectionId} className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{n.title}</h3>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      saveNote(n.sectionId, '');
                      toast.success('Đã xóa ghi chú.');
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  </Button>
                </div>
                <p className="whitespace-pre-wrap rounded-xl bg-muted/50 p-3 text-xs leading-relaxed">
                  {n.text}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigate(`/theory/${n.chapterId}?section=${encodeURIComponent(n.sectionId)}`)
                  }
                >
                  Đi tới bài học
                </Button>
              </Card>
            ))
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
