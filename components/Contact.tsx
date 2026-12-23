'use client';

import { useState } from 'react';
import { PROFILE } from '../content/profile.ts';
import { copyText } from '../lib/clipboard.ts';

const COPIED = 'Alamat email disalin.';
const NOT_COPIED = 'Tidak bisa menyalin otomatis. Blok alamat email di atas, lalu salin.';

export function Contact() {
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
        <dt>LinkedIn</dt>
        <dd>{PROFILE.linkedin.replace('https://www.', '')}</dd>
      </dl>
      <div>
        <div className="actions">
          <a className="btn btn-main" href={`mailto:${PROFILE.email}`}>
            Tulis email
          </a>
          <button type="button" className="btn" onClick={copy}>
            Salin alamat email
          </button>
          <a className="btn" href={PROFILE.linkedin} target="_blank" rel="noopener">
            Buka LinkedIn
          </a>
          <a className="btn phone-only" href={PROFILE.github} target="_blank" rel="noopener">
            Buka GitHub
          </a>
        </div>
        <p role="status">{message}</p>
      </div>
    </>
  );
}
