import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOLDERS } from '../content/projects.ts';
import { parseHash, toHash } from '../lib/address.ts';

test('alamat jendela', () => {
  assert.equal(toHash('proyek/vendai'), '#proyek/vendai');
  assert.deepEqual(parseHash('#proyek/vendai'), { id: 'proyek/vendai', tab: null });
  assert.deepEqual(parseHash('#folder/computer-vision'), { id: 'folder/computer-vision', tab: null });
  assert.deepEqual(parseHash('#kontak'), { id: 'kontak', tab: null });
});

test('alamat langsung ke prototype', () => {
  assert.deepEqual(parseHash('#proyek/vendai/trial'), { id: 'proyek/vendai', tab: 'trial' });
  assert.equal(toHash('proyek/vendai', 'trial'), '#proyek/vendai/trial');
});

test('alamat rusak ditolak tanpa error', () => {
  const rusak = [
    '', '#', '#asal', '#proyek/tidak-ada', '#proyek/constructor', '#proyek/%E0%A4%A', '#proyek', '#folder/',
    '#folder/computer-vision/trial', '#proyek/vendai/lain', '#proyek/vendai/trial/lagi',
  ];
  for (const hash of rusak) assert.equal(parseHash(hash), null, hash);
});

test('delapan proyek di empat folder, semua alamatnya bolak-balik', () => {
  const projects = FOLDERS.flatMap((f) => f.projects);
  assert.equal(FOLDERS.length, 4);
  assert.equal(new Set(projects).size, 8);
  for (const f of FOLDERS) assert.equal(parseHash(toHash(`folder/${f.id}`))?.id, `folder/${f.id}`);
  for (const p of projects) assert.equal(parseHash(toHash(`proyek/${p}`))?.id, `proyek/${p}`);
});
