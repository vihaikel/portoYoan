/** Per tahun: jumlah nilai AQI dan banyaknya pembacaan di 12 bulan x 24 jam, bulan demi bulan. */
export type AirData = Record<string, { sum: number[]; count: number[] }>;

/** month 0 sampai 11, block 0 sampai 7. Satu block adalah tiga jam. */
export type CellPosition = { month: number; block: number };

export type Cell = { mean: number; count: number };

export const MONTHS = 12;
export const BLOCK_HOURS = 3;
export const BLOCKS = 24 / BLOCK_HOURS;

/** year null berarti semua tahun digabung. null jika tidak ada pembacaan. */
function average(data: AirData, year: string | null, month: number, firstHour: number, hours: number): Cell | null {
  let sum = 0;
  let count = 0;
  for (const part of year === null ? Object.values(data) : [data[year]]) {
    for (let at = month * 24 + firstHour; at < month * 24 + firstHour + hours; at++) {
      sum += part.sum[at];
      count += part.count[at];
    }
  }
  return count === 0 ? null : { mean: sum / count, count };
}

/** Rata-rata di satu kotak. */
export const cellAt = (data: AirData, year: string | null, { month, block }: CellPosition) =>
  average(data, year, month, block * BLOCK_HOURS, BLOCK_HOURS);

/** Rata-rata tiap jam di dalam satu kotak. */
export const hoursAt = (data: AirData, year: string | null, { month, block }: CellPosition) =>
  Array.from({ length: BLOCK_HOURS }, (_, i) => {
    const hour = block * BLOCK_HOURS + i;
    return { hour, mean: average(data, year, month, hour, 1)?.mean ?? null };
  });

export function highestCell(data: AirData, year: string | null): CellPosition {
  let best = { month: 0, block: 0 };
  for (let month = 0; month < MONTHS; month++) {
    for (let block = 0; block < BLOCKS; block++) {
      const here = cellAt(data, year, { month, block });
      if (here && here.mean > (cellAt(data, year, best)?.mean ?? -1)) best = { month, block };
    }
  }
  return best;
}

/**
 * Tiga jam yang rata-ratanya paling rendah dan paling tinggi. Tiap bulan berbobot sama. Bulan yang tidak lengkap
 * dilewati, supaya tidak hanya menaikkan atau menurunkan sebagian jam. null jika tidak ada bulan yang lengkap.
 */
export function extremes(data: AirData, year: string | null): { cleanest: number; dirtiest: number } | null {
  const totals = Array<number>(BLOCKS).fill(0);
  let complete = 0;
  for (let month = 0; month < MONTHS; month++) {
    const cells = totals.map((_, block) => cellAt(data, year, { month, block }));
    if (!cells.every((cell) => cell !== null)) continue;
    complete++;
    cells.forEach((cell, block) => (totals[block] += cell.mean));
  }
  if (complete === 0) return null;
  return { cleanest: totals.indexOf(Math.min(...totals)), dirtiest: totals.indexOf(Math.max(...totals)) };
}

/** Kategori US AQI, dengan batas atasnya dan wajahnya dalam piksel. */
export const LEVELS: readonly { limit: number; name: string; face: readonly string[] }[] = [
  {
    limit: 50,
    name: 'Baik',
    face: [
      '...#####...',
      '..#.....#..',
      '.#.......#.',
      '#..#...#..#',
      '#..#...#..#',
      '#.........#',
      '#.#.....#.#',
      '#..#####..#',
      '.#.......#.',
      '..#.....#..',
      '...#####...',
    ],
  },
  {
    limit: 100,
    name: 'Sedang',
    face: [
      '...#####...',
      '..#.....#..',
      '.#.......#.',
      '#.........#',
      '#..#...#..#',
      '#..#...#..#',
      '#.........#',
      '#..#####..#',
      '.#.......#.',
      '..#.....#..',
      '...#####...',
    ],
  },
  {
    limit: 150,
    name: 'Tidak sehat bagi kelompok sensitif',
    face: [
      '...#####...',
      '..#.....#..',
      '.#.......#.',
      '#.##...##.#',
      '#..#...#..#',
      '#..#...#..#',
      '#.........#',
      '#...###...#',
      '.#.#...#.#.',
      '..#.....#..',
      '...#####...',
    ],
  },
  {
    limit: 200,
    name: 'Tidak sehat',
    face: [
      '...#####...',
      '..#.....#..',
      '.#.......#.',
      '#.........#',
      '#..#...#..#',
      '#..#...#..#',
      '###########',
      '#.#######.#',
      '.#########.',
      '..#######..',
      '...#####...',
    ],
  },
  {
    limit: 300,
    name: 'Sangat tidak sehat',
    face: [
      '...#####...',
      '..#.....#..',
      '.#.......#.',
      '##.#...#.##',
      '#.#.....#.#',
      '##.#...#.##',
      '###########',
      '#.#######.#',
      '.#########.',
      '..#######..',
      '...#####...',
    ],
  },
  {
    limit: Infinity,
    name: 'Berbahaya',
    face: [
      '...#####...',
      '..#######..',
      '.#########.',
      '##...#...##',
      '##...#...##',
      '##...#...##',
      '#####.#####',
      '.#########.',
      '..#.#.#.#..',
      '..#.#.#.#..',
      '..#######..',
    ],
  },
];

/** Urutan kategorinya di LEVELS. Dibulatkan dulu supaya cocok dengan angka yang tampil. */
export const levelOf = (mean: number) => LEVELS.findIndex(({ limit }) => Math.round(mean) <= limit);

export function rangeOf(level: number): string {
  const from = level === 0 ? 0 : LEVELS[level - 1].limit + 1;
  return level === LEVELS.length - 1 ? `${from}+` : `${from}–${LEVELS[level].limit}`;
}

/** Kotak tujuan untuk tombol keyboard, atau null jika tombolnya bukan untuk tabel. */
export function moveCell({ month, block }: CellPosition, key: string): CellPosition | null {
  switch (key) {
    case 'ArrowLeft': return { month, block: Math.max(0, block - 1) };
    case 'ArrowRight': return { month, block: Math.min(BLOCKS - 1, block + 1) };
    case 'ArrowUp': return { month: Math.max(0, month - 1), block };
    case 'ArrowDown': return { month: Math.min(MONTHS - 1, month + 1), block };
    case 'Home': return { month, block: 0 };
    case 'End': return { month, block: BLOCKS - 1 };
    default: return null;
  }
}
