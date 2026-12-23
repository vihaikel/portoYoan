/** Aturan dari main.py, fruit.py, utils.py, dan config.py. Satuannya piksel arena 800x600 dan langkah 1/30 detik. */
export const WIDTH = 800;
export const HEIGHT = 600;
export const FPS = 30;
export const RADIUS = 35;
export const GRAVITY = 0.6;
export const POINTS_CUT = 10;
export const POINTS_MISSED = 5;
export const POINTS_PER_LEVEL = 150;
/** Jumlah gambar buah yang berbeda. */
export const KINDS = 5;

/** Di versi Python rumusnya max(12, 10 - (level - 1) * 4), jadi selalu 12. */
const SPAWN_INTERVAL = 12;
const MAX_TRAIL = 8;
/** Setengah detik. Saat jari berayun cepat, gambarnya kabur dan pembacaannya bisa hilang selama itu. */
export const MAX_LOST_STEPS = 15;

export type Tip = { x: number; y: number };
export type Fruit = Tip & { id: number; vx: number; vy: number; kind: number };
export type Step = { cut: Fruit[]; levelUp: boolean };

export function throwFruit(id: number, level: number, random: () => number): Fruit {
  const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
  const bonus = (level - 1) * 1.5;
  return {
    id,
    x: between(100, WIDTH - 100),
    y: HEIGHT + RADIUS,
    vx: between(Math.trunc(-4 - bonus), Math.trunc(4 + bonus)),
    vy: between(Math.trunc(-18 - bonus), Math.trunc(-14 - bonus)),
    kind: between(0, KINDS - 1),
  };
}

/** Apakah garis tebasan menyentuh lingkaran buah. */
export function cuts(from: Tip, to: Tip, fruit: Tip): boolean {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = dx * dx + dy * dy;
  const along = length === 0 ? 0 : ((fruit.x - from.x) * dx + (fruit.y - from.y) * dy) / length;
  const t = Math.max(0, Math.min(1, along));
  return Math.hypot(fruit.x - (from.x + t * dx), fruit.y - (from.y + t * dy)) <= RADIUS;
}

export function createGame(random = Math.random) {
  let fruits: Fruit[] = [];
  let trail: Tip[] = [];
  let score = 0;
  let level = 1;
  let sinceSpawn = 0;
  let thrown = 0;
  let lost = 0;

  function breakTrail() {
    trail = [];
  }

  return {
    get fruits() {
      return fruits;
    },
    get trail(): readonly Tip[] {
      return trail;
    },
    get score() {
      return score;
    },
    get level() {
      return level;
    },
    breakTrail,

    /** Posisi telunjuk di langkah ini. Berbeda dari versi Python, jejaknya putus jika tangannya hilang. */
    move(tip: Tip | null) {
      lost = tip ? 0 : lost + 1;
      if (tip) trail = [...trail, tip].slice(-MAX_TRAIL);
      else if (lost > MAX_LOST_STEPS) breakTrail();
    },

    step(): Step {
      const reached = Math.floor(score / POINTS_PER_LEVEL) + 1;
      if (reached > level) {
        level = reached;
        fruits = [];
        return { cut: [], levelUp: true };
      }

      sinceSpawn += 1;
      if (sinceSpawn > SPAWN_INTERVAL) {
        fruits.push(throwFruit(++thrown, level, random));
        sinceSpawn = 0;
      }

      const [from, to] = trail.slice(-2);
      const cut: Fruit[] = [];
      fruits = fruits.filter((fruit) => {
        fruit.x += fruit.vx;
        fruit.y += fruit.vy;
        fruit.vy += GRAVITY;
        if (to && lost === 0 && cuts(from, to, fruit)) {
          score += POINTS_CUT;
          cut.push(fruit);
          return false;
        }
        if (fruit.y - RADIUS > HEIGHT + 50) {
          score -= POINTS_MISSED;
          return false;
        }
        return true;
      });
      return { cut, levelUp: false };
    },
  };
}
