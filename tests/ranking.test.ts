import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { CATEGORIES } from '../prototypes/vendai/catalog.ts';
import type { Catalog } from '../prototypes/vendai/catalog.ts';
import { parseWhole, rankVendors } from '../prototypes/vendai/ranking.ts';
import type { Order } from '../prototypes/vendai/ranking.ts';

const catalog = (file: string): Catalog => JSON.parse(readFileSync(`public/data/vendai/${file}.json`, 'utf8'));

/** Hasil rank_vendors() asli di app/services/ranking.py. */
const cases: { file: string; order: Order; eligible: number; top: [string, number, number][] }[] = JSON.parse(
  readFileSync('tests/data/vendai.json', 'utf8'),
);

test('peringkat sama dengan ranking.py', () => {
  assert.equal(cases[0].eligible, 330);
  assert.ok(cases.some((c) => c.eligible === 0));
  for (const { file, order, eligible, top } of cases) {
    const result = rankVendors(catalog(file).vendors, order);
    const label = `${file} ${JSON.stringify(order)}`;
    assert.equal(result.eligible, eligible, label);
    assert.equal(result.top.length, top.length, label);
    // Vendor berskor sama boleh bertukar tempat, skornya tidak boleh berbeda.
    top.forEach(([, , score], i) => assert.ok(Math.abs(result.top[i].score - score) < 1e-5, label));
  }
  const best = rankVendors(catalog(cases[0].file).vendors, cases[0].order).top[0];
  assert.equal(best.id, cases[0].top[0][0]);
  assert.equal(best.unitPrice, cases[0].top[0][1]);
  assert.equal(best.total, cases[0].top[0][1] * 200);
});

test('satu vendor yang lolos mendapat nilai penuh untuk harga dan waktu', () => {
  const { top } = rankVendors([['A', 0, 1000, 10, 700, 3, 0.2, 1]], { quantity: 10, budget: 10_000, days: 10 });
  assert.equal(top.length, 1);
  assert.ok(Math.abs(top[0].score - 0.9) < 1e-9);
});

test('batas saringan: tepat di batas lolos, lewat sedikit tidak', () => {
  // Kapasitas 70 per minggu, 7 hari produksi setelah lama kirim 3 hari.
  const count = (order: Order) => rankVendors([['A', 0, 1000, 50, 70, 3, 0.2, 1]], order).eligible;
  assert.equal(count({ quantity: 70, budget: 70_000, days: 10 }), 1);
  assert.equal(count({ quantity: 71, budget: 99_999, days: 10 }), 0);
  assert.equal(count({ quantity: 70, budget: 69_999, days: 10 }), 0);
  assert.equal(count({ quantity: 49, budget: 70_000, days: 10 }), 0);
  assert.equal(count({ quantity: 50, budget: 70_000, days: 2 }), 0);
});

test('hanya bilangan bulat positif yang diterima, titik ribuan boleh', () => {
  assert.equal(parseWhole('200'), 200);
  assert.equal(parseWhole(' 3.000.000 '), 3_000_000);
  for (const text of ['', ' ', '0', '-5', '2.5', '1,5', '1e3', 'abc', '3.00.000', '99999999999999999999']) {
    assert.equal(parseWhole(text), null, text);
  }
});

test('16 sub-kategori, masing-masing punya berkas', () => {
  assert.equal(CATEGORIES.length, 16);
  assert.equal(new Set(CATEGORIES.map((c) => c.main)).size, 3);
  assert.deepEqual(readdirSync('public/data/vendai').sort(), CATEGORIES.map((c) => `${c.file}.json`).sort());
});
