export type Message = { name: string; email: string; subject: string; body: string };
export type Problems = Partial<Record<keyof Message, string>>;

export const EMPTY: Message = { name: '', email: '', subject: '', body: '' };

/** Chrome di Windows tidak membuka alamat mailto yang lebih panjang dari sekitar 2.000 karakter. */
export const MAX_URL = 2000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const trimmed = ({ name, email, subject, body }: Message): Message => ({
  name: name.trim(), email: email.trim(), subject: subject.trim(), body: body.trim(),
});

export function checkMessage(message: Message): Problems {
  const { name, email, subject, body } = trimmed(message);
  const problems: Problems = {};
  if (!name) problems.name = 'Isi nama Anda.';
  if (!email) problems.email = 'Isi alamat email Anda.';
  else if (!EMAIL.test(email)) problems.email = 'Tulis alamat email lengkap, misalnya nama@perusahaan.com.';
  if (!subject) problems.subject = 'Isi subjek pesan.';
  if (!body) problems.body = 'Isi pesan Anda.';
  return problems;
}

/** Isi pesan, ditutup nama dan email pengirim. */
export function messageText(message: Message): string {
  const { name, email, body } = trimmed(message);
  return `${body}\n\n${name}\n${email}`;
}

/** null jika pesannya terlalu panjang untuk dibuka di aplikasi email. */
export function mailtoUrl(to: string, message: Message): string | null {
  const body = messageText(message).replace(/\r?\n/g, '\r\n');
  const url = `mailto:${to}?subject=${encodeURIComponent(trimmed(message).subject)}&body=${encodeURIComponent(body)}`;
  return url.length > MAX_URL ? null : url;
}
