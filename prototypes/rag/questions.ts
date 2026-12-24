export type Source = {
  pdfPage: number;
  /** Nomor yang tercetak di halaman. Lampiran tidak punya. */
  printedPage: number | null;
  /** Teksnya hasil OCR karena halaman aslinya berupa hasil pindai atau diagram. */
  ocr: boolean;
  chunks: string[];
};

export type Question = {
  question: string;
  /** Jawaban acuan yang ditulis sebelum evaluasi. */
  expected: string;
  inDocument: boolean;
  /** Kosong berarti sistem mengatakan jawabannya tidak ditemukan. */
  answer: string | null;
  correct: boolean;
  sources: Source[];
};

export function verdict({ answer, correct, inDocument, expected }: Question): string {
  if (correct) return 'Penilaian: sesuai jawaban acuan.';
  if (answer !== null) return `Penilaian: tidak sesuai jawaban acuan. Seharusnya: ${expected}`;
  if (!inDocument) return 'Penilaian: tepat, karena jawabannya memang tidak ada di pedoman.';
  return `Penilaian: gagal, karena pencarian tidak menemukan halamannya. Seharusnya: ${expected}`;
}

export function pageLabel({ pdfPage, printedPage, ocr }: Source): string {
  const page = printedPage === null ? `PDF ${pdfPage}` : `Hlm. ${printedPage} (PDF ${pdfPage})`;
  return ocr ? `${page}, hasil OCR` : page;
}
