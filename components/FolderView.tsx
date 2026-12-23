import { FOLDERS, PROJECTS } from '../content/projects.ts';
import type { FolderId } from '../content/projects.ts';
import type { WindowId } from '../lib/windows.ts';

export function FolderView({ id, onOpen }: { id: FolderId; onOpen: (id: WindowId) => void }) {
  const folder = FOLDERS.find((f) => f.id === id);
  return (
    <ul className="files">
      {folder?.projects.map((p) => (
        <li key={p}>
          <button type="button" onClick={() => onOpen(`proyek/${p}`)}>
            <b>{PROJECTS[p].name}</b>
            <span>{PROJECTS[p].summary}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
