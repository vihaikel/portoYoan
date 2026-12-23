import { PLACES } from './places.ts';
import type { PlaceId } from './places.ts';
import { isWindowId } from './windows.ts';
import type { WindowId } from './windows.ts';

/** place: folder yang terbuka di File Explorer, null untuk jendela lain. */
export type Address = { id: WindowId; tab: 'trial' | null; place: PlaceId | null };

const TRY_SUFFIX = '/trial';

/** Tautan lama yang jendelanya sudah berganti nama. */
const RENAMED: ReadonlyMap<string, WindowId> = new Map([['belajar', 'pengalaman']]);

/** #project sudah dipakai sebelum ada C:\vihaikel, jadi tetap berarti folder Projects. */
const placeHash = (place: PlaceId) =>
  place === 'home' ? '#vihaikel' : place === 'projects' ? '#project' : `#folder/${place}`;

export function toHash(id: WindowId, { tab, place }: Partial<Omit<Address, 'id'>> = {}): string {
  if (id === 'project') return placeHash(place ?? 'projects');
  return tab === 'trial' ? `#${id}${TRY_SUFFIX}` : `#${id}`;
}

export function parseHash(hash: string): Address | null {
  const path = hash.replace(/^#/, '');
  const place = [...PLACES.keys()].find((p) => placeHash(p) === `#${path}`);
  if (place) return { id: 'project', tab: null, place };
  const id = RENAMED.get(path) ?? path;
  if (isWindowId(id)) return { id, tab: null, place: null };
  if (path.startsWith('proyek/') && path.endsWith(TRY_SUFFIX)) {
    const project = path.slice(0, -TRY_SUFFIX.length);
    if (isWindowId(project)) return { id: project, tab: 'trial', place: null };
  }
  return null;
}
