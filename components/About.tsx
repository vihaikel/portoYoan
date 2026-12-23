import { PROFILE } from '../content/profile.ts';
import type { OpenWindow } from '../lib/windows.ts';

export function About({ onOpen }: { onOpen: OpenWindow }) {
  return (
    <>
      <h1>{PROFILE.name}</h1>
      {PROFILE.about.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <div className="actions">
        <button type="button" className="btn btn-main" onClick={(e) => onOpen('kontak', e.currentTarget)}>
          Hubungi saya
        </button>
        <button type="button" className="btn" onClick={(e) => onOpen('proyek/vendai', e.currentTarget)}>
          Buka VendAI
        </button>
      </div>
    </>
  );
}
