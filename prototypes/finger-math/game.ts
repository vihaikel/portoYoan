// Sama dengan src/game.js di repo aslinya.
export const QUESTIONS_PER_ROUND = 10;
export const MAX_TOWER = 10;

/** Batas waktu dalam detik per soal. */
export const LEVELS = {
  1: { name: 'Penjumlahan sampai 5', timeLimit: null },
  2: { name: 'Penjumlahan sampai 10', timeLimit: null },
  3: { name: 'Pengurangan', timeLimit: 20 },
  4: { name: 'Campuran', timeLimit: 15 },
} as const;

export type Level = keyof typeof LEVELS;
export type Question = { a: number; b: number; op: '+' | '−'; answer: number; text: string };
/** given bernilai null jika waktunya habis. */
export type Answered = { text: string; answer: number; given: number | null; correct: boolean; points: number };
export type Round = {
  level: Level;
  random: () => number;
  score: number;
  tower: number;
  history: Answered[];
  /** Null setelah soal terakhir dijawab. */
  question: Question | null;
};

const between = (min: number, max: number, random: () => number) => min + Math.floor(random() * (max - min + 1));

function addition(maxSum: number, random: () => number): Question {
  const answer = between(1, maxSum, random);
  const a = between(0, answer, random);
  return { a, b: answer - a, op: '+', answer, text: `${a} + ${answer - a}` };
}

function subtraction(random: () => number): Question {
  const a = between(1, 10, random);
  const b = between(0, a, random);
  return { a, b, op: '−', answer: a - b, text: `${a} − ${b}` };
}

export function makeQuestion(level: Level, previous: Question | null = null, random = Math.random): Question {
  const make = () => {
    if (level === 1) return addition(5, random);
    if (level === 2) return addition(10, random);
    if (level === 3) return subtraction(random);
    return random() < 0.5 ? addition(10, random) : subtraction(random);
  };
  let question = make();
  while (question.text === previous?.text) question = make();
  return question;
}

export function pointsFor(correct: boolean, elapsedMs: number): number {
  if (!correct) return 0;
  return elapsedMs < 5000 ? 15 : 10;
}

export function createRound(level: Level, random = Math.random): Round {
  return { level, random, score: 0, tower: 0, history: [], question: makeQuestion(level, null, random) };
}

export function submitAnswer(round: Round, given: number | null, elapsedMs: number): Answered {
  const question = round.question;
  if (!question) throw new Error('Rondenya sudah selesai');
  const correct = given === question.answer;
  const answered = { text: question.text, answer: question.answer, given, correct, points: pointsFor(correct, elapsedMs) };
  round.history = [...round.history, answered];
  round.score += answered.points;
  round.tower = correct ? Math.min(round.tower + 1, MAX_TOWER) : Math.max(round.tower - 1, 0);
  round.question = round.history.length < QUESTIONS_PER_ROUND ? makeQuestion(round.level, question, round.random) : null;
  return answered;
}

export function roundStats(round: { history: readonly Answered[] }): { correct: number; wrong: number; percent: number } {
  const total = round.history.length;
  const correct = round.history.filter((h) => h.correct).length;
  return { correct, wrong: total - correct, percent: total ? Math.round((correct / total) * 100) : 0 };
}
