/** Kecerahan titik 0 sampai 1. Jarak antartitik di layar ada di Wallpaper.tsx. */
export type Star = { col: number; row: number; light: number; phase: number; speed: number };

export type Scene = {
  /** Bulan dan gunung. 0 untuk langit kosong. */
  base: Float32Array;
  /** 1 jika titiknya langit, termasuk bulan. Awan lewat di sini. */
  isSky: Uint8Array;
  stars: Star[];
  moon: { col: number; row: number; radius: number };
};

export const CLOUD_MAX = 0.48;

const TURN = Math.PI * 2;
const STAR_SHARE = 0.008;
const MOON = { y: 0.2, radius: 0.1 };
const CRATERS = [[-0.04, -0.04, 0.02], [0.04, 0.04, 0.028], [-0.01, 0.06, 0.014]] as const;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Angka acak yang selalu sama untuk titik yang sama. */
function hash(x: number, y: number): number {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = ease(x - i);
  const v = ease(y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

const layered = (x: number, y: number) =>
  noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;

type Mountain = {
  /** Letak puncak: bagian dari lebar layar, dan bagian dari tinggi layar. */
  at: number;
  top: number;
  slope: number;
  snow: number;
  /** Sisi yang menghadap bulan lebih terang. */
  lit: number;
  shade: number;
};

/** Dari yang paling dekat. Yang jauh lebih rendah dan lebih redup, dan tertutup yang di depannya. */
const WIDE: readonly Mountain[] = [
  { at: 0.25, top: 0.32, slope: 0.76, snow: 1, lit: 0.64, shade: 0.42 },
  { at: 0.81, top: 0.42, slope: 0.74, snow: 0.78, lit: 0.48, shade: 0.31 },
  { at: 0.54, top: 0.48, slope: 0.8, snow: 0.56, lit: 0.36, shade: 0.24 },
];
const PHONE: readonly Mountain[] = [
  { at: 0.27, top: 0.41, slope: 0.5, snow: 1, lit: 0.64, shade: 0.42 },
  { at: 0.78, top: 0.49, slope: 0.52, snow: 0.68, lit: 0.44, shade: 0.28 },
];

/** Sama dengan batas HP di globals.css: 720px dengan jarak titik 8px. */
const PHONE_COLS = 90;

/** Di layar tegak lerengnya lebih curam dan di layar sangat lebar lebih landai, supaya semua puncaknya terlihat. */
const steepness = (aspect: number) => Math.min(2.4, Math.max(1.45 / aspect, Math.min(1, 1.9 / aspect)));

const ridge = (m: Mountain, x: number, aspect: number) =>
  m.top + Math.abs(x - m.at * aspect) * m.slope * steepness(aspect) + 0.045 * (layered(x * 14, m.at * 40) - 0.5);

/** Kecerahan satu titik gunung. depth: jarak ke garis puncaknya. gap: jarak ke gunung di depannya. */
function mountainLight(m: Mountain, x: number, y: number, depth: number, gap: number, aspect: number): number {
  // Batas terang dan gelap berkelok, tetapi selalu mulai tepat di puncak.
  const bend = 0.09 * (noise(y * 16, m.at * 30) - 0.5) * clamp((y - m.top) * 8);
  const side = x - m.at * aspect - bend;
  const cap = 0.13 + 0.08 * noise(x * 30, m.at * 20) - Math.abs(side) * 0.4;
  const isLit = side > 0;
  const body = depth < cap ? m.snow * (isLit ? 1 : 0.7) : isLit ? m.lit : m.shade;
  // Makin gelap ke kaki gunung dan di belakang gunung lain, supaya lapisannya terpisah jelas.
  return body * clamp(1.15 - (y - m.top) * 0.9) * mix(0.35, 1, clamp(gap / 0.08));
}

export function createScene(cols: number, rows: number): Scene {
  const base = new Float32Array(cols * rows);
  const isSky = new Uint8Array(cols * rows);
  const stars: Star[] = [];
  const aspect = cols / rows;
  const mountains = cols <= PHONE_COLS ? PHONE : WIDE;
  // Di layar tegak bulannya bergeser ke tengah supaya tetap utuh.
  const moonX = Math.min(0.83 * aspect, aspect - MOON.radius * 1.6);

  for (let col = 0; col < cols; col++) {
    const x = (col + 0.5) / rows;
    const ridges = mountains.map((m) => ridge(m, x, aspect));
    const ground = 0.86 + 0.03 * Math.sin(x * 7);
    for (let row = 0; row < rows; row++) {
      const at = row * cols + col;
      const y = (row + 0.5) / rows;
      const front = ridges.findIndex((top) => y > top);
      if (y > ground) base[at] = 0.08;
      else if (front >= 0) {
        const gap = Math.min(...ridges.slice(0, front)) - y;
        base[at] = mountainLight(mountains[front], x, y, y - ridges[front], gap, aspect);
      } else {
        isSky[at] = 1;
        const dx = x - moonX;
        const dy = y - MOON.y;
        const distance = Math.hypot(dx, dy);
        if (distance < MOON.radius) {
          base[at] = CRATERS.some(([cx, cy, r]) => Math.hypot(dx - cx, dy - cy) < r) ? 0.6 : 1;
        } else if (distance > MOON.radius * 1.3 && hash(col + 1, row + 1) < STAR_SHARE) {
          stars.push({
            col,
            row,
            light: mix(0.45, 0.95, hash(row, col)),
            phase: hash(col, 7) * TURN,
            // Kira-kira dua dari tiga bintang berkelip, dengan irama sendiri-sendiri.
            speed: hash(row, 3) < 0.35 ? 0 : mix(0.8, 2.2, hash(col, row)),
          });
        }
      }
    }
  }
  const moon = { col: moonX * rows - 0.5, row: MOON.y * rows - 0.5, radius: MOON.radius * rows };
  return { base, isSky, stars, moon };
}

export function starLight({ light, phase, speed }: Star, seconds: number): number {
  if (speed === 0) return light;
  return light * mix(0.25, 1, 0.5 + 0.5 * Math.sin(seconds * speed + phase));
}

/** col boleh berapa pun, jadi awannya bisa terus bergeser tanpa berulang. */
export function cloudAt(col: number, row: number, rows: number): number {
  const y = row / rows;
  return clamp((layered((col / rows) * 3.2, y * 9) - 0.48) * 5) * clamp(1.4 - y * 1.9) * CLOUD_MAX;
}
