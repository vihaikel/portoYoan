'use client';

import { useState } from 'react';
import { PROFILE } from '../content/profile.ts';
import { copyText } from '../lib/clipboard.ts';
import type { OpenWindow } from '../lib/windows.ts';

const COPIED = 'Alamat email disalin.';
const NOT_COPIED = 'Tidak bisa menyalin otomatis. Blok alamat email di atas, lalu salin.';

type Props = {
  onOpen: OpenWindow;
  /** Jendela Email hanya berisi pilihan salin dan tulis email. */
  onlyEmail?: boolean;
};

export function Contact({ onOpen, onlyEmail = false }: Props) {
  const [message, setMessage] = useState('');

  const copy = async () => {
    const ok = await copyText(PROFILE.email, navigator.clipboard);
    setMessage(ok ? COPIED : NOT_COPIED);
  };

  return (
    <>
      <h2>Kirim pesan ke saya</h2>
      <dl>
        <dt>Email</dt>
        <dd>{PROFILE.email}</dd>
        {!onlyEmail && (
          <>
            <dt>LinkedIn</dt>
            <dd>{PROFILE.linkedin.replace('https://www.', '')}</dd>
          </>
        )}
      </dl>
      <div>
        <div className="actions">
          <button type="button" className="btn btn-main" onClick={(e) => onOpen('tulis-email', e.currentTarget)}>
            Tulis email
          </button>
          <button type="button" className="btn" onClick={copy}>
            {onlyEmail ? 'Salin' : 'Salin alamat email'}
          </button>
          {!onlyEmail && (
            <>
              <a className="btn" href={PROFILE.linkedin} target="_blank" rel="noopener">
                Buka LinkedIn
              </a>
              <a className="btn" href={PROFILE.github} target="_blank" rel="noopener">
                Buka GitHub
              </a>
            </>
          )}
        </div>
        <p role="status">{message}</p>
      </div>
    </>
  );
}
