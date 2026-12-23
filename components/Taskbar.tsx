import { PROFILE } from '../content/profile.ts';
import type { OpenWindow } from '../lib/windows.ts';

export function Taskbar({ onOpen }: { onOpen: OpenWindow }) {
  return (
    <nav id="task" className="task" aria-label="Bilah bawah">
      <button type="button" className="btn" onClick={(e) => onOpen('tentang', e.currentTarget)}>
        Tentang
      </button>
      <button type="button" className="btn" onClick={(e) => onOpen('belajar', e.currentTarget)}>
        Belajar
      </button>
      <a className="btn task-github" href={PROFILE.github} target="_blank" rel="noopener">
        GitHub
      </a>
      <button type="button" className="btn btn-main" onClick={(e) => onOpen('kontak', e.currentTarget)}>
        Hubungi saya
      </button>
    </nav>
  );
}
