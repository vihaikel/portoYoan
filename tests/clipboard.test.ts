import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyText } from '../lib/clipboard.ts';

test('berhasil menyalin', async () => {
  let isi = '';
  const ok = await copyText('a@b.c', { writeText: async (t) => { isi = t; } });
  assert.equal(ok, true);
  assert.equal(isi, 'a@b.c');
});

test('browser menolak menyalin', async () => {
  assert.equal(await copyText('a@b.c', { writeText: async () => { throw new Error('ditolak'); } }), false);
});

test('browser tidak punya fitur salin', async () => {
  assert.equal(await copyText('a@b.c', undefined), false);
});
