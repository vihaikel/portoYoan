import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextStep } from '../lib/history.ts';
import type { Entry } from '../lib/history.ts';
import { INITIAL_WINDOWS, closeWindow, openWindow } from '../lib/windows.ts';
import type { WindowId, WindowsState } from '../lib/windows.ts';

const ML: WindowId = 'proyek/vendai';
const CV: WindowId = 'project';

/** Riwayat browser tiruan: menjalankan langkah sampai alamat cocok dengan jendela teratas. */
function browser() {
  const entries: Entry[] = [{ top: 'tentang' }];
  let at = 0;
  let state: WindowsState = INITIAL_WINDOWS;
  const settle = (next: WindowsState) => {
    state = next;
    for (;;) {
      const step = nextStep(entries[at], state);
      if (step.how === 'none') return;
      if (step.how === 'back') at--;
      if (step.how === 'replace') entries[at] = step.entry;
      if (step.how === 'push') entries.splice(++at, Infinity, step.entry);
    }
  };
  return {
    open: (id: WindowId) => settle(openWindow(state, id)),
    close: (id: WindowId) => settle(closeWindow(state, id)),
    /** Folder dibuka di dalam File Explorer: satu langkah baru untuk jendela yang sama. */
    enterFolder: () => entries.splice(++at, Infinity, { top: 'project', under: 'project', fromRoot: true }),
    trail: () => entries.slice(0, at + 1).map((e) => e.top),
  };
}

test('membuka jendela menambah riwayat', () => {
  const b = browser();
  b.open(ML);
  b.open(CV);
  assert.deepEqual(b.trail(), ['tentang', ML, CV]);
});

test('membuka lalu menutup berkali-kali tidak menyisakan riwayat', () => {
  const b = browser();
  for (const id of [ML, CV, ML, CV]) {
    b.open(id);
    b.close(id);
  }
  assert.deepEqual(b.trail(), ['tentang']);
});

test('menutup semua jendela tidak menyisakan alamat jendela yang sudah ditutup', () => {
  const b = browser();
  b.open(ML);
  b.open(CV);
  for (const id of [CV, ML, 'tentang'] as const) b.close(id);
  assert.deepEqual(b.trail(), [null]);
});

test('menutup jendela belakang tidak meninggalkan jejaknya', () => {
  const b = browser();
  b.open(ML);
  b.open(CV);
  b.open(ML);
  b.close(ML);
  assert.deepEqual(b.trail(), ['tentang', ML, CV]);
  b.close(CV);
  assert.deepEqual(b.trail(), ['tentang']);
});

test('membuka dan menutup dari desktop kosong kembali ke desktop kosong', () => {
  const b = browser();
  b.close('tentang');
  b.open(ML);
  assert.deepEqual(b.trail(), [null, ML]);
  b.close(ML);
  assert.deepEqual(b.trail(), [null]);
});

test('menutup File Explorer dari dalam folder tidak menyisakan jejak foldernya', () => {
  const b = browser();
  b.open(CV);
  b.enterFolder();
  b.open(ML);
  assert.deepEqual(b.trail(), ['tentang', CV, CV, ML]);
  b.close(ML);
  assert.deepEqual(b.trail(), ['tentang', CV, CV]);
  b.close(CV);
  assert.deepEqual(b.trail(), ['tentang']);
});
