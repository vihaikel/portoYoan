import { FOLDERS, PROJECTS } from '../content/projects.ts';
import type { FolderId } from '../content/projects.ts';
import type { OpenWindow } from '../lib/windows.ts';

export function FolderView({ id, onOpen }: { id: FolderId; onOpen: OpenWindow }) {
  const folder = FOLDERS.find((f) => f.id === id);
  return (
    <ul className="files">
      {folder?.projects.map((p) => (
        <li key={p}>
          <button type="button" onClick={(e) => onOpen(`proyek/${p}`, e.currentTarget)}>
            <b>{PROJECTS[p].name}</b>
            <span>{PROJECTS[p].summary}</span>
            {PROJECTS[p].demo && <span className="hint">{`Bisa dicoba: ${PROJECTS[p].demo.hint}`}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
