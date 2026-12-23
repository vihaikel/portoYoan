import { FPS, HEIGHT, MAX_LOST_STEPS, WIDTH, createGame } from './game.ts';
import type { Fruit, Tip } from './game.ts';

export type Mode = 'camera' | 'pointer';

export type View = {
  /** guide menunggu telunjuk pertama, away berhenti karena telunjuknya lama tidak terlihat. */
  stage: 'guide' | 'playing' | 'away' | 'paused' | 'levelup';
  score: number;
  level: number;
  /** Telunjuknya terlihat, atau baru hilang sebentar. */
  seen: boolean;
};

const STEP_MS = 1000 / FPS;
const AWAY_AFTER_STEPS = 5 * FPS;
/** Browser berhenti menggambar saat tabnya tersembunyi. Waktu itu tidak dihitung. */
const LONGEST_TICK_MS = 100;

/** Alur permainan tanpa kamera dan tampilannya, supaya bisa diuji. */
export function createSession(mode: Mode, random = Math.random) {
  const game = createGame(random);
  let stage: View['stage'] = mode === 'camera' ? 'guide' : 'playing';
  let tip: Tip | null = null;
  let previousTick: number | null = null;
  let owed = 0;
  let sinceTip = 0;

  function step(): Fruit[] {
    game.move(tip);
    sinceTip = tip ? 0 : sinceTip + 1;
    if (tip && (stage === 'guide' || stage === 'away')) stage = 'playing';
    if (stage !== 'playing') return [];
    if (sinceTip > AWAY_AFTER_STEPS) {
      stage = 'away';
      return [];
    }
    const { cut, levelUp } = game.step();
    if (levelUp) stage = 'levelup';
    return cut;
  }

  return {
    game,
    /** Posisi telunjuk terbaru, untuk kursor. Jejaknya menyusul di langkah berikutnya. */
    tip: () => tip,
    /** null jika tidak terlihat di kamera. */
    point(next: Tip | null) {
      tip = next;
    },
    /** Jari diangkat dari layar atau mouse keluar arena. */
    lift() {
      tip = null;
      game.breakTrail();
    },
    pause() {
      if (stage === 'playing') stage = 'paused';
    },
    resume() {
      if (stage === 'guide') return;
      stage = 'playing';
      sinceTip = 0;
    },
    /** Dipanggil setiap gambar. Hasilnya buah yang baru terpotong. */
    tick(now: number): Fruit[] {
      owed += Math.min(now - (previousTick ?? now), LONGEST_TICK_MS);
      previousTick = now;
      const cut: Fruit[] = [];
      // Kelonggaran kecil untuk pembulatan waktu.
      while (owed >= STEP_MS - 0.01) {
        owed -= STEP_MS;
        cut.push(...step());
      }
      return cut;
    },
    /** 0 sampai 1, seberapa jauh waktu sekarang di antara dua langkah. */
    between: () => (stage === 'playing' ? Math.max(0, owed / STEP_MS) : 1),
    view: (): View => ({ stage, score: game.score, level: game.level, seen: tip !== null || (sinceTip > 0 && sinceTip <= MAX_LOST_STEPS) }),
  };
}

/**
 * Bagian kamera yang menjadi arena, dalam piksel video. Hanya 70% atas dan tengah, karena buahnya sering terbang
 * rendah. Kalau seluruh gambar dipakai, telapaknya sudah keluar kamera saat telunjuk menyentuh buah itu, dan
 * tangannya tidak terbaca lagi. Angka 1/0.7 yang sama ada di .arena video di globals.css.
 */
const VISIBLE = 0.7;

export function visibleCamera(videoWidth: number, videoHeight: number) {
  const whole = Math.min(videoWidth, (videoHeight * WIDTH) / HEIGHT);
  const wholeHeight = (whole * HEIGHT) / WIDTH;
  return {
    x: Math.round((videoWidth - whole * VISIBLE) / 2),
    y: Math.round((videoHeight - wholeHeight) / 2),
    width: Math.round(whole * VISIBLE),
    height: Math.round(wholeHeight * VISIBLE),
  };
}

/** Titik kamera (0 sampai 1) ke arena, dicerminkan. */
export function toArena(point: Tip, videoWidth: number, videoHeight: number): Tip {
  const seen = visibleCamera(videoWidth, videoHeight);
  return {
    x: WIDTH - ((point.x * videoWidth - seen.x) / seen.width) * WIDTH,
    y: ((point.y * videoHeight - seen.y) / seen.height) * HEIGHT,
  };
}
