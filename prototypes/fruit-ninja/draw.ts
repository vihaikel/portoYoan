import { GRAVITY, HEIGHT, KINDS, RADIUS, WIDTH } from './game.ts';
import type { Fruit, Tip } from './game.ts';
import { visibleCamera } from './session.ts';

const CELLS = 14;

/** Pola 1-bit tiap buah. x dan y dihitung dari tengah buah, dalam kotak. */
const PATTERNS: readonly ((x: number, y: number) => boolean)[] = [
  // Semangka: garis melengkung.
  (x, y) => Math.floor((x / Math.sqrt(50 - y * y)) * 3 + 10) % 2 === 0,
  // Jeruk: bintik.
  (x, y) => (x + 6.5) % 3 === 1 && (y + 6.5) % 3 === 1,
  // Apel: penuh dengan kilap.
  (x, y) => !(x > -5 && x < -2 && y > -5 && y < -2),
  // Kiwi: inti dan biji.
  (x, y) => Math.hypot(x, y) < 2.4 || (Math.abs(Math.hypot(x, y) - 4.4) < 0.7 && (x + y + 13) % 2 === 0),
  // Melon: jaring.
  (x, y) => (x + y + 13) % 4 === 0 || (x - y + 16) % 4 === 0,
];

type Cell = { column: number; row: number; light: boolean };
const SPRITES: readonly (readonly Cell[])[] = Array.from({ length: KINDS }, (_, kind) => {
  const cells: Cell[] = [];
  for (let row = 0; row < CELLS; row++) {
    for (let column = 0; column < CELLS; column++) {
      const [x, y] = [column - (CELLS - 1) / 2, row - (CELLS - 1) / 2];
      const distance = Math.hypot(x, y);
      if (distance > CELLS / 2) continue;
      cells.push({ column, row, light: distance > CELLS / 2 - 1 || PATTERNS[kind](x, y) });
    }
  }
  return cells;
});

/** Potongan buah dan konfeti. Hanya hiasan, tidak memengaruhi skor. */
export type Piece = Tip & { vx: number; vy: number; left: number; half?: { kind: number; side: 0 | 1 } };

export const halvesOf = ({ x, y, vx, vy, kind }: Fruit): Piece[] =>
  ([0, 1] as const).map((side) => ({ x, y, vx: vx + (side ? 4 : -4), vy: Math.min(vy, 0) - 3, left: 18, half: { kind, side } }));

export const confetti = (): Piece[] =>
  Array.from({ length: 60 }, () => ({
    x: WIDTH / 2, y: HEIGHT / 2, vx: Math.random() * 18 - 9, vy: -3 - Math.random() * 11, left: 90,
  }));

/** steps adalah lamanya sejak gambar terakhir, dalam langkah permainan. */
export function movePieces(pieces: readonly Piece[], steps: number): Piece[] {
  return pieces
    .map((p) => ({ ...p, x: p.x + p.vx * steps, y: p.y + p.vy * steps, vy: p.vy + GRAVITY * steps, left: p.left - steps }))
    .filter((p) => p.left > 0);
}

/**
 * Menampilkan gambar yang baru dibaca, bukan video langsungnya. Pembacaannya makan waktu, jadi di atas video langsung
 * kursornya selalu tertinggal di belakang jari.
 */
export function drawCamera(canvas: HTMLCanvasElement, frame: ImageBitmap) {
  const { x, y, width, height } = visibleCamera(frame.width, frame.height);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  canvas.getContext('2d')?.drawImage(frame, x, y, width, height, 0, 0, width, height);
}

export type Scene = { fruits: readonly Fruit[]; trail: readonly Tip[]; tip: Tip | null; pieces: readonly Piece[]; between: number };

export function drawScene(canvas: HTMLCanvasElement, { fruits, trail, tip, pieces, between }: Scene) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const density = window.devicePixelRatio || 1;
  const [width, height] = [Math.round(canvas.clientWidth * density), Math.round(canvas.clientHeight * density)];
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.clearRect(0, 0, width, height);
  const colors = getComputedStyle(canvas);
  const [light, dark] = [colors.getPropertyValue('--text'), colors.getPropertyValue('--desk')];
  const scale = width / WIDTH;
  // Kotaknya dibulatkan ke piksel layar supaya tepinya tetap tajam.
  const cell = Math.max(1, Math.round((RADIUS * 2 * scale) / CELLS));

  const sprite = (x: number, y: number, kind: number, side?: 0 | 1) => {
    const [left, top] = [Math.round(x * scale - (cell * CELLS) / 2), Math.round(y * scale - (cell * CELLS) / 2)];
    const cells = side === undefined ? SPRITES[kind] : SPRITES[kind].filter((c) => (c.column < CELLS / 2 ? 0 : 1) === side);
    // Tepi gelap supaya buahnya tetap terbaca di atas gambar kamera.
    context.fillStyle = dark;
    for (const c of cells) context.fillRect(left + (c.column - 1) * cell, top + (c.row - 1) * cell, cell * 3, cell * 3);
    context.fillStyle = light;
    for (const c of cells) if (c.light) context.fillRect(left + c.column * cell, top + c.row * cell, cell, cell);
  };

  const back = 1 - between;
  for (const f of fruits) sprite(f.x - f.vx * back, f.y - (f.vy - GRAVITY) * back, f.kind);
  for (const p of pieces) {
    if (p.half) sprite(p.x, p.y, p.half.kind, p.half.side);
    else {
      context.fillStyle = light;
      context.fillRect(Math.round(p.x * scale), Math.round(p.y * scale), cell * 2, cell * 2);
    }
  }

  // Jejak menebal ke arah telunjuk.
  const path = tip ? [...trail, tip] : trail;
  for (const [color, extra] of [[dark, 6], [light, 0]] as const) {
    context.strokeStyle = color;
    for (let i = 1; i < path.length; i++) {
      context.lineWidth = (2 + i + extra) * scale;
      context.beginPath();
      context.moveTo(path[i - 1].x * scale, path[i - 1].y * scale);
      context.lineTo(path[i].x * scale, path[i].y * scale);
      context.stroke();
    }
  }
  if (tip) {
    const [x, y] = [Math.round(tip.x * scale), Math.round(tip.y * scale)];
    context.fillStyle = dark;
    context.fillRect(x - cell * 3, y - cell * 3, cell * 6, cell * 6);
    context.fillStyle = light;
    context.fillRect(x - cell * 2, y - cell * 2, cell * 4, cell * 4);
  }
}
