import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cellAt, densityOf, highestCell, moveCell, statusOf } from '../prototypes/udara/air.ts';
import type { AirData } from '../prototypes/udara/air.ts';

const data: AirData = JSON.parse(readFileSync('public/data/udara.json', 'utf8'));

test('jumlah pembacaan per tahun sama dengan laporan pembersihan', () => {
  const totals = Object.fromEntries(Object.entries(data).map(([year, v]) => [year, v.count.reduce((a, b) => a + b, 0)]));
  assert.deepEqual(totals, { 2022: 34913, 2023: 16652, 2024: 32505, 2025: 21643 });
});

test('rata-rata satu tahun dan gabungan semua tahun', () => {
  const small: AirData = {
    2022: { sum: [100, ...Array(287).fill(0)], count: [2, ...Array(287).fill(0)] },
    2023: { sum: [200, ...Array(287).fill(0)], count: [1, ...Array(287).fill(0)] },
  };
  assert.deepEqual(cellAt(small, '2022', { month: 0, hour: 0 }), { mean: 50, count: 2 });
  assert.deepEqual(cellAt(small, null, { month: 0, hour: 0 }), { mean: 100, count: 3 });
  assert.equal(cellAt(small, '2022', { month: 0, hour: 1 }), null);
  assert.deepEqual(highestCell(small, null), { month: 0, hour: 0 });
});

test('celah data tetap kosong, tidak menjadi nol', () => {
  for (const month of [2, 3, 4]) assert.equal(cellAt(data, '2023', { month, hour: 7 }), null);
  assert.ok(cellAt(data, null, { month: 2, hour: 7 }));
});

test('pola makin rapat saat AQI makin tinggi', () => {
  const levels = [0, 50, 100, 150, 200, 500].map(densityOf);
  assert.deepEqual([...levels].sort((a, b) => a - b), levels);
  assert.ok(levels[0] >= 1, 'AQI rendah tetap berbeda dari kotak kosong');
  assert.equal(new Set(levels.slice(1, 5)).size, 4);
});

test('kategori mengikuti batas US AQI', () => {
  assert.equal(statusOf(50), 'Baik');
  assert.equal(statusOf(50.4), 'Baik');
  assert.equal(statusOf(100), 'Sedang');
  assert.equal(statusOf(150), 'Tidak sehat bagi kelompok sensitif');
  assert.equal(statusOf(200), 'Tidak sehat');
  assert.equal(statusOf(201), 'Sangat tidak sehat');
  assert.equal(statusOf(301), 'Berbahaya');
});

test('tombol panah berhenti di tepi kisi', () => {
  assert.deepEqual(moveCell({ month: 0, hour: 0 }, 'ArrowLeft'), { month: 0, hour: 0 });
  assert.deepEqual(moveCell({ month: 0, hour: 0 }, 'ArrowUp'), { month: 0, hour: 0 });
  assert.deepEqual(moveCell({ month: 3, hour: 5 }, 'ArrowRight'), { month: 3, hour: 6 });
  assert.deepEqual(moveCell({ month: 3, hour: 5 }, 'ArrowDown'), { month: 4, hour: 5 });
  assert.deepEqual(moveCell({ month: 11, hour: 23 }, 'ArrowDown'), { month: 11, hour: 23 });
  assert.deepEqual(moveCell({ month: 3, hour: 5 }, 'Home'), { month: 3, hour: 0 });
  assert.deepEqual(moveCell({ month: 3, hour: 5 }, 'End'), { month: 3, hour: 23 });
  assert.equal(moveCell({ month: 3, hour: 5 }, 'a'), null);
});
