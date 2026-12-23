import type { Point } from './windows.ts';

export const SEGMENTS = 20;
export const FIRST_DELAY = 450;

/** Nilai data-pembuka setelah BootScreen siap dan mengambil alih klik dan tombol. */
export const TAKEN_OVER = 'siap';

const VISITED_KEY = 'sudah-masuk';
const SHORTCUT_KEYS = '^(Tab|Shift|Control|Alt|AltGraph|Meta|F[0-9]+)$';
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
  return !new RegExp(SHORTCUT_KEYS).test(e.key);
}

/** Geseran pupil dalam kotak piksel: paling jauh 3 mendatar dan 2 tegak. */
export function pupilOffset(eye: Point, target: Point | null, eyesWidth: number): { dx: number; dy: number } {
  if (!target) return { dx: 0, dy: 0 };
  const steps = (distance: number, reach: number, max: number) =>
    Math.round(Math.max(-1, Math.min(1, distance / (eyesWidth * reach))) * max) || 0;
  return { dx: steps(target.x - eye.x, 0.75, 3), dy: steps(target.y - eye.y, 0.6, 2) };
}

/**
 * Berjalan di <head> sebelum halaman tergambar, supaya layar pembuka tidak berkedip saat dimuat ulang.
 * Pengunjung juga bisa masuk lewat skrip ini selama BootScreen belum siap atau gagal dimuat.
 */
export const BOOT_SCRIPT = `(function(){var d=document.documentElement.dataset,v=null;
try{v=sessionStorage.getItem('${VISITED_KEY}')}catch(e){}
if(v||location.hash.indexOf('#proyek/')===0)return;
d.pembuka='1';
function masuk(){if(d.pembuka!=='1')return;delete d.pembuka;try{sessionStorage.setItem('${VISITED_KEY}','1')}catch(e){}}
document.addEventListener('click',masuk,true);
document.addEventListener('keydown',function(e){
if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/${SHORTCUT_KEYS}/.test(e.key))masuk()},true)})()`;

export function rememberVisit(): void {
  try {
    sessionStorage.setItem(VISITED_KEY, '1');
  } catch {
    // Penyimpanan diblokir: layar pembuka muncul lagi di pemuatan berikutnya.
  }
}
