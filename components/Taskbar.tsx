import { PROFILE } from '../content/profile.ts';
import type { WindowId } from '../lib/windows.ts';

export function Taskbar({ onOpen }: { onOpen: (id: WindowId) => void }) {
  return (
    <nav id="task" className="task" aria-label="Bilah bawah">
      <button type="button" className="btn" onClick={() => onOpen('tentang')}>
        Tentang
      </button>
      <button type="button" className="btn" onClick={() => onOpen('belajar')}>
        Belajar
      </button>
      <a className="btn task-github" href={PROFILE.github} target="_blank" rel="noopener">
        GitHub
      </a>
      <button type="button" className="btn btn-main" onClick={() => onOpen('kontak')}>
        Hubungi saya
      </button>
    </nav>
  );
}
