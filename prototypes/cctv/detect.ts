/** Lima jenis yang dihitung aplikasi asli, dengan nomor kelasnya di dataset COCO. */
export const CLASSES = [
  { id: 0, name: 'orang' },
  { id: 2, name: 'mobil' },
  { id: 3, name: 'motor' },
  { id: 5, name: 'bus' },
  { id: 7, name: 'truk' },
] as const;

export type ClassId = (typeof CLASSES)[number]['id'];

export type Detection = {
  classId: ClassId;
  confidence: number;
  /** Kiri, atas, kanan, bawah, dalam piksel gambar aslinya. */
  box: [number, number, number, number];
};

export const MIN_THRESHOLD = 0.15;
export const MAX_THRESHOLD = 0.9;

export const MODEL_BYTES = 12_757_222;
export const RUNTIME_BYTES = 14_848_852;

export const INPUT_SIZE = 640;
const MAX_SIDE = 4096;

// Nilai bawaan ultralytics, yang juga dipakai aplikasi aslinya.
const GRAY = 114;
const MAX_OVERLAP = 0.7;
const MAX_FOUND = 300;

/** Ukuran gambar yang dibaca. Kanvas di sebagian HP gagal jika gambarnya terlalu besar. */
export function fitSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function placement(width: number, height: number, size: number) {
  const scale = Math.min(size / width, size / height);
  const innerWidth = Math.max(1, Math.round(width * scale));
  const innerHeight = Math.max(1, Math.round(height * scale));
  return {
    scale, innerWidth, innerHeight,
    left: Math.round((size - innerWidth) / 2 - 0.1),
    top: Math.round((size - innerHeight) / 2 - 0.1),
  };
}

/** Posisi dua piksel sumber dan bobot piksel kedua, untuk setiap piksel hasil. Sama dengan INTER_LINEAR di OpenCV. */
function samples(from: number, to: number) {
  return Array.from({ length: to }, (_, i) => {
    const at = Math.min(from - 1, Math.max(0, ((i + 0.5) * from) / to - 0.5));
    const first = Math.floor(at);
    return { first, second: Math.min(from - 1, first + 1), weight: at - first };
  });
}

/** Mengubah piksel RGBA menjadi masukan model: diperkecil, diberi bingkai abu-abu, bernilai 0 sampai 1. */
export function letterbox(rgba: Uint8ClampedArray, width: number, height: number, size = INPUT_SIZE): Float32Array {
  const { innerWidth, innerHeight, left, top } = placement(width, height, size);
  const area = size * size;
  const input = new Float32Array(3 * area).fill(GRAY / 255);
  const columns = samples(width, innerWidth);
  samples(height, innerHeight).forEach((row, y) => {
    const above = row.first * width;
    const below = row.second * width;
    columns.forEach((column, x) => {
      const to = (y + top) * size + x + left;
      for (let channel = 0; channel < 3; channel++) {
        const at = (line: number) => {
          const a = rgba[(line + column.first) * 4 + channel];
          return a + (rgba[(line + column.second) * 4 + channel] - a) * column.weight;
        };
        const value = at(above);
        input[channel * area + to] = Math.round(value + (at(below) - value) * row.weight) / 255;
      }
    });
  });
  return input;
}

function overlap(a: Detection['box'], b: Detection['box']): number {
  const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
  const h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  if (w <= 0 || h <= 0) return 0;
  const areaOf = (box: Detection['box']) => (box[2] - box[0]) * (box[3] - box[1]);
  return (w * h) / (areaOf(a) + areaOf(b) - w * h);
}

/**
 * Membaca keluaran YOLOv8n (84 x jumlah kotak) menjadi objek, dari yang paling yakin.
 * Semua di atas batas terendah dikembalikan. Batas yang lebih tinggi cukup menyaring hasil ini,
 * karena kotak hanya bisa disingkirkan oleh kotak yang lebih yakin.
 */
export function decode(output: Float32Array, width: number, height: number): Detection[] {
  const boxes = output.length / 84;
  const { scale, left, top } = placement(width, height, INPUT_SIZE);
  const candidates: { detection: Detection; raw: Detection['box'] }[] = [];
  for (let i = 0; i < boxes; i++) {
    let best = 0;
    for (let id = 1; id < 80; id++) if (output[(4 + id) * boxes + i] > output[(4 + best) * boxes + i]) best = id;
    const confidence = output[(4 + best) * boxes + i];
    const known = CLASSES.find((c) => c.id === best);
    if (!known || confidence <= MIN_THRESHOLD) continue;
    const [cx, cy, w, h] = [0, 1, 2, 3].map((k) => output[k * boxes + i]);
    const raw: Detection['box'] = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
    const inside = (value: number, pad: number, limit: number) => Math.min(limit, Math.max(0, (value - pad) / scale));
    candidates.push({
      raw,
      detection: {
        classId: known.id,
        confidence,
        box: [inside(raw[0], left, width), inside(raw[1], top, height), inside(raw[2], left, width), inside(raw[3], top, height)],
      },
    });
  }
  candidates.sort((a, b) => b.detection.confidence - a.detection.confidence);
  const kept: typeof candidates = [];
  for (const candidate of candidates) {
    if (kept.length === MAX_FOUND) break;
    const isRepeat = kept.some(
      (k) => k.detection.classId === candidate.detection.classId && overlap(k.raw, candidate.raw) > MAX_OVERLAP,
    );
    if (!isRepeat) kept.push(candidate);
  }
  return kept.map((k) => k.detection);
}

export function countByClass(detections: readonly Detection[]): Record<ClassId, number> {
  const counts: Record<ClassId, number> = { 0: 0, 2: 0, 3: 0, 5: 0, 7: 0 };
  for (const d of detections) counts[d.classId]++;
  return counts;
}
