import type { Point } from './windows.ts';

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
const MOON = { x: 1.38, y: 0.2, radius: 0.1 };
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

/** Puncak gunung: [letak, tinggi, kemiringan]. */
const FAR = [[-0.35, 0.42, 0.8], [0.1, 0.5, 0.8], [0.52, 0.3, 0.85], [1.05, 0.44, 0.8], [1.55, 0.4, 0.9], [2.05, 0.36, 0.85]] as const;
const NEAR = [[-0.4, 0.6, 0.5], [0.18, 0.56, 0.55], [0.86, 0.62, 0.5], [1.42, 0.6, 0.5], [2, 0.58, 0.5]] as const;

const ridge = (peaks: typeof FAR | typeof NEAR, x: number) =>
  Math.min(...peaks.map(([at, top, slope]) => top + Math.abs(x - at) * slope + 0.05 * (layered(x * 14, at * 9) - 0.5)));

/** Di layar tegak, gambarnya berpusat di dekat bulan supaya bulannya tetap terlihat. */
const centerOf = (aspect: number) => mix(1.3, 0.8, clamp((aspect - 0.6) / 0.8));

export function createScene(cols: number, rows: number): Scene {
  const base = new Float32Array(cols * rows);
  const isSky = new Uint8Array(cols * rows);
  const stars: Star[] = [];
  const center = centerOf(cols / rows);
  const placeOf = (col: number, row: number): Point => ({ x: center + (col + 0.5 - cols / 2) / rows, y: (row + 0.5) / rows });

  for (let col = 0; col < cols; col++) {
    const { x } = placeOf(col, 0);
    const far = ridge(FAR, x);
    const near = ridge(NEAR, x);
    const ground = 0.86 + 0.03 * Math.sin(x * 7);
    const snow = far + 0.09 + 0.05 * noise(x * 30, 2);
    for (let row = 0; row < rows; row++) {
      const at = row * cols + col;
      const { y } = placeOf(col, row);
      if (y > ground) base[at] = 0.12;
      else if (y > near) base[at] = clamp(0.34 + (near + 0.05 - y) * 1.5);
      else if (y > far) base[at] = y < snow ? 1 : 0.45;
      else {
        isSky[at] = 1;
        const dx = x - MOON.x;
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
  const moon = { col: (MOON.x - center) * rows + cols / 2 - 0.5, row: MOON.y * rows - 0.5, radius: MOON.radius * rows };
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
