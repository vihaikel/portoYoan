import type { Point } from './windows.ts';

export const SEGMENTS = 20;
export const FIRST_DELAY = 450;

const VISITED_KEY = 'sudah-masuk';
const FOLDER_COUNT = 4;
const PROJECT_COUNT = 8;

/** Jeda yang sedikit tidak rata, seperti komputer lama. */
export function segmentDelay(filled: number): number {
  return 110 + ((filled * 67) % 5) * 45;
}

export function statusText(filled: number): string {
  if (filled >= SEGMENTS) return `Siap. ${FOLDER_COUNT} folder dan ${PROJECT_COUNT} proyek.`;
  const loaded = Math.floor((filled / SEGMENTS) * (FOLDER_COUNT + PROJECT_COUNT));
  if (loaded < FOLDER_COUNT) return `Memuat folder ${loaded + 1} dari ${FOLDER_COUNT}`;
  return `Memuat proyek ${loaded - FOLDER_COUNT + 1} dari ${PROJECT_COUNT}`;
}

type Key = { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean };

export function isEntryKey(e: Key): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  return !/^(Tab|Shift|Control|Alt|AltGraph|Meta|F\d+)$/.test(e.key);
}

/** Geseran pupil dalam kotak piksel: paling jauh 3 mendatar dan 2 tegak. */
export function pupilOffset(eye: Point, target: Point | null, eyesWidth: number): { dx: number; dy: number } {
  if (!target) return { dx: 0, dy: 0 };
  const steps = (distance: number, reach: number, max: number) =>
    Math.round(Math.max(-1, Math.min(1, distance / (eyesWidth * reach))) * max) || 0;
  return { dx: steps(target.x - eye.x, 0.75, 3), dy: steps(target.y - eye.y, 0.6, 2) };
}

/** Berjalan di <head> sebelum halaman tergambar, supaya layar pembuka tidak berkedip saat dimuat ulang. */
export const BOOT_SCRIPT = `(function(){var v=null;try{v=sessionStorage.getItem('${VISITED_KEY}')}catch(e){}
if(!v&&location.hash.indexOf('#proyek/')!==0)document.documentElement.dataset.pembuka='1'})()`;

export function rememberVisit(): void {
  try {
    sessionStorage.setItem(VISITED_KEY, '1');
  } catch {
    // Penyimpanan diblokir: layar pembuka muncul lagi di pemuatan berikutnya.
  }
}
