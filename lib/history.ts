import type { PlaceId } from './places.ts';
import { topWindow } from './windows.ts';
import type { WindowId, WindowsState } from './windows.ts';

/**
 * Catatan di satu langkah riwayat browser. under: jendela di langkah sebelumnya, kosong jika tidak diketahui.
 * from: folder di langkah sebelumnya, jika langkah itu File Explorer yang sama.
 */
export type Entry = { top: WindowId | null; under?: WindowId | null; from?: PlaceId };

export type Step = { how: 'none' } | { how: 'back' } | { how: 'push' | 'replace'; entry: Entry };

/**
 * Langkah berikutnya supaya riwayat cocok dengan jendela teratas. Dipanggil lagi setelah 'back',
 * jadi jejak jendela yang sudah ditutup hilang dan tombol Kembali tidak pernah terasa mati.
 */
export function nextStep(entry: Entry, state: WindowsState): Step {
  const top = topWindow(state);
  if (top === entry.top) return { how: 'none' };
  const isClosed = (id: WindowId | null | undefined) => !!id && !state.items.some((w) => w.id === id);
  if (!isClosed(entry.top)) return { how: 'push', entry: { top, under: entry.top } };
  if (entry.under === top || isClosed(entry.under)) return { how: 'back' };
  return { how: 'replace', entry: { ...entry, top } };
}
