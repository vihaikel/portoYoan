import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { APPS } from '../content/apps.ts';
import { FOLDERS, PROJECTS } from '../content/projects.ts';
import { PLACES, childrenOf, pathOf } from '../lib/places.ts';
import type { PlaceId } from '../lib/places.ts';
import type { OpenWindow } from '../lib/windows.ts';
import { FolderIcon } from './FolderIcon.tsx';
import { PixelIcon } from './PixelIcon.tsx';

const PROJECT_COUNT = Object.keys(PROJECTS).length;

type Props = {
  place: PlaceId;
  /** Isi folder Tentang, Skills, dan Pengalaman: sama dengan jendelanya. */
  page: ReactNode;
  onPlace: (place: PlaceId) => void;
  onUp: () => void;
  onOpen: OpenWindow;
};

export function Explorer({ place, page, onPlace, onUp, onOpen }: Props) {
  const bar = useRef<HTMLDivElement>(null);
  const folders = childrenOf(place);
  const category = FOLDERS.find((f) => f.id === place);

  // Folder yang baru dibuka selalu tampil dari atas.
  useEffect(() => {
    bar.current?.closest('.win-body')?.scrollTo(0, 0);
  }, [place]);

  const status = category
    ? `${category.projects.length} proyek`
    : place === 'apps'
      ? `${APPS.length} aplikasi`
      : `${folders.length} folder${place === 'projects' ? `, ${PROJECT_COUNT} proyek` : ''}`;

  return (
    <>
      <div className="explorer-bar" ref={bar}>
        <button type="button" className="btn" aria-label="Naik satu folder" disabled={place === 'home'} onClick={onUp}>
          {'<'}
        </button>
        <p>{pathOf(place)}</p>
      </div>
      {page}
      {folders.length > 0 && (
        <ul className="folders" aria-label="Folder">
          {folders.map((id) => {
            const { name, icon } = PLACES.get(id)!;
            return (
              <li key={id}>
                <button type="button" className="icon" onClick={() => onPlace(id)}>
                  <FolderIcon pattern={icon} />
                  <span>{name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {place === 'apps' && (
        <ul className="folders" aria-label="Apps">
          {APPS.map((app) => (
            <li key={app.id}>
              {'href' in app ? (
                <a className="icon" href={app.href} target="_blank" rel="noopener">
                  <PixelIcon name={app.id} />
                  <span>{app.name}</span>
                </a>
              ) : (
                <button type="button" className="icon" onClick={(e) => onOpen(app.opens, e.currentTarget)}>
                  <PixelIcon name={app.id} />
                  <span>{app.name}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {category && (
        <ul className="files" aria-label={`Proyek ${category.name}`}>
          {category.projects.map((p) => (
            <li key={p}>
              <button type="button" onClick={(e) => onOpen(`proyek/${p}`, e.currentTarget)}>
                <b>{PROJECTS[p].name}</b>
                <span>{PROJECTS[p].summary}</span>
                {PROJECTS[p].demo && <span className="hint">{`Bisa dicoba: ${PROJECTS[p].demo.hint}`}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!page && <p className="explorer-status">{status}</p>}
    </>
  );
}
