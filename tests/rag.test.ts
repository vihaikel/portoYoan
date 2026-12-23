import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { overlapLength } from '../prototypes/rag/chunks.ts';
import type { ChunkData } from '../prototypes/rag/chunks.ts';

const data: ChunkData = JSON.parse(readFileSync('public/data/rag.json', 'utf8'));

test('bagian yang diulang dari potongan sebelumnya', () => {
  assert.equal(overlapLength('satu\ndua\ntiga', 'dua\ntiga\nempat'), 'dua\ntiga'.length);
  assert.equal(overlapLength('satu', 'dua'), 0);
  assert.equal(overlapLength('', 'dua'), 0);
});

test('potongan mengikuti batas di chunk.py: paling panjang 1200, diulang paling banyak 200', () => {
  for (const page of data.pages) {
    page.chunks.forEach((text, i) => {
      assert.ok(text.length <= 1200, page.title);
      if (i === 0) return;
      const overlap = overlapLength(page.chunks[i - 1], text);
      assert.ok(overlap > 0 && overlap <= 200, `${page.title} ${overlap}`);
    });
  }
});

test('halaman yang ditampilkan bebas dari data pribadi', () => {
  assert.equal(data.pages.length, 6);
  const text = data.pages.flatMap((p) => p.chunks).join('\n');
  assert.doesNotMatch(text, /\bNIP\b|\bNIM\b|Prof\.|\bDr\.|S\.\w+\.|M\.\w+\.|@|\d{9,}|�/);
  assert.ok(data.pages.some((p) => p.ocr) && data.pages.some((p) => !p.ocr));
});
