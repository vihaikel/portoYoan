import { FOLDERS, PROJECTS } from '../content/projects.ts';
import type { FolderId } from '../content/projects.ts';
import type { OpenWindow } from '../lib/windows.ts';
import { FolderIcon } from './FolderIcon.tsx';

const PROJECT_COUNT = Object.keys(PROJECTS).length;

type Props = {
  /** null menampilkan daftar folder. */
  folder: FolderId | null;
  onFolder: (folder: FolderId | null) => void;
  onOpen: OpenWindow;
};

export function Explorer({ folder, onFolder, onOpen }: Props) {
  const current = FOLDERS.find((f) => f.id === folder);
  return (
    <>
      <div className="explorer-bar">
        <button type="button" className="btn" aria-label="Kembali ke daftar folder" disabled={!current} onClick={() => onFolder(null)}>
          {'<'}
        </button>
        <p>{current ? `Project > ${current.name}` : 'Project'}</p>
      </div>
      {current ? (
        <ul className="files" aria-label={`Proyek ${current.name}`}>
          {current.projects.map((p) => (
            <li key={p}>
              <button type="button" onClick={(e) => onOpen(`proyek/${p}`, e.currentTarget)}>
                <b>{PROJECTS[p].name}</b>
                <span>{PROJECTS[p].summary}</span>
                {PROJECTS[p].demo && <span className="hint">{`Bisa dicoba: ${PROJECTS[p].demo.hint}`}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="folders" aria-label="Folder proyek">
          {FOLDERS.map((f) => (
            <li key={f.id}>
              <button type="button" className="icon" onClick={() => onFolder(f.id)}>
                <FolderIcon pattern={f.icon} />
                <span>{f.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="explorer-status">
        {current ? `${current.projects.length} proyek` : `${FOLDERS.length} folder, ${PROJECT_COUNT} proyek`}
      </p>
    </>
  );
}
