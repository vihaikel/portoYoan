import { isWindowId } from './windows.ts';
import type { WindowId } from './windows.ts';

export type Address = { id: WindowId; tab: 'coba' | null };

const TRY_SUFFIX = '/coba';

export function toHash(id: WindowId): string {
  return `#${id}`;
}

export function parseHash(hash: string): Address | null {
  const path = hash.replace(/^#/, '');
  if (isWindowId(path)) return { id: path, tab: null };
  if (path.startsWith('proyek/') && path.endsWith(TRY_SUFFIX)) {
    const id = path.slice(0, -TRY_SUFFIX.length);
    if (isWindowId(id)) return { id, tab: 'coba' };
  }
  return null;
}
