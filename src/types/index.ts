export type Difficulty = 'recognition' | 'comprehension' | 'application' | 'high_application';

export type QuestionFormat =
  | 'definition'
  | 'timeline'
  | 'person_work'
  | 'true_statement'
  | 'false_statement'
  | 'fill_blank'
  | 'distinction'
  | 'scenario'
  | 'count'
  | 'chronology';

export interface QuestionOption {
  id: 'a' | 'b' | 'c' | 'd';
  text: string;
}

export interface Question {
  id: string;
  chapterId: number;
  sectionId: string;
  question: string;
  options: QuestionOption[];
  correctAnswerId: 'a' | 'b' | 'c' | 'd';
  explanation: string;
  optionExplanations: Record<'a' | 'b' | 'c' | 'd', string>;
  relatedKnowledge: string;
  difficulty: Difficulty;
  questionType?: QuestionFormat;
  sourcePage: number;
  tags: string[];
}

export interface AbbreviationItem {
  short: string;
  full: string;
  note?: string;
}

export interface ComparisonTable {
  title: string;
  headers: string[];
  rows: string[][];
  sourcePage?: number;
}

export interface TimelineItem {
  period: string;
  title: string;
  description: string;
  sourcePage: number;
}

export type SlideColor = 'red' | 'green' | 'blue';

export interface InlineHighlight {
  text: string;
  color: SlideColor;
}

export interface SlideExamHighlight {
  id: string;
  color: SlideColor;
  text: string;
  sourcePage: number;
  sectionId: string;
  note?: string;
}

export interface ContentBlock {
  type: 'paragraph' | 'list' | 'quote' | 'callout' | 'example_ai' | 'needs_check' | 'table' | 'timeline';
  title?: string;
  text?: string;
  items?: string[];
  author?: string;
  sourcePage?: number;
  table?: ComparisonTable;
  timeline?: TimelineItem[];
  slideColor?: SlideColor;
  itemColors?: Record<number, SlideColor>;
  highlights?: InlineHighlight[];
}

export interface LessonSection {
  id: string;
  code: string;
  title: string;
  sourcePages: number[];
  keywords: string[];
  blocks: ContentBlock[];
  quickCheckQuestionIds: string[];
}

export interface SelfCheckItem {
  question: string;
  answer: string;
  sourcePage: number;
}

export interface ChapterSummary {
  coreBullets: string[];
  keyDefinitions: { term: string; definition: string; sourcePage: number }[];
  keyDates: { date: string; event: string; sourcePage: number }[];
  keyPeopleWorks: { name: string; contribution: string; sourcePage: number }[];
  keyNumbers: { number: string; meaning: string; sourcePage: number }[];
  commonConfusions: { topic: string; clarify: string; sourcePage: number }[];
}

export interface ChapterCram {
  estimatedMinutes: string;
  coreOverview: string[];
  memoryTips: { title: string; tip: string }[];
  distinctionTables: ComparisonTable[];
  selfChecks: SelfCheckItem[];
  examDisclaimer: string;
}

export interface ChapterData {
  id: number;
  number: string;
  shortTitle: string;
  title: string;
  icon: string;
  accentColor: string;
  pdfStartPage: number;
  pdfEndPage: number;
  slideRange: string;
  description: string;
  abbreviations: AbbreviationItem[];
  sections: LessonSection[];
  summary: ChapterSummary;
  cram: ChapterCram;
  slideExamHighlights?: SlideExamHighlight[];
}

export interface Flashcard {
  id: string;
  chapterId: number;
  sectionId: string;
  category: 'concept' | 'question' | 'keyword' | 'timeline' | 'person' | 'number';
  front: string;
  frontHint?: string;
  back: string;
  explanation: string;
  memoryTip?: string;
  sourcePage: number;
}

export type SM2Rating = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardProgress {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueDate: string; // ISO string
  lastReviewedAt: string;
  lastRating: SM2Rating;
  totalReviews: number;
}

export interface WrongAnswerRecord {
  questionId: string;
  chapterId: number;
  totalAttempts: number;
  wrongCount: number;
  consecutiveCorrect: number;
  lastSelectedId: 'a' | 'b' | 'c' | 'd';
  correctAnswerId: 'a' | 'b' | 'c' | 'd';
  lastAttemptAt: string;
  mastered: boolean;
}

export interface MindmapNodeData {
  id: string;
  label: string;
  level: 0 | 1 | 2 | 3; // 0: Chapter, 1: Main topic, 2: Subtopic, 3: Key concept/note
  summary: string;
  sourcePage: number;
  sectionId?: string;
  children?: MindmapNodeData[];
}

export interface ChapterMindmap {
  chapterId: number;
  chapterTitle: string;
  root: MindmapNodeData;
}

export interface SectionBookmark {
  id: string;
  chapterId: number;
  sectionId: string;
  title: string;
  excerpt: string;
  sourcePage: number;
  createdAt: string;
}

export interface ActiveQuizSession {
  id: string;
  mode: 'practice' | 'quick10' | 'wrong_review' | 'bookmarked' | 'sprint';
  questionIds: string[];
  optionOrders: Record<string, ('a' | 'b' | 'c' | 'd')[]>;
  answers: Record<string, 'a' | 'b' | 'c' | 'd'>;
  checkedIds: string[];
  skippedIds: string[];
  flaggedIds: string[];
  currentIndex: number;
  timeLimitSeconds: number | null;
  startedAt: number;
  endAt: number | null;
  configSummary: string;
}

export interface ActiveExamSession {
  id: string;
  title: string;
  questionIds: string[];
  optionOrders: Record<string, ('a' | 'b' | 'c' | 'd')[]>;
  answers: Record<string, 'a' | 'b' | 'c' | 'd'>;
  flaggedIds: string[];
  currentIndex: number;
  durationMinutes: number;
  startedAt: number;
  endAt: number;
  submitted: boolean;
}

export interface ExamAttemptRecord {
  id: string;
  title: string;
  date: string;
  durationSeconds: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  score10: number;
  accuracy: number;
  chapterBreakdown: Record<number, { total: number; correct: number }>;
  questionIds: string[];
  answers: Record<string, 'a' | 'b' | 'c' | 'd'>;
  optionOrders: Record<string, ('a' | 'b' | 'c' | 'd')[]>;
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  questionsAnswered: number;
  correctAnswers: number;
  flashcardsReviewed: number;
  lessonsCompleted: number;
  studySeconds: number;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  conditionText: string;
}

export interface StudySettings {
  theme: 'light' | 'dark';
  fontSize: number; // 14 - 20
  sidebarCollapsed: boolean;
  dailyQuestionGoal: number;
  dailyMinutesGoal: number;
  examDate: string | null; // YYYY-MM-DD
  studentName: string;
  autoNext?: boolean;
}
