import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { assess, nearestCluster } from '../prototypes/ruang-kuliah/comfort.ts';

/** 40 baris acak per kelompok dari lecture_halls_clustered.csv: [co2, kelembapan, suhu, kelompok]. */
const rows: [number, number, number, number][] = JSON.parse(readFileSync('tests/data/ruang-kuliah.json', 'utf8'));

test('kelompok sama dengan label di repo', () => {
  assert.equal(rows.length, 120);
  for (const [co2, humidity, temp, cluster] of rows) {
    assert.equal(nearestCluster({ co2, humidity, temp }).cluster, cluster, `${co2} ${humidity} ${temp}`);
  }
});

test('tiga hasil dari model', () => {
  assert.deepEqual(assess({ co2: 520, humidity: 50, temp: 23 }), { level: 'Nyaman', cause: 'udara sejuk', reason: 'model' });
  assert.deepEqual(assess({ co2: 480, humidity: 65, temp: 28 }), {
    level: 'Kurang nyaman', cause: 'hangat dan lembap', reason: 'model',
  });
  assert.deepEqual(assess({ co2: 1200, humidity: 55, temp: 24 }), {
    level: 'Tidak nyaman', cause: 'CO2 tinggi', reason: 'model',
  });
});

test('aturan pengaman menaikkan status mulai 1000 ppm', () => {
  const hot = { humidity: 75, temp: 30 };
  assert.equal(nearestCluster({ co2: 1000, ...hot }).cluster, 2);
  assert.equal(assess({ co2: 999, ...hot }).level, 'Kurang nyaman');
  assert.deepEqual(assess({ co2: 1000, ...hot }), { level: 'Tidak nyaman', cause: 'CO2 tinggi', reason: 'co2' });
});

test('udara di luar pola data latih ditandai, tidak dinilai nyaman', () => {
  for (const reading of [{ co2: 480, humidity: 55, temp: 4 }, { co2: 400, humidity: 90, temp: 36 }]) {
    assert.ok(nearestCluster(reading).distance > 3.87);
    assert.deepEqual(assess(reading), { level: 'Tidak nyaman', cause: 'di luar pola data latih', reason: 'anomaly' });
  }
});
