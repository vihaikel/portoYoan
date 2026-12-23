import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LEVELS, cellAt, extremes, highestCell, hoursAt, levelOf, moveCell, rangeOf } from '../prototypes/udara/air.ts';
import type { AirData } from '../prototypes/udara/air.ts';

const data: AirData = JSON.parse(readFileSync('public/data/udara.json', 'utf8'));

/** Isi satu tahun: [bulan, jam, jumlah nilai, banyaknya pembacaan]. */
const yearOf = (...readings: [month: number, hour: number, sum: number, count: number][]) => {
  const year = { sum: Array<number>(288).fill(0), count: Array<number>(288).fill(0) };
  for (const [month, hour, sum, count] of readings) {
    year.sum[month * 24 + hour] = sum;
    year.count[month * 24 + hour] = count;
  }
  return year;
};

test('jumlah pembacaan per tahun sama dengan laporan pembersihan', () => {
  const totals = Object.fromEntries(Object.entries(data).map(([year, v]) => [year, v.count.reduce((a, b) => a + b, 0)]));
  assert.deepEqual(totals, { 2022: 34913, 2023: 16652, 2024: 32505, 2025: 21643 });
});

test('satu kotak adalah rata-rata semua pembacaan di tiga jam', () => {
  const small: AirData = { 2022: yearOf([0, 0, 100, 2], [0, 2, 500, 2], [0, 3, 900, 1]), 2023: yearOf([0, 1, 200, 1]) };
  assert.deepEqual(cellAt(small, '2022', { month: 0, block: 0 }), { mean: 150, count: 4 });
  assert.deepEqual(cellAt(small, null, { month: 0, block: 0 }), { mean: 160, count: 5 });
  assert.deepEqual(cellAt(small, null, { month: 0, block: 1 }), { mean: 900, count: 1 });
  assert.equal(cellAt(small, '2023', { month: 0, block: 1 }), null);
  assert.deepEqual(highestCell(small, null), { month: 0, block: 1 });
});

test('rincian per jam di dalam satu kotak', () => {
  const small: AirData = { 2022: yearOf([1, 6, 100, 2], [1, 8, 90, 1]) };
  assert.deepEqual(hoursAt(small, '2022', { month: 1, block: 2 }), [
    { hour: 6, mean: 50 },
    { hour: 7, mean: null },
    { hour: 8, mean: 90 },
  ]);
});

test('celah data tetap kosong, tidak menjadi nol', () => {
  for (const month of [2, 3, 4]) assert.equal(cellAt(data, '2023', { month, block: 2 }), null);
  assert.ok(cellAt(data, null, { month: 2, block: 2 }));
});

test('jam paling bersih dan paling buruk, tiap bulan berbobot sama', () => {
  const flat = (month: number, value: number, count: number) =>
    Array.from({ length: 8 }, (_, block): [number, number, number, number] => [month, block * 3, value * count, count]);
  // Februari punya jauh lebih banyak pembacaan, tetapi tidak boleh mengalahkan Januari.
  const small: AirData = {
    2022: yearOf(...flat(0, 100, 1), [0, 12, 40, 1], [0, 6, 190, 1], ...flat(1, 100, 50), [1, 15, 99 * 50, 50], [1, 9, 101 * 50, 50]),
  };
  assert.deepEqual(extremes(small, '2022'), { cleanest: 4, dirtiest: 2 });
});

test('bulan yang datanya tidak lengkap tidak ikut menentukan jam terbaik', () => {
  const small: AirData = {
    2022: yearOf(
      ...Array.from({ length: 8 }, (_, block): [number, number, number, number] => [0, block * 3, 100 + block, 1]),
      [1, 21, 1, 1],
    ),
  };
  assert.deepEqual(extremes(small, '2022'), { cleanest: 0, dirtiest: 7 });
  assert.equal(extremes({ 2022: yearOf([0, 0, 50, 1]) }, '2022'), null);
});

test('di data asli, siang paling bersih dan pagi paling buruk', () => {
  assert.deepEqual(extremes(data, null), { cleanest: 4, dirtiest: 2 });
});

test('kategori mengikuti batas US AQI', () => {
  const nameOf = (mean: number) => LEVELS[levelOf(mean)].name;
  assert.equal(nameOf(50), 'Baik');
  assert.equal(nameOf(50.4), 'Baik');
  assert.equal(nameOf(50.5), 'Sedang');
  assert.equal(nameOf(100), 'Sedang');
  assert.equal(nameOf(150), 'Tidak sehat bagi kelompok sensitif');
  assert.equal(nameOf(200), 'Tidak sehat');
  assert.equal(nameOf(201), 'Sangat tidak sehat');
  assert.equal(nameOf(301), 'Berbahaya');
});

test('rentang AQI di legenda bersambung tanpa celah', () => {
  assert.deepEqual(LEVELS.map((_, level) => rangeOf(level)), ['0–50', '51–100', '101–150', '151–200', '201–300', '301+']);
});

test('tiap kategori punya wajah 11x11 yang berbeda', () => {
  assert.equal(new Set(LEVELS.map(({ face }) => face.join())).size, LEVELS.length);
  for (const { name, face } of LEVELS) {
    assert.equal(face.length, 11, name);
    for (const row of face) assert.match(row, /^[.#]{11}$/, name);
  }
});

test('tombol panah berhenti di tepi tabel', () => {
  assert.deepEqual(moveCell({ month: 0, block: 0 }, 'ArrowLeft'), { month: 0, block: 0 });
  assert.deepEqual(moveCell({ month: 0, block: 0 }, 'ArrowUp'), { month: 0, block: 0 });
  assert.deepEqual(moveCell({ month: 3, block: 5 }, 'ArrowRight'), { month: 3, block: 6 });
  assert.deepEqual(moveCell({ month: 3, block: 5 }, 'ArrowDown'), { month: 4, block: 5 });
  assert.deepEqual(moveCell({ month: 11, block: 7 }, 'ArrowDown'), { month: 11, block: 7 });
  assert.deepEqual(moveCell({ month: 11, block: 7 }, 'ArrowRight'), { month: 11, block: 7 });
  assert.deepEqual(moveCell({ month: 3, block: 5 }, 'Home'), { month: 3, block: 0 });
  assert.deepEqual(moveCell({ month: 3, block: 5 }, 'End'), { month: 3, block: 7 });
  assert.equal(moveCell({ month: 3, block: 5 }, 'a'), null);
});
