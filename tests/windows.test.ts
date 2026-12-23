import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  INITIAL_WINDOWS, clampDrag, keepInside, closeWindow, movePosition, openWindow, placeWindow, topWindow, windowTitle,
} from '../lib/windows.ts';

const area = { w: 1280, h: 700 };
const size = { w: 540, h: 300 };

test('Tentang tampil sejak awal', () => {
  assert.equal(topWindow(INITIAL_WINDOWS), 'tentang');
});

test('membuka lagi membawa ke depan tanpa menggandakan', () => {
  let s = openWindow(INITIAL_WINDOWS, 'kontak');
  s = openWindow(s, 'tentang');
  assert.deepEqual(s.items.map((w) => w.id), ['kontak', 'tentang']);
});

test('menutup yang teratas menampilkan yang di bawahnya, lalu kosong', () => {
  let s = openWindow(INITIAL_WINDOWS, 'kontak');
  assert.equal(topWindow(s), 'kontak');
  s = closeWindow(s, 'kontak');
  assert.equal(topWindow(s), 'tentang');
  assert.equal(topWindow(closeWindow(s, 'tentang')), null);
});

test('memindahkan hanya mengubah jendela yang dimaksud', () => {
  const s = movePosition(openWindow(INITIAL_WINDOWS, 'kontak'), 'kontak', { x: 5, y: 6 });
  assert.deepEqual(s.items.map((w) => w.pos), [null, { x: 5, y: 6 }]);
});

test('posisi awal bertingkat dan berulang setelah enam jendela', () => {
  assert.deepEqual(placeWindow(size, area, 0), { x: 366, y: 44 });
  assert.deepEqual(placeWindow(size, area, 1), { x: 400, y: 74 });
  assert.deepEqual(placeWindow(size, area, 6), { x: 366, y: 44 });
});

test('jendela yang lebih besar dari layar tetap mulai dari pojok yang terlihat', () => {
  assert.deepEqual(placeWindow({ w: 540, h: 600 }, { w: 500, h: 300 }, 3), { x: 12, y: 12 });
});

test('geseran tidak bisa menghilangkan bilah judul', () => {
  assert.deepEqual(clampDrag({ x: -50, y: -50 }, area), { x: 0, y: 0 });
  assert.deepEqual(clampDrag({ x: 2000, y: 900 }, area), { x: 1200, y: 664 });
  assert.deepEqual(clampDrag({ x: 5, y: 5 }, { w: 60, h: 20 }), { x: 0, y: 0 });
});

test('judul jendela', () => {
  assert.equal(windowTitle('proyek/vendai'), 'VendAI');
  assert.equal(windowTitle('project'), 'File Explorer');
  assert.equal(windowTitle('pengalaman'), 'Pengalaman');
  assert.equal(windowTitle('kontak'), 'Hubungi saya');
});

test('jendela tetap utuh di layar setelah ukuran browser berubah', () => {
  const size = { w: 540, h: 300 };
  assert.deepEqual(keepInside({ x: 284, y: 44 }, size, { w: 768, h: 974 }), { x: 216, y: 44 });
  assert.deepEqual(keepInside({ x: 100, y: 500 }, size, { w: 1280, h: 600 }), { x: 100, y: 288 });
  assert.deepEqual(keepInside({ x: 100, y: 90 }, size, { w: 500, h: 200 }), { x: 12, y: 12 });
});
