import { FOLDERS } from '../content/projects.ts';
import type { FolderId } from '../content/projects.ts';
import { isWindowId } from './windows.ts';
import type { WindowId } from './windows.ts';

/** folder: folder yang terbuka di File Explorer, null untuk daftar foldernya. */
export type Address = { id: WindowId; tab: 'trial' | null; folder: FolderId | null };

const TRY_SUFFIX = '/trial';
const FOLDER_PREFIX = 'folder/';

/** Tautan lama yang jendelanya sudah berganti nama. */
const RENAMED: ReadonlyMap<string, WindowId> = new Map([['belajar', 'pengalaman']]);

export function toHash(id: WindowId, { tab, folder }: Partial<Omit<Address, 'id'>> = {}): string {
  if (id === 'project' && folder) return `#${FOLDER_PREFIX}${folder}`;
  return tab === 'trial' ? `#${id}${TRY_SUFFIX}` : `#${id}`;
}

export function parseHash(hash: string): Address | null {
  const path = hash.replace(/^#/, '');
  const id = RENAMED.get(path) ?? path;
  if (isWindowId(id)) return { id, tab: null, folder: null };
  if (path.startsWith(FOLDER_PREFIX)) {
    const folder = FOLDERS.find((f) => f.id === path.slice(FOLDER_PREFIX.length));
    return folder ? { id: 'project', tab: null, folder: folder.id } : null;
  }
  if (path.startsWith('proyek/') && path.endsWith(TRY_SUFFIX)) {
    const project = path.slice(0, -TRY_SUFFIX.length);
    if (isWindowId(project)) return { id: project, tab: 'trial', folder: null };
  }
  return null;
}
