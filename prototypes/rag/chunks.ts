export type ChunkPage = {
  title: string;
  printedPage: number;
  pdfPage: number;
  /** Teksnya hasil OCR karena halaman aslinya berupa hasil pindai. */
  ocr: boolean;
  chunks: string[];
};

export type ChunkData = { totalChunks: number; totalPages: number; pages: ChunkPage[] };

/** Panjang awal potongan yang diulang dari akhir potongan sebelumnya. */
export function overlapLength(previous: string, next: string): number {
  for (let length = Math.min(previous.length, next.length); length > 0; length--) {
    if (previous.endsWith(next.slice(0, length))) return length;
  }
  return 0;
}
