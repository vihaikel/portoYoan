import { createVoter } from './fingers.ts';
import { LEVELS, createRound, submitAnswer } from './game.ts';
import type { Answered, Level, Question } from './game.ts';

export type Mode = 'camera' | 'keyboard';

export type View = {
  stage: 'guide' | 'playing' | 'feedback' | 'paused' | 'result';
  /** Soal yang sedang tampil. Selama pesan benar atau salah, ini masih soal yang baru dijawab. */
  question: Question | null;
  score: number;
  tower: number;
  history: readonly Answered[];
  last: Answered | null;
  /** Jumlah jari yang terbaca. */
  reading: number | null;
  /** 0 sampai 1, lama jarinya sudah ditahan. */
  progress: number;
  /** Salah jika jarinya masih sama dengan jawaban sebelumnya dan harus diganti dulu. */
  ready: boolean;
  secondsLeft: number | null;
};

const GUIDE_MS = 1000;
const PAUSE_AFTER_MS = 5000;
const CORRECT_MS = 700;
const WRONG_MS = 2000;
/** Browser berhenti menggambar saat tabnya tersembunyi. Waktu itu tidak dihitung. */
const LONGEST_STEP_MS = 100;

/** Alur permainan dari src/main.js, tanpa kamera dan tampilannya supaya bisa diuji. */
export function createSession(level: Level, mode: Mode, random = Math.random) {
  const round = createRound(level, random);
  const voter = createVoter();
  let stage: View['stage'] = mode === 'camera' ? 'guide' : 'playing';
  let question = round.question;
  let reading: number | null = null;
  let progress = 0;
  let ready = false;
  let lastLocked: number | null | undefined;
  let previousTick: number | null = null;
  let elapsed = 0;
  let sinceHand = 0;
  let sinceGuide = 0;
  let feedbackLeft = 0;

  function nextQuestion() {
    question = round.question;
    if (!question) {
      stage = 'result';
      return;
    }
    stage = 'playing';
    elapsed = 0;
    sinceHand = 0;
    ready = false;
    reading = null;
    progress = 0;
    voter.reset();
  }

  function answer(given: number | null) {
    if (stage !== 'playing') return;
    const { correct } = submitAnswer(round, given, elapsed);
    lastLocked = given;
    stage = 'feedback';
    feedbackLeft = correct ? CORRECT_MS : WRONG_MS;
  }

  function step(now: number, passed: number, count: number | null | undefined) {
    elapsed += passed;
    const limit = LEVELS[level].timeLimit;
    if (limit !== null && elapsed >= limit * 1000) return answer(null);
    if (mode === 'keyboard') return;
    sinceHand = typeof count === 'number' ? 0 : sinceHand + passed;
    if (sinceHand > PAUSE_AFTER_MS) {
      stage = 'paused';
      return;
    }
    if (count === undefined) return;
    const vote = voter.push(count, now);
    if (vote.value !== lastLocked) ready = true;
    reading = vote.value;
    progress = ready ? vote.progress : 0;
    if (progress === 1) answer(vote.value);
  }

  return {
    /** Dipanggil setiap gambar. count undefined berarti belum ada gambar kamera baru, null berarti tidak ada tangan. */
    tick(now: number, count?: number | null) {
      const passed = Math.min(now - (previousTick ?? now), LONGEST_STEP_MS);
      previousTick = now;
      if (stage === 'guide') {
        if (count === null) sinceGuide = 0;
        else if (count !== undefined || sinceGuide > 0) sinceGuide += passed;
        if (sinceGuide >= GUIDE_MS) nextQuestion();
      } else if (stage === 'playing') step(now, passed, count);
      else if (stage === 'paused') {
        if (typeof count !== 'number') return;
        stage = 'playing';
        sinceHand = 0;
      } else if (stage === 'feedback') {
        feedbackLeft -= passed;
        if (feedbackLeft <= 0) nextQuestion();
      }
    },
    answer,
    view(): View {
      const limit = LEVELS[level].timeLimit;
      return {
        stage, question, reading, progress, ready,
        score: round.score,
        tower: round.tower,
        history: round.history,
        last: round.history.at(-1) ?? null,
        secondsLeft: limit === null ? null : Math.max(0, Math.ceil(limit - elapsed / 1000)),
      };
    },
  };
}
