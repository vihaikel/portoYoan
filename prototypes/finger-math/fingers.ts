import type { Hand, Point } from '../../lib/landmarks.ts';

// Sama dengan src/fingers.js di repo aslinya.
const WRIST = 0;
const PINKY_BASE = 17;
/** Ujung jari dan sendi tengah untuk telunjuk, tengah, manis, dan kelingking. */
const FINGERS = [[8, 6], [12, 10], [16, 14], [20, 18]] as const;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function countFingers(hand: Hand): number {
  const raised = FINGERS.filter(([tip, middle]) => distance(hand[tip], hand[WRIST]) > distance(hand[middle], hand[WRIST]));
  const thumb = distance(hand[4], hand[PINKY_BASE]) > distance(hand[3], hand[PINKY_BASE]);
  return raised.length + (thumb ? 1 : 0);
}

/** Null jika tidak ada tangan, berbeda dari kepalan yang berarti 0. */
export function countAllHands(hands: readonly Hand[]): number | null {
  return hands.length ? hands.reduce((sum, hand) => sum + countFingers(hand), 0) : null;
}

const WINDOW = 10;
const HOLD_MS = 1000;

/** Mengambil suara terbanyak dari 10 gambar terakhir. Progress mencapai 1 setelah bacaannya tetap selama 1 detik. */
export function createVoter() {
  let frames: (number | null)[] = [];
  let current: number | null = null;
  let since = 0;

  function majority(): number | null {
    const tally = new Map<number | null, number>();
    for (const value of frames) tally.set(value, (tally.get(value) ?? 0) + 1);
    let best: number | null = null;
    let most = 0;
    for (const [value, votes] of tally) if (votes > most) [best, most] = [value, votes];
    return best;
  }

  return {
    push(count: number | null, now: number): { value: number | null; progress: number } {
      frames = [...frames, count].slice(-WINDOW);
      const value = majority();
      if (value !== current) [current, since] = [value, now];
      return { value, progress: value === null ? 0 : Math.min(1, (now - since) / HOLD_MS) };
    },
    reset() {
      frames = [];
      current = null;
      since = 0;
    },
  };
}
