/** Satu titik dari MediaPipe Hand Landmarker, 0 sampai 1 terhadap lebar dan tinggi gambar. */
export type Point = { x: number; y: number; z: number };

/** 21 titik di satu tangan. Nomor 0 pergelangan, lalu empat titik per jari mulai dari jempol. */
export type Hand = readonly Point[];

/** Pasangan titik yang dihubungkan garis. */
export const BONES: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];
