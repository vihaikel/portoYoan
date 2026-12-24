import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BOOT_SCRIPT, FIRST_DELAY, SEGMENTS, TAKEN_OVER, isEntryKey, pupilOffset, segmentDelay, statusText,
} from '../lib/boot.ts';

test('seluruh bar terisi dalam 4,34 detik', () => {
  let total = FIRST_DELAY;
  for (let n = 1; n < SEGMENTS; n++) total += segmentDelay(n);
  assert.equal(total, 4340);
});

test('teks status menghitung folder, lalu proyek, lalu siap', () => {
  assert.equal(statusText(0), 'Memuat folder 1 dari 5');
  assert.equal(statusText(7), 'Memuat folder 5 dari 5');
  assert.equal(statusText(8), 'Memuat proyek 1 dari 8');
  assert.equal(statusText(19), 'Memuat proyek 8 dari 8');
  assert.equal(statusText(20), 'Siap. 5 folder dan 8 proyek.');
});

test('tombol apa saja untuk masuk, kecuali pintasan browser', () => {
  const press = (key: string, extra = {}) =>
    isEntryKey({ key, ctrlKey: false, metaKey: false, altKey: false, ...extra });
  for (const key of ['a', 'Enter', ' ', 'Escape', 'ArrowDown']) assert.equal(press(key), true, key);
  for (const key of ['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'F5', 'F12']) assert.equal(press(key), false, key);
  assert.equal(press('r', { ctrlKey: true }), false);
});

test('pupil mengikuti sasaran, atau lurus jika tidak ada', () => {
  const eye = { x: 0, y: 0 };
  assert.deepEqual(pupilOffset(eye, null, 252), { dx: 0, dy: 0 });
  assert.deepEqual(pupilOffset(eye, { x: 63, y: 0 }, 252), { dx: 1, dy: 0 });
  assert.deepEqual(pupilOffset(eye, { x: -500, y: 500 }, 252), { dx: -3, dy: 2 });
  assert.deepEqual(pupilOffset(eye, { x: -1, y: -1 }, 252), { dx: 0, dy: 0 });
});

/** Menjalankan skrip di <head> dengan halaman tiruan. */
function runScript(hash = '') {
  const dataset: Record<string, string> = {};
  const handlers: Record<string, (e: object) => void> = {};
  new Function('location', 'document', BOOT_SCRIPT)(
    { hash },
    { documentElement: { dataset }, addEventListener: (type: string, f: (e: object) => void) => { handlers[type] = f; } },
  );
  return { dataset, handlers };
}

test('layar pembuka tampil setiap kali halaman dimuat, juga dari tautan proyek', () => {
  for (const hash of ['', '#kontak', '#proyek/vendai', '#proyek/cctv/trial']) {
    // Dimuat dua kali: yang kedua sama dengan menekan muat ulang.
    assert.equal(runScript(hash).dataset.pembuka, '1', hash);
    assert.equal(runScript(hash).dataset.pembuka, '1', hash);
  }
});

test('bisa masuk walau skrip utama belum atau gagal dimuat', () => {
  const isShownAfter = (type: string, event: object, pembuka = '1') => {
    const { dataset, handlers } = runScript();
    dataset.pembuka = pembuka;
    handlers[type](event);
    return 'pembuka' in dataset;
  };
  assert.equal(isShownAfter('click', {}), false);
  assert.equal(isShownAfter('keydown', { key: 'Enter' }), false);
  assert.equal(isShownAfter('keydown', { key: 'Tab' }), true);
  assert.equal(isShownAfter('keydown', { key: 'r', ctrlKey: true }), true);
  // Setelah BootScreen siap, skrip ini tidak ikut campur lagi.
  assert.equal(isShownAfter('click', {}, TAKEN_OVER), true);
});
