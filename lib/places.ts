import { FOLDERS } from '../content/projects.ts';
import type { FolderId } from '../content/projects.ts';

/** Folder di File Explorer. home adalah C:\vihaikel. */
export type PlaceId = 'home' | 'tentang' | 'skills' | 'pengalaman' | 'projects' | 'apps' | FolderId;

export type Place = { name: string; parent: PlaceId | null; icon: readonly string[] };

export const PLACES: ReadonlyMap<PlaceId, Place> = new Map<PlaceId, Place>([
  ['home', { name: 'C:\\vihaikel', parent: null, icon: ['0000000', '0000000', '0000000', '0000000', '0000000'] }],
  ['tentang', { name: 'Tentang', parent: 'home', icon: ['0011100', '0011100', '0000000', '0111110', '1111111'] }],
  ['skills', { name: 'Skills', parent: 'home', icon: ['1111100', '0000000', '1111111', '0000000', '1110000'] }],
  ['pengalaman', { name: 'Pengalaman', parent: 'home', icon: ['0011100', '1111111', '1110111', '1000001', '1111111'] }],
  ['projects', { name: 'Projects', parent: 'home', icon: ['1110000', '1111111', '1000001', '1000001', '1111111'] }],
  ['apps', { name: 'Apps', parent: 'home', icon: ['1110111', '1110111', '0000000', '1110111', '1110111'] }],
  ...FOLDERS.map((f): [PlaceId, Place] => [f.id, { name: f.name, parent: 'projects', icon: f.icon }]),
]);

export function childrenOf(id: PlaceId): PlaceId[] {
  return [...PLACES].filter(([, place]) => place.parent === id).map(([child]) => child);
}

export function pathOf(id: PlaceId): string {
  const place = PLACES.get(id);
  if (!place) return '';
  return place.parent ? `${pathOf(place.parent)}\\${place.name}` : place.name;
}
