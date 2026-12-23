import { PROFILE } from '../content/profile.ts';
import type { WindowId } from '../lib/windows.ts';

export function About({ onOpen }: { onOpen: (id: WindowId) => void }) {
  return (
    <>
      <h1>{PROFILE.name}</h1>
      {PROFILE.about.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <div className="actions">
        <button type="button" className="btn btn-main" onClick={() => onOpen('kontak')}>
          Hubungi saya
        </button>
        <button type="button" className="btn" onClick={() => onOpen('proyek/vendai')}>
          Buka VendAI
        </button>
      </div>
    </>
  );
}
