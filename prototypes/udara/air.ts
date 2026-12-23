/** Per tahun: jumlah nilai AQI dan banyaknya pembacaan di 12 bulan x 24 jam, bulan demi bulan. */
export type AirData = Record<string, { sum: number[]; count: number[] }>;

/** month 0 sampai 11, hour 0 sampai 23. */
export type CellPosition = { month: number; hour: number };

export type Cell = { mean: number; count: number };

export const HOURS = 24;
export const MONTHS = 12;

/** Rata-rata di satu kotak. year null berarti semua tahun digabung. null jika tidak ada pembacaan. */
export function cellAt(data: AirData, year: string | null, { month, hour }: CellPosition): Cell | null {
  const at = month * HOURS + hour;
  let sum = 0;
  let count = 0;
  for (const part of year === null ? Object.values(data) : [data[year]]) {
    sum += part.sum[at];
    count += part.count[at];
  }
  return count === 0 ? null : { mean: sum / count, count };
}

export function highestCell(data: AirData, year: string | null): CellPosition {
  let best = { month: 0, hour: 0 };
  for (let month = 0; month < MONTHS; month++) {
    for (let hour = 0; hour < HOURS; hour++) {
      const here = cellAt(data, year, { month, hour });
      if (here && here.mean > (cellAt(data, year, best)?.mean ?? -1)) best = { month, hour };
    }
  }
  return best;
}

/** Banyaknya titik yang menyala di ubin 4x4, 1 sampai 16. Rata-rata di data ini berkisar 60 sampai 177. */
export function densityOf(mean: number): number {
  return Math.min(16, Math.max(1, Math.round((mean - 25) / 10)));
}

const STATUSES: readonly [limit: number, name: string][] = [
  [50, 'Baik'],
  [100, 'Sedang'],
  [150, 'Tidak sehat bagi kelompok sensitif'],
  [200, 'Tidak sehat'],
  [300, 'Sangat tidak sehat'],
];

/** Kategori US AQI. */
export function statusOf(mean: number): string {
  return STATUSES.find(([limit]) => Math.round(mean) <= limit)?.[1] ?? 'Berbahaya';
}

/** Kotak tujuan untuk tombol keyboard, atau null jika tombolnya bukan untuk kisi. */
export function moveCell({ month, hour }: CellPosition, key: string): CellPosition | null {
  switch (key) {
    case 'ArrowLeft': return { month, hour: Math.max(0, hour - 1) };
    case 'ArrowRight': return { month, hour: Math.min(HOURS - 1, hour + 1) };
    case 'ArrowUp': return { month: Math.max(0, month - 1), hour };
    case 'ArrowDown': return { month: Math.min(MONTHS - 1, month + 1), hour };
    case 'Home': return { month, hour: 0 };
    case 'End': return { month, hour: HOURS - 1 };
    default: return null;
  }
}
