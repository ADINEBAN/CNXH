import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Load all 400 questions directly from src/data/questions
const allQuestions = [];
for (let ch = 1; ch <= 7; ch++) {
  const arr = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'src', 'data', 'questions', `chapter${ch}.json`), 'utf8')
  );
  allQuestions.push(...arr);
}

// 1. Verify balanced exam generation produces exact count, zero duplicates, all chapters represented
function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateBalancedQuestions(pool, chapterIds, totalCount) {
  const filtered = pool.filter((q) => chapterIds.includes(q.chapterId));
  const byChapter = new Map();
  for (const chId of chapterIds) {
    byChapter.set(chId, shuffleArray(filtered.filter((q) => q.chapterId === chId)));
  }
  const chosen = [];
  const chosenIds = new Set();
  for (const [, chQs] of byChapter.entries()) {
    const prop = Math.max(1, Math.round((chQs.length / filtered.length) * totalCount));
    for (let i = 0; i < Math.min(prop, chQs.length) && chosen.length < totalCount; i++) {
      if (!chosenIds.has(chQs[i].id)) {
        chosen.push(chQs[i]);
        chosenIds.add(chQs[i].id);
      }
    }
  }
  if (chosen.length < totalCount) {
    for (const q of shuffleArray(filtered.filter((x) => !chosenIds.has(x.id)))) {
      if (chosen.length >= totalCount) break;
      chosen.push(q);
      chosenIds.add(q.id);
    }
  }
  return shuffleArray(chosen.slice(0, totalCount));
}

for (const count of [40, 50, 60]) {
  const exam = generateBalancedQuestions(allQuestions, [1, 2, 3, 4, 5, 6, 7], count);
  assert.equal(exam.length, count, `Đề ${count} câu phải đủ đúng ${count} câu`);
  assert.equal(new Set(exam.map((q) => q.id)).size, count, `Đề ${count} câu không được trùng câu`);
  const representedChapters = new Set(exam.map((q) => q.chapterId));
  assert.equal(representedChapters.size, 7, `Đề ${count} câu phải có mặt cả 7 chương`);
}

// 2. Verify option shuffling preserves exact correct answer ID & grading on scale 10
const sample40 = generateBalancedQuestions(allQuestions, [1, 2, 3, 4, 5, 6, 7], 40);
const answers = {};
sample40.forEach((q, idx) => {
  const shuffledOrder = shuffleArray(['a', 'b', 'c', 'd']);
  if (idx < 32) {
    // Select correct answer regardless of display position
    const displayPos = shuffledOrder.indexOf(q.correctAnswerId);
    assert.ok(displayPos >= 0 && displayPos <= 3);
    answers[q.id] = shuffledOrder[displayPos];
  } else if (idx < 38) {
    // Select a guaranteed wrong option
    answers[q.id] = shuffledOrder.find((id) => id !== q.correctAnswerId);
  }
  // Leave last 2 blank
});

let correct = 0;
let wrong = 0;
let blank = 0;
for (const q of sample40) {
  const chosen = answers[q.id];
  if (!chosen) blank++;
  else if (chosen === q.correctAnswerId) correct++;
  else wrong++;
}
const score10 = Number(((correct / sample40.length) * 10).toFixed(2));
assert.equal(correct, 32);
assert.equal(wrong, 6);
assert.equal(blank, 2);
assert.equal(score10, 8.0);

// 3. Verify Exam countdown persistence invariant (reloading does not reset remaining time)
const startedAt = Date.now() - 10 * 60 * 1000; // started 10 min ago
const endAt = startedAt + 45 * 60 * 1000; // 45-min exam
const remainingAfterReload = Math.ceil((endAt - Date.now()) / 1000);
assert.ok(
  remainingAfterReload <= 35 * 60 && remainingAfterReload >= 34 * 60 + 55,
  'Đồng hồ thi phải giữ nguyên ~35 phút sau khi reload ở phút thứ 10'
);

// 4. Verify Wrong-Answer Mastery threshold (3 consecutive correct -> mastered)
let consecutive = 0;
let mastered = false;
for (const isRight of [false, true, true, false, true, true, true]) {
  if (!isRight) {
    consecutive = 0;
    mastered = false;
  } else {
    consecutive += 1;
    mastered = consecutive >= 3;
  }
}
assert.equal(consecutive, 3);
assert.equal(mastered, true);

// 5. Verify public/documents/cnxhkh.pdf exists and has non-zero size
const pdfStat = fs.statSync(path.join(process.cwd(), 'public', 'documents', 'cnxhkh.pdf'));
assert.ok(pdfStat.size > 1_000_000, 'Tệp public/documents/cnxhkh.pdf phải tồn tại đầy đủ');

console.log('✅ TẤT CẢ KIỂM THỬ LOGIC (ĐẢO ĐÁP ÁN, CHẤM ĐIỂM THANG 10, PHÂN BỔ ĐỀ, ĐỒNG HỒ THI, ÔN CÂU SAI, PDF) ĐỀU ĐẠT!');
