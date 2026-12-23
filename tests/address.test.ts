import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FOLDERS } from '../content/projects.ts';
import { parseHash, toHash } from '../lib/address.ts';
import { PLACES } from '../lib/places.ts';

test('alamat jendela', () => {
  assert.equal(toHash('proyek/vendai'), '#proyek/vendai');
  assert.deepEqual(parseHash('#proyek/vendai'), { id: 'proyek/vendai', tab: null, place: null });
  assert.deepEqual(parseHash('#kontak'), { id: 'kontak', tab: null, place: null });
});

test('folder dibuka di dalam File Explorer', () => {
  assert.deepEqual(parseHash('#vihaikel'), { id: 'project', tab: null, place: 'home' });
  assert.deepEqual(parseHash('#project'), { id: 'project', tab: null, place: 'projects' });
  assert.deepEqual(parseHash('#folder/computer-vision'), { id: 'project', tab: null, place: 'computer-vision' });
  assert.deepEqual(parseHash('#folder/apps'), { id: 'project', tab: null, place: 'apps' });
  for (const id of PLACES.keys()) assert.equal(parseHash(toHash('project', { place: id }))?.place, id);
});

test('halaman yang sama punya alamat sendiri di jendelanya dan di File Explorer', () => {
  assert.equal(parseHash('#skills')?.id, 'skills');
  assert.equal(parseHash('#folder/skills')?.id, 'project');
});

test('tautan lama ke Belajar membuka Pengalaman', () => {
  assert.deepEqual(parseHash('#belajar'), { id: 'pengalaman', tab: null, place: null });
});

test('alamat langsung ke prototype', () => {
  assert.deepEqual(parseHash('#proyek/vendai/trial'), { id: 'proyek/vendai', tab: 'trial', place: null });
  assert.equal(toHash('proyek/vendai', { tab: 'trial' }), '#proyek/vendai/trial');
});

test('alamat rusak ditolak tanpa error', () => {
  const rusak = [
    '', '#', '#asal', '#proyek/tidak-ada', '#proyek/constructor', '#proyek/%E0%A4%A', '#proyek', '#folder/', '#folder/asal', '#folder/constructor', '#folder/home', '#folder/projects',
    '#folder/computer-vision/trial', '#proyek/vendai/lain', '#proyek/vendai/trial/lagi',
  ];
  for (const hash of rusak) assert.equal(parseHash(hash), null, hash);
});

test('delapan proyek di empat folder, semua alamatnya bolak-balik', () => {
  const projects = FOLDERS.flatMap((f) => f.projects);
  assert.equal(FOLDERS.length, 4);
  assert.equal(new Set(projects).size, 8);
  for (const f of FOLDERS) assert.equal(parseHash(toHash('project', { place: f.id }))?.place, f.id);
  for (const p of projects) assert.equal(parseHash(toHash(`proyek/${p}`))?.id, `proyek/${p}`);
});
