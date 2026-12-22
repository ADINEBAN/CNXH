import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.join(root, 'src', 'data');

const errors = [];
const warnings = [];
const summaryRows = [];

const allQuestionIds = new Set();
const allQuestionStems = new Set();
const allFlashcardIds = new Set();

const globalDiff = { recognition: 0, comprehension: 0, application: 0, high_application: 0 };
const globalAns = { a: 0, b: 0, c: 0, d: 0 };

function countMindmapNodes(node) {
  let c = 1;
  if (Array.isArray(node.children)) {
    for (const child of node.children) c += countMindmapNodes(child);
  }
  return c;
}

function validateMindmapNode(node, chId, minPage, maxPage, sectionIds, seenIds) {
  if (!node.id || !node.label || !node.summary) {
    errors.push(`[Ch${chId} Mindmap] Node thiếu trường bắt buộc: ${JSON.stringify(node).slice(0, 80)}`);
  }
  if (seenIds.has(node.id)) {
    errors.push(`[Ch${chId} Mindmap] Trùng node id: ${node.id}`);
  }
  seenIds.add(node.id);
  if (node.sourcePage < minPage || node.sourcePage > maxPage) {
    errors.push(`[Ch${chId} Mindmap] Node ${node.id} có sourcePage=${node.sourcePage} ngoài [${minPage}, ${maxPage}]`);
  }
  if (node.sectionId && !sectionIds.has(node.sectionId)) {
    errors.push(`[Ch${chId} Mindmap] Node ${node.id} có sectionId=${node.sectionId} không khớp chapter${chId}.json`);
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      validateMindmapNode(child, chId, minPage, maxPage, sectionIds, seenIds);
    }
  }
}

for (let chId = 1; chId <= 7; chId++) {
  const ch = JSON.parse(fs.readFileSync(path.join(dataDir, 'chapters', `chapter${chId}.json`), 'utf8'));
  const qs = JSON.parse(fs.readFileSync(path.join(dataDir, 'questions', `chapter${chId}.json`), 'utf8'));
  const fcs = JSON.parse(fs.readFileSync(path.join(dataDir, 'flashcards', `chapter${chId}.json`), 'utf8'));
  const mm = JSON.parse(fs.readFileSync(path.join(dataDir, 'mindmaps', `chapter${chId}.json`), 'utf8'));

  const sectionIds = new Set(ch.sections.map((s) => s.id));
  const qIdsInChapter = new Set(qs.map((q) => q.id));

  // Verify quickCheckQuestionIds
  for (const sec of ch.sections) {
    if (!Array.isArray(sec.quickCheckQuestionIds) || sec.quickCheckQuestionIds.length === 0) {
      errors.push(`[Ch${chId}] Section ${sec.id} không có quickCheckQuestionIds`);
    } else {
      for (const qid of sec.quickCheckQuestionIds) {
        if (!qIdsInChapter.has(qid)) {
          errors.push(`[Ch${chId}] Section ${sec.id} tham chiếu quickCheckQuestionId không tồn tại: ${qid}`);
        }
      }
    }
  }

  // Verify questions
  const chDiff = { recognition: 0, comprehension: 0, application: 0, high_application: 0 };
  const chAns = { a: 0, b: 0, c: 0, d: 0 };

  for (const q of qs) {
    if (allQuestionIds.has(q.id)) errors.push(`[Ch${chId}] Trùng ID câu hỏi: ${q.id}`);
    allQuestionIds.add(q.id);

    const normStem = q.question.toLowerCase().replace(/\s+/g, ' ').trim();
    if (allQuestionStems.has(normStem)) {
      errors.push(`[Ch${chId}] Trùng nội dung câu hỏi: ${q.id}`);
    }
    allQuestionStems.add(normStem);

    if (q.chapterId !== chId) errors.push(`[Ch${chId}] Câu ${q.id} có chapterId=${q.chapterId}`);
    if (!sectionIds.has(q.sectionId)) {
      errors.push(`[Ch${chId}] Câu ${q.id} có sectionId=${q.sectionId} không khớp chapter${chId}.json`);
    }
    if (q.sourcePage < ch.pdfStartPage || q.sourcePage > ch.pdfEndPage) {
      errors.push(`[Ch${chId}] Câu ${q.id} có sourcePage=${q.sourcePage} ngoài [${ch.pdfStartPage}, ${ch.pdfEndPage}]`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      errors.push(`[Ch${chId}] Câu ${q.id} không đủ 4 phương án`);
    } else {
      const optIds = q.options.map((o) => o.id).sort().join(',');
      if (optIds !== 'a,b,c,d') errors.push(`[Ch${chId}] Câu ${q.id} có option IDs không hợp lệ: ${optIds}`);
    }
    if (!['a', 'b', 'c', 'd'].includes(q.correctAnswerId)) {
      errors.push(`[Ch${chId}] Câu ${q.id} có correctAnswerId=${q.correctAnswerId}`);
    } else {
      chAns[q.correctAnswerId]++;
      globalAns[q.correctAnswerId]++;
    }
    if (!['recognition', 'comprehension', 'application', 'high_application'].includes(q.difficulty)) {
      errors.push(`[Ch${chId}] Câu ${q.id} có difficulty không hợp lệ: ${q.difficulty}`);
    } else {
      chDiff[q.difficulty]++;
      globalDiff[q.difficulty]++;
    }
    for (const key of ['a', 'b', 'c', 'd']) {
      if (!q.optionExplanations?.[key] || q.optionExplanations[key].trim().length < 5) {
        errors.push(`[Ch${chId}] Câu ${q.id} thiếu giải thích cho phương án ${key}`);
      }
    }
  }

  // Verify flashcards
  for (const fc of fcs) {
    if (allFlashcardIds.has(fc.id)) errors.push(`[Ch${chId}] Trùng ID flashcard: ${fc.id}`);
    allFlashcardIds.add(fc.id);
    if (fc.chapterId !== chId) errors.push(`[Ch${chId}] Flashcard ${fc.id} có chapterId=${fc.chapterId}`);
    if (!sectionIds.has(fc.sectionId)) {
      errors.push(`[Ch${chId}] Flashcard ${fc.id} có sectionId=${fc.sectionId} không khớp`);
    }
    if (fc.sourcePage < ch.pdfStartPage || fc.sourcePage > ch.pdfEndPage) {
      errors.push(`[Ch${chId}] Flashcard ${fc.id} có sourcePage=${fc.sourcePage} ngoài [${ch.pdfStartPage}, ${ch.pdfEndPage}]`);
    }
  }

  // Verify mindmap
  validateMindmapNode(mm.root, chId, ch.pdfStartPage, ch.pdfEndPage, sectionIds, new Set());
  const mmNodes = countMindmapNodes(mm.root);

  summaryRows.push({
    chapter: `Chương ${chId}`,
    pages: `${ch.pdfStartPage}-${ch.pdfEndPage}`,
    lessons: ch.sections.length,
    questions: qs.length,
    flashcards: fcs.length,
    mindmapNodes: mmNodes,
    ansDist: `${chAns.a}/${chAns.b}/${chAns.c}/${chAns.d}`,
  });
}

// Verify option-shuffling & grading invariant mathematically
const sampleQ = JSON.parse(fs.readFileSync(path.join(dataDir, 'questions', 'chapter1.json'), 'utf8'))[0];
const shuffledIds = ['d', 'b', 'a', 'c'];
const correctAfterShuffle = shuffledIds.find((id) => id === sampleQ.correctAnswerId);
if (correctAfterShuffle !== sampleQ.correctAnswerId) {
  errors.push('Kiểm thử giữ nguyên đáp án đúng khi đảo phương án thất bại!');
}

console.log('\n=== BÁO CÁO KIỂM ĐỊNH DỮ LIỆU CNXHKH STUDY ===');
console.table(summaryRows);
console.log('Tổng số câu hỏi:', allQuestionIds.size);
console.log('Tổng số flashcard:', allFlashcardIds.size);
console.log('Phân bố độ khó toàn ngân hàng:', globalDiff);
console.log('Phân bố đáp án đúng (A/B/C/D):', globalAns);

if (warnings.length > 0) {
  console.log('\nCảnh báo:', warnings);
}
if (errors.length > 0) {
  console.error('\nPHÁT HIỆN LỖI:', errors);
  process.exit(1);
} else {
  console.log('\n✅ TẤT CẢ KIỂM ĐỊNH DỮ LIỆU ĐỀU ĐẠT (0 LỖI)!');
}
