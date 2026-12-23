import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLACES, childrenOf, pathOf } from '../lib/places.ts';

test('lima folder di awal, empat kategori di Projects', () => {
  assert.deepEqual(childrenOf('home').map((id) => PLACES.get(id)?.name), ['Tentang', 'Skills', 'Pengalaman', 'Projects', 'Apps']);
  assert.equal(childrenOf('projects').length, 4);
  assert.deepEqual(childrenOf('skills'), []);
});

test('alamat folder', () => {
  assert.equal(pathOf('home'), 'C:\\vihaikel');
  assert.equal(pathOf('apps'), 'C:\\vihaikel\\Apps');
  assert.equal(pathOf('computer-vision'), 'C:\\vihaikel\\Projects\\Computer Vision');
});

test('ikon folder berukuran 7x5', () => {
  for (const [id, { icon }] of PLACES) {
    assert.ok(icon.length === 5 && icon.every((row) => /^[01]{7}$/.test(row)), id);
  }
});
