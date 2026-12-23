import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY, MAX_URL, checkMessage, mailtoUrl, messageText } from '../lib/message.ts';

const filled = { name: ' Rani ', email: 'rani@contoh.co.id', subject: 'Magang ML & AI', body: 'Halo Yoan,\nApakah masih mencari magang?' };

test('semua kolom wajib diisi', () => {
  assert.deepEqual(Object.keys(checkMessage(EMPTY)), ['name', 'email', 'subject', 'body']);
  assert.deepEqual(Object.keys(checkMessage({ ...filled, subject: '   ' })), ['subject']);
  assert.deepEqual(checkMessage(filled), {});
});

test('alamat email yang salah tulis ditolak', () => {
  for (const email of ['rani', 'rani@', '@contoh.id', 'rani@contoh', 'ra ni@contoh.id', 'a@b@contoh.id']) {
    assert.ok(checkMessage({ ...filled, email }).email, email);
  }
  assert.equal(checkMessage({ ...filled, email: ' rani+hr@contoh.id ' }).email, undefined);
});

test('nama dan email pengirim ada di akhir pesan', () => {
  assert.equal(messageText(filled), 'Halo Yoan,\nApakah masih mencari magang?\n\nRani\nrani@contoh.co.id');
});

test('subjek dan isi sampai utuh di aplikasi email', () => {
  const url = mailtoUrl('yoan@contoh.id', { ...filled, subject: 'A&B? #1 50%', body: 'x=1&bcc=lain@contoh.id\nbaris dua' });
  assert.ok(url);
  assert.ok(url.startsWith('mailto:yoan@contoh.id?subject='));
  const query = new URLSearchParams(url.split('?')[1]);
  assert.deepEqual([...query.keys()], ['subject', 'body']);
  assert.equal(query.get('subject'), 'A&B? #1 50%');
  assert.equal(query.get('body'), 'x=1&bcc=lain@contoh.id\r\nbaris dua\r\n\r\nRani\r\nrani@contoh.co.id');
  assert.ok(!url.includes('+'), 'spasi harus %20, karena aplikasi email menampilkan + apa adanya');
});

test('pesan yang terlalu panjang untuk Windows tidak dibuka diam-diam', () => {
  assert.equal(mailtoUrl('yoan@contoh.id', { ...filled, body: 'a'.repeat(MAX_URL) }), null);
});
