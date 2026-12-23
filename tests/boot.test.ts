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
  assert.equal(statusText(0), 'Memuat folder 1 dari 4');
  assert.equal(statusText(6), 'Memuat folder 4 dari 4');
  assert.equal(statusText(7), 'Memuat proyek 1 dari 8');
  assert.equal(statusText(19), 'Memuat proyek 8 dari 8');
  assert.equal(statusText(20), 'Siap. 4 folder dan 8 proyek.');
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

test('layar pembuka hanya di awal kunjungan, dan tetap muncul saat penyimpanan diblokir', () => {
  const shows = (getItem: () => string | null, hash = '') => {
    const dataset: Record<string, string> = {};
    new Function('sessionStorage', 'location', 'document', BOOT_SCRIPT)(
      { getItem }, { hash }, { documentElement: { dataset }, addEventListener: () => {} },
    );
    return dataset.pembuka === '1';
  };
  assert.equal(shows(() => null), true);
  assert.equal(shows(() => '1'), false);
  assert.equal(shows(() => null, '#proyek/vendai'), false);
  assert.equal(shows(() => null, '#kontak'), true);
  assert.equal(shows(() => { throw new Error('diblokir'); }), true);
});

test('bisa masuk walau skrip utama belum atau gagal dimuat', () => {
  const press = (type: string, event: object, pembuka = '1') => {
    const dataset: Record<string, string> = {};
    const saved: string[] = [];
    const handlers: Record<string, (e: object) => void> = {};
    new Function('sessionStorage', 'location', 'document', BOOT_SCRIPT)(
      { getItem: () => null, setItem: (key: string) => saved.push(key) },
      { hash: '' },
      { documentElement: { dataset }, addEventListener: (t: string, f: (e: object) => void) => { handlers[t] = f; } },
    );
    dataset.pembuka = pembuka;
    handlers[type](event);
    return { shown: 'pembuka' in dataset, saved: saved.length };
  };
  assert.deepEqual(press('click', {}), { shown: false, saved: 1 });
  assert.deepEqual(press('keydown', { key: 'Enter' }), { shown: false, saved: 1 });
  assert.deepEqual(press('keydown', { key: 'Tab' }), { shown: true, saved: 0 });
  assert.deepEqual(press('keydown', { key: 'r', ctrlKey: true }), { shown: true, saved: 0 });
  // Setelah BootScreen siap, skrip ini tidak ikut campur lagi.
  assert.deepEqual(press('click', {}, TAKEN_OVER), { shown: true, saved: 0 });
});
