'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { PROFILE } from '../content/profile.ts';
import { copyText } from '../lib/clipboard.ts';
import { EMPTY, checkMessage, mailtoUrl, messageText } from '../lib/message.ts';
import type { Message, Problems } from '../lib/message.ts';

const FIELDS = [
  { id: 'name', label: 'Nama', autoComplete: 'name' },
  { id: 'email', label: 'Email', autoComplete: 'email', type: 'email' },
  { id: 'subject', label: 'Subjek', autoComplete: 'off' },
  { id: 'body', label: 'Isi pesan', autoComplete: 'off' },
] as const;

/** Tulisan pengunjung tidak hilang saat jendelanya tertutup. Hanya ada selama halamannya terbuka. */
let draft: Message = EMPTY;

export function EmailForm() {
  const [message, setMessage] = useState(draft);
  const [problems, setProblems] = useState<Problems>({});
  const [status, setStatus] = useState('');
  const form = useRef<HTMLFormElement>(null);

  const change = (id: keyof Message, value: string) => {
    draft = { ...message, [id]: value };
    setMessage(draft);
    setStatus('');
    // Keterangan salah hilang begitu isinya benar, tetapi tidak muncul saat pengunjung masih mengetik.
    if (problems[id] && !checkMessage(draft)[id]) setProblems({ ...problems, [id]: undefined });
  };

  const isComplete = () => {
    const found = checkMessage(message);
    setProblems(found);
    const first = FIELDS.find(({ id }) => found[id]);
    if (!first) return true;
    setStatus('');
    form.current?.querySelector<HTMLElement>(`#tulis-${first.id}`)?.focus();
    return false;
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!isComplete()) return;
    const url = mailtoUrl(PROFILE.email, message);
    if (!url) {
      setStatus(`Pesannya terlalu panjang untuk dibuka otomatis. Tekan Salin pesan, lalu kirim ke ${PROFILE.email}.`);
      return;
    }
    window.location.href = url;
    setStatus(`Lanjutkan di aplikasi email Anda. Jika tidak terbuka, tekan Salin pesan, lalu kirim ke ${PROFILE.email}.`);
  };

  const copy = async () => {
    if (!isComplete()) return;
    const ok = await copyText(`${message.subject.trim()}\n\n${messageText(message)}`, navigator.clipboard);
    setStatus(ok ? `Subjek dan pesan disalin. Kirim ke ${PROFILE.email}.` : 'Tidak bisa menyalin otomatis. Blok isi pesan, lalu salin.');
  };

  return (
    <form ref={form} className="letter" noValidate onSubmit={send}>
      <p className="dim">{`Untuk ${PROFILE.email}. Semua kolom wajib diisi.`}</p>
      {FIELDS.map((field) => {
        const { id, label, autoComplete } = field;
        const problem = problems[id];
        const shared = {
          id: `tulis-${id}`,
          name: id,
          autoComplete,
          required: true,
          value: message[id],
          'aria-invalid': problem ? true : undefined,
          'aria-describedby': problem ? `tulis-${id}-salah` : undefined,
        };
        return (
          <div key={id}>
            <label htmlFor={`tulis-${id}`}>{label}</label>
            {id === 'body' ? (
              <textarea {...shared} rows={6} onChange={(e) => change(id, e.target.value)} />
            ) : (
              <input {...shared} type={'type' in field ? field.type : 'text'} onChange={(e) => change(id, e.target.value)} />
            )}
            {problem && <p id={`tulis-${id}-salah`}>{problem}</p>}
          </div>
        );
      })}
      <div>
        <div className="actions">
          <button type="submit" className="btn btn-main">
            Kirim
          </button>
          <button type="button" className="btn" onClick={copy}>
            Salin pesan
          </button>
        </div>
        <p role="status">{status}</p>
      </div>
    </form>
  );
}
