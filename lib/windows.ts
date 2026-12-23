import { FOLDERS, PROJECTS } from '../content/projects.ts';
import type { ProjectId } from '../content/projects.ts';

/** project adalah File Explorer. Folder yang terbuka di dalamnya dicatat terpisah. */
export type WindowId =
  | 'tentang' | 'skills' | 'pengalaman' | 'project' | 'kontak' | 'email' | 'tulis-email' | `proyek/${ProjectId}`;

/** opener: tombol yang ditekan. Safari tidak memindahkan fokus ke tombol yang diklik, jadi harus disebut. */
export type OpenWindow = (id: WindowId, opener: HTMLElement) => void;
export type Point = { x: number; y: number };
export type Size = { w: number; h: number };

/** pos kosong: jendela memakai posisi awal dari CSS, supaya sudah tampil di HTML statis. */
export type WindowItem = { id: WindowId; slot: number; pos: Point | null };

/** items berurutan dari paling belakang ke paling depan. */
export type WindowsState = { items: readonly WindowItem[]; nextSlot: number };

export const INITIAL_WINDOWS: WindowsState = {
  items: [{ id: 'tentang', slot: 0, pos: null }],
  nextSlot: 1,
};

const ICONS_WIDTH = 190;
const MARGIN = 12;
const REACHABLE = { w: 80, h: 36 };

const TITLES: ReadonlyMap<WindowId, string> = new Map<WindowId, string>([
  ['tentang', 'Tentang'],
  ['skills', 'Skills'],
  ['pengalaman', 'Pengalaman'],
  ['project', 'File Explorer'],
  ['kontak', 'Hubungi saya'],
  ['email', 'Email'],
  ['tulis-email', 'Tulis email'],
  ...FOLDERS.flatMap((f) => f.projects.map((p): [WindowId, string] => [`proyek/${p}`, PROJECTS[p].name])),
]);

export function isWindowId(value: string): value is WindowId {
  return TITLES.has(value as WindowId);
}

export function windowTitle(id: WindowId): string {
  return TITLES.get(id) ?? '';
}

export function topWindow(state: WindowsState): WindowId | null {
  return state.items.at(-1)?.id ?? null;
}

export function openWindow(state: WindowsState, id: WindowId): WindowsState {
  if (topWindow(state) === id) return state;
  const existing = state.items.find((w) => w.id === id);
  const others = state.items.filter((w) => w.id !== id);
  if (existing) return { ...state, items: [...others, existing] };
  return { items: [...others, { id, slot: state.nextSlot, pos: null }], nextSlot: state.nextSlot + 1 };
}

export function closeWindow(state: WindowsState, id: WindowId): WindowsState {
  return { ...state, items: state.items.filter((w) => w.id !== id) };
}

export function movePosition(state: WindowsState, id: WindowId, pos: Point): WindowsState {
  return { ...state, items: state.items.map((w) => (w.id === id ? { ...w, pos } : w)) };
}

/** Bertingkat di kanan ikon desktop, dan selalu mulai dari pojok yang terlihat. */
export function placeWindow(size: Size, area: Size, slot: number): Point {
  const step = slot % 6;
  const x = ICONS_WIDTH + (area.w - ICONS_WIDTH - size.w) * 0.32 + step * 34;
  const y = 44 + step * 30;
  return keepInside({ x, y }, size, area);
}

/** Seluruh jendela di dalam layar. Jika tidak muat, pojok kiri atasnya yang terlihat. */
export function keepInside(pos: Point, size: Size, area: Size): Point {
  return {
    x: Math.round(Math.max(MARGIN, Math.min(area.w - size.w - MARGIN, pos.x))),
    y: Math.round(Math.max(MARGIN, Math.min(area.h - size.h - MARGIN, pos.y))),
  };
}

/** Menyisakan cukup bilah judul di layar supaya jendela selalu bisa diambil lagi. */
export function clampDrag(pos: Point, area: Size): Point {
  return {
    x: Math.max(0, Math.min(area.w - REACHABLE.w, pos.x)),
    y: Math.max(0, Math.min(area.h - REACHABLE.h, pos.y)),
  };
}
