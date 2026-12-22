import chapter1 from '@/data/chapters/chapter1.json';
import chapter2 from '@/data/chapters/chapter2.json';
import chapter3 from '@/data/chapters/chapter3.json';
import chapter4 from '@/data/chapters/chapter4.json';
import chapter5 from '@/data/chapters/chapter5.json';
import chapter6 from '@/data/chapters/chapter6.json';
import chapter7 from '@/data/chapters/chapter7.json';

import q1 from '@/data/questions/chapter1.json';
import q2 from '@/data/questions/chapter2.json';
import q3 from '@/data/questions/chapter3.json';
import q4 from '@/data/questions/chapter4.json';
import q5 from '@/data/questions/chapter5.json';
import q6 from '@/data/questions/chapter6.json';
import q7 from '@/data/questions/chapter7.json';

import fc1 from '@/data/flashcards/chapter1.json';
import fc2 from '@/data/flashcards/chapter2.json';
import fc3 from '@/data/flashcards/chapter3.json';
import fc4 from '@/data/flashcards/chapter4.json';
import fc5 from '@/data/flashcards/chapter5.json';
import fc6 from '@/data/flashcards/chapter6.json';
import fc7 from '@/data/flashcards/chapter7.json';

import mm1 from '@/data/mindmaps/chapter1.json';
import mm2 from '@/data/mindmaps/chapter2.json';
import mm3 from '@/data/mindmaps/chapter3.json';
import mm4 from '@/data/mindmaps/chapter4.json';
import mm5 from '@/data/mindmaps/chapter5.json';
import mm6 from '@/data/mindmaps/chapter6.json';
import mm7 from '@/data/mindmaps/chapter7.json';

import type { ChapterData, ChapterMindmap, Flashcard, Question } from '@/types';
import { normalizeVietnamese } from '@/utils/quizHelpers';

export const CHAPTERS: ChapterData[] = [
  chapter1 as ChapterData,
  chapter2 as ChapterData,
  chapter3 as ChapterData,
  chapter4 as ChapterData,
  chapter5 as ChapterData,
  chapter6 as ChapterData,
  chapter7 as ChapterData,
];

export const ALL_QUESTIONS: Question[] = [
  ...(q1 as Question[]),
  ...(q2 as Question[]),
  ...(q3 as Question[]),
  ...(q4 as Question[]),
  ...(q5 as Question[]),
  ...(q6 as Question[]),
  ...(q7 as Question[]),
];

export const ALL_FLASHCARDS: Flashcard[] = [
  ...(fc1 as Flashcard[]),
  ...(fc2 as Flashcard[]),
  ...(fc3 as Flashcard[]),
  ...(fc4 as Flashcard[]),
  ...(fc5 as Flashcard[]),
  ...(fc6 as Flashcard[]),
  ...(fc7 as Flashcard[]),
];

export const ALL_MINDMAPS: ChapterMindmap[] = [
  mm1 as ChapterMindmap,
  mm2 as ChapterMindmap,
  mm3 as ChapterMindmap,
  mm4 as ChapterMindmap,
  mm5 as ChapterMindmap,
  mm6 as ChapterMindmap,
  mm7 as ChapterMindmap,
];

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export const CHAPTER_BY_ID: Record<number, ChapterData> = Object.fromEntries(
  CHAPTERS.map((ch) => [ch.id, ch])
);

export const FLASHCARD_BY_ID: Record<string, Flashcard> = Object.fromEntries(
  ALL_FLASHCARDS.map((fc) => [fc.id, fc])
);

export function getQuestionsByChapter(chapterId: number): Question[] {
  return ALL_QUESTIONS.filter((q) => q.chapterId === chapterId);
}

export function getFlashcardsByChapter(chapterId: number): Flashcard[] {
  return ALL_FLASHCARDS.filter((fc) => fc.chapterId === chapterId);
}

export function getMindmapByChapter(chapterId: number): ChapterMindmap | undefined {
  return ALL_MINDMAPS.find((m) => m.chapterId === chapterId);
}

export function getSectionInfo(chapterId: number, sectionId: string) {
  const ch = CHAPTER_BY_ID[chapterId];
  if (!ch) return undefined;
  return ch.sections.find((s) => s.id === sectionId || s.code === sectionId);
}

export interface GlobalSearchResult {
  type: 'section' | 'definition' | 'question' | 'flashcard';
  id: string;
  chapterId: number;
  sectionId?: string;
  title: string;
  snippet: string;
  sourcePage: number;
}

export function searchAllContent(query: string, limit = 30): GlobalSearchResult[] {
  const qNorm = normalizeVietnamese(query);
  if (qNorm.length < 2) return [];

  const results: GlobalSearchResult[] = [];

  for (const ch of CHAPTERS) {
    for (const sec of ch.sections) {
      const fullText = [
        sec.code,
        sec.title,
        ...sec.keywords,
        ...sec.blocks.map((b) => [b.title, b.text, ...(b.items || [])].filter(Boolean).join(' ')),
      ].join(' ');
      if (normalizeVietnamese(fullText).includes(qNorm)) {
        const firstText =
          sec.blocks.find((b) => b.text)?.text ||
          sec.blocks.find((b) => b.items && b.items.length > 0)?.items?.[0] ||
          sec.title;
        results.push({
          type: 'section',
          id: sec.id,
          chapterId: ch.id,
          sectionId: sec.id,
          title: `${ch.number} · ${sec.code} ${sec.title}`,
          snippet: firstText.slice(0, 160),
          sourcePage: sec.sourcePages[0] ?? ch.pdfStartPage,
        });
      }
    }

    for (const def of ch.summary.keyDefinitions) {
      if (
        normalizeVietnamese(def.term).includes(qNorm) ||
        normalizeVietnamese(def.definition).includes(qNorm)
      ) {
        results.push({
          type: 'definition',
          id: `def-${ch.id}-${def.term}`,
          chapterId: ch.id,
          title: `Định nghĩa: ${def.term} (${ch.number})`,
          snippet: def.definition.slice(0, 160),
          sourcePage: def.sourcePage,
        });
      }
    }
  }

  for (const q of ALL_QUESTIONS) {
    const searchable = `${q.question} ${q.explanation} ${q.relatedKnowledge} ${q.tags.join(' ')}`;
    if (normalizeVietnamese(searchable).includes(qNorm)) {
      results.push({
        type: 'question',
        id: q.id,
        chapterId: q.chapterId,
        sectionId: q.sectionId,
        title: `Câu hỏi (${q.id.toUpperCase()} · Chương ${q.chapterId})`,
        snippet: q.question.slice(0, 160),
        sourcePage: q.sourcePage,
      });
    }
  }

  for (const fc of ALL_FLASHCARDS) {
    if (
      normalizeVietnamese(fc.front).includes(qNorm) ||
      normalizeVietnamese(fc.back).includes(qNorm)
    ) {
      results.push({
        type: 'flashcard',
        id: fc.id,
        chapterId: fc.chapterId,
        sectionId: fc.sectionId,
        title: `Flashcard (Chương ${fc.chapterId}): ${fc.front.slice(0, 70)}`,
        snippet: fc.back.slice(0, 150),
        sourcePage: fc.sourcePage,
      });
    }
  }

  return results.slice(0, limit);
}

export const TOTAL_LESSONS = CHAPTERS.reduce((sum, ch) => sum + ch.sections.length, 0);
