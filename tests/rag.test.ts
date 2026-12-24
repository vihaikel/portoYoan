import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PROJECTS } from '../content/projects.ts';
import { pageLabel, verdict } from '../prototypes/rag/questions.ts';
import type { Question } from '../prototypes/rag/questions.ts';

const questions: Question[] = JSON.parse(readFileSync('public/data/rag.json', 'utf8'));

test('hasil di deskripsi sama dengan 20 pertanyaan yang ditampilkan', () => {
  const inDocument = questions.filter((q) => q.inDocument);
  const outside = questions.filter((q) => !q.inDocument);
  assert.equal(questions.length, 20);
  assert.equal(
    PROJECTS.rag.result,
    `${inDocument.filter((q) => q.correct).length} dari ${inDocument.length} jawaban sesuai acuan. ` +
      `${outside.filter((q) => q.answer === null).length} dari ${outside.length} pertanyaan di luar pedoman ditolak.`,
  );
});

test('setiap jawaban punya sumber, dan yang tidak ditemukan tidak punya', () => {
  for (const q of questions) {
    assert.equal(q.sources.length > 0, q.answer !== null, q.question);
    for (const s of q.sources) assert.ok(s.chunks.length > 0 && s.chunks.every(Boolean), q.question);
  }
});

test('keterangan membedakan tepat, salah, ditolak, dan gagal', () => {
  const starts = questions.map((q) => verdict(q).split(/[,.]/)[0]);
  const count = (start: string) => starts.filter((s) => s === `Penilaian: ${start}`).length;
  assert.deepEqual(
    [count('sesuai jawaban acuan'), count('tidak sesuai jawaban acuan'), count('tepat'), count('gagal')],
    [14, 1, 4, 1],
  );
});

test('label halaman', () => {
  assert.equal(pageLabel({ pdfPage: 113, printedPage: 95, ocr: false, chunks: [] }), 'Hlm. 95 (PDF 113)');
  assert.equal(pageLabel({ pdfPage: 154, printedPage: null, ocr: true, chunks: [] }), 'PDF 154, hasil OCR');
});

test('halaman yang ditampilkan bebas dari data pribadi', () => {
  const text = questions.flatMap((q) => q.sources.flatMap((s) => s.chunks)).join('\n');
  assert.doesNotMatch(text, /\bNI[PM]\b[\s.:]*\d|Prof\.|\bDr\.|S\.\w+\.|M\.\w+\.|@|\d{9,}|�/);
  // Nama pejabat ada di bagian pengesahan.
  assert.doesNotMatch(text, /\bttd\b|Ditetapkan di|REKTOR/);
});
