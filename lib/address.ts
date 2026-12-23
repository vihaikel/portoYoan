import { isWindowId } from './windows.ts';
import type { WindowId } from './windows.ts';

export type Address = { id: WindowId; tab: 'trial' | null };

const TRY_SUFFIX = '/trial';

export function toHash(id: WindowId, tab: Address['tab'] = null): string {
  return tab === 'trial' ? `#${id}${TRY_SUFFIX}` : `#${id}`;
}

export function parseHash(hash: string): Address | null {
  const path = hash.replace(/^#/, '');
  if (isWindowId(path)) return { id: path, tab: null };
  if (path.startsWith('proyek/') && path.endsWith(TRY_SUFFIX)) {
    const id = path.slice(0, -TRY_SUFFIX.length);
    if (isWindowId(id)) return { id, tab: 'trial' };
  }
  return null;
}
