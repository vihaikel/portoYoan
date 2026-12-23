import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { test } from 'node:test';
import type { Hand } from '../lib/landmarks.ts';
import { HANDS_BYTES } from '../lib/useHands.ts';
import { countAllHands, countFingers, createVoter } from '../prototypes/finger-math/fingers.ts';
import { LEVELS, createRound, makeQuestion, pointsFor, roundStats, submitAnswer } from '../prototypes/finger-math/game.ts';
import type { Level } from '../prototypes/finger-math/game.ts';
import { createSession } from '../prototypes/finger-math/session.ts';

const ALL_LEVELS = Object.keys(LEVELS).map(Number) as Level[];

/** Tangan sintetis: pergelangan di (0,0), jari menghadap ke atas. 0 jempol, 4 kelingking. */
function hand(...raised: number[]): Hand {
  const points = Array.from({ length: 21 }, () => ({ x: 0, y: 0, z: 0 }));
  points[17] = { x: -0.3, y: -0.4, z: 0 };
  points[3] = { x: 0.25, y: -0.2, z: 0 };
  points[4] = raised.includes(0) ? { x: 0.4, y: -0.3, z: 0 } : { x: 0, y: -0.35, z: 0 };
  [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, middle], i) => {
    const x = -0.2 + i * 0.1;
    points[middle] = { x, y: -0.5, z: 0 };
    points[tip] = { x, y: raised.includes(i + 1) ? -0.8 : -0.3, z: 0 };
  });
  return points;
}

test('menghitung jari di satu dan dua tangan', () => {
  assert.equal(countFingers(hand(0, 1, 2, 3, 4)), 5);
  assert.equal(countFingers(hand()), 0);
  assert.equal(countFingers(hand(1, 2)), 2);
  assert.equal(countAllHands([hand(0, 1, 2, 3, 4), hand(1, 2)]), 7);
  assert.equal(countAllHands([hand()]), 0);
  assert.equal(countAllHands([]), null);
});

test('bacaan yang berkedip sekali tetap terkunci setelah 1 detik', () => {
  const voter = createVoter();
  let reading = voter.push(3, 0);
  for (let t = 50; t <= 1000; t += 50) reading = voter.push(t === 500 ? 9 : 3, t);
  assert.deepEqual(reading, { value: 3, progress: 1 });
  voter.reset();
  assert.deepEqual(voter.push(null, 2000), { value: null, progress: 0 });
});

test('soal sesuai level dan tidak berulang', () => {
  for (const level of ALL_LEVELS) {
    let previous = makeQuestion(level);
    for (let i = 0; i < 1000; i++) {
      const question = makeQuestion(level, previous);
      const { a, b, op, answer } = question;
      assert.notEqual(question.text, previous.text);
      assert.equal(op === '+' ? a + b : a - b, answer);
      assert.ok(answer >= 0 && answer <= (level === 1 ? 5 : 10), question.text);
      if (level <= 2) assert.equal(op, '+');
      if (level === 3) assert.equal(op, '−');
      previous = question;
    }
  }
});

test('skor, menara, dan statistik satu ronde', () => {
  assert.deepEqual([pointsFor(true, 3000), pointsFor(true, 6000), pointsFor(false, 1000)], [15, 10, 0]);
  const round = createRound(4);
  for (const plan of ['benar', 'benar', 'salah', 'habis', 'benar', 'benar', 'benar', 'salah', 'benar', 'habis']) {
    const { answer } = round.question!;
    submitAnswer(round, plan === 'benar' ? answer : plan === 'salah' ? (answer + 1) % 11 : null, 6000);
  }
  assert.equal(round.question, null);
  assert.deepEqual(roundStats(round), { correct: 6, wrong: 4, percent: 60 });
  assert.equal(round.score, 60);
  assert.equal(round.tower, 2);
});

/** Menjalankan sesi seperti kamera 20 gambar per detik. */
function play(session: ReturnType<typeof createSession>, from: number, ms: number, count?: number | null) {
  for (let t = from; t <= from + ms; t += 50) session.tick(t, count);
  return from + ms;
}

test('dengan kamera, ronde mulai setelah tangan terlihat 1 detik', () => {
  const session = createSession(1, 'camera');
  let now = play(session, 0, 3000, null);
  assert.equal(session.view().stage, 'guide');
  now = play(session, now, 900, 2);
  assert.equal(session.view().stage, 'guide');
  play(session, now, 200, 2);
  assert.equal(session.view().stage, 'playing');
});

test('menahan jari 1 detik menjawab, lalu jarinya harus diganti dulu', () => {
  const session = createSession(2, 'camera');
  let now = play(session, 0, 1100, null);
  now = play(session, now, 1100, 7);
  const wrong = session.view().question!.answer === 3 ? 4 : 3;
  now = play(session, now, 1700, wrong);
  assert.equal(session.view().stage, 'feedback');
  assert.equal(session.view().last?.given, wrong);
  now = play(session, now, 2100, wrong);
  assert.equal(session.view().stage, 'playing');
  // Tangan yang sama tidak langsung menjawab soal berikutnya.
  now = play(session, now, 3000, wrong);
  assert.equal(session.view().stage, 'playing');
  assert.equal(session.view().ready, false);
  play(session, now, 2000, wrong + 1);
  assert.equal(session.view().last?.given, wrong + 1);
});

test('permainan berhenti sementara saat tangan hilang 5 detik, waktunya ikut berhenti', () => {
  const session = createSession(3, 'camera');
  let now = play(session, 0, 1100, 0);
  now = play(session, now, 5200, null);
  assert.equal(session.view().stage, 'paused');
  const left = session.view().secondsLeft;
  now = play(session, now, 60_000, null);
  assert.equal(session.view().stage, 'paused');
  play(session, now, 100, 2);
  assert.equal(session.view().stage, 'playing');
  assert.equal(session.view().secondsLeft, left);
});

test('waktu habis dihitung salah, kecuali selama halamannya tidak terlihat', () => {
  const session = createSession(3, 'keyboard');
  let now = play(session, 0, 1000);
  // Browser menghentikan gambar saat tab disembunyikan, lalu lanjut 10 menit kemudian.
  now = play(session, now + 600_000, 1000);
  assert.equal(session.view().stage, 'playing');
  play(session, now, 19_000);
  assert.deepEqual([session.view().stage, session.view().last?.given], ['feedback', null]);
});

test('tanpa kamera, sepuluh jawaban benar memenuhi menara', () => {
  const session = createSession(4, 'keyboard');
  let now = play(session, 0, 100);
  for (let i = 0; i < 10; i++) {
    session.answer(session.view().question!.answer);
    // Jawaban kedua selama pesan masih tampil diabaikan.
    session.answer(99);
    now = play(session, now, 800);
  }
  const { stage, score, tower, history } = session.view();
  assert.deepEqual([stage, score, tower, history.length], ['result', 150, 10, 10]);
  session.answer(1);
  assert.equal(session.view().history.length, 10);
});

test('ukuran unduhan di tombol sama dengan berkasnya', () => {
  const engine = 'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal';
  const files = [`${engine}.js`, `${engine}.wasm`, 'public/model/hand_landmarker.task'];
  assert.equal(files.reduce((sum, file) => sum + statSync(file).size, 0), HANDS_BYTES);
});
