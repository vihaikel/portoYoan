import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import {
  CLASSES, MAX_THRESHOLD, MIN_THRESHOLD, MODEL_BYTES, RUNTIME_BYTES, countByClass, decode, fitSize, letterbox,
} from '../prototypes/cctv/detect.ts';

type Row = [cx: number, cy: number, w: number, h: number, ...best: [id: number, confidence: number][]];
type Expected = [id: number, confidence: number, x1: number, y1: number, x2: number, y2: number];

/** Dibuat scripts/cctv.py dari aplikasi aslinya. */
const data: {
  width: number;
  height: number;
  expected: Record<string, Expected[]>;
  rows: Row[];
  letterboxes: { width: number; height: number; pixels: number[]; expected: number[] }[];
} = JSON.parse(readFileSync('tests/data/cctv.json', 'utf8'));

/** Menyusun keluaran model berukuran 84 x jumlah kotak. */
function outputOf(rows: Row[]): Float32Array {
  const output = new Float32Array(84 * rows.length);
  rows.forEach(([cx, cy, w, h, ...best], i) => {
    [cx, cy, w, h].forEach((v, k) => (output[k * rows.length + i] = v));
    for (const [id, confidence] of best) output[(4 + id) * rows.length + i] = confidence;
  });
  return output;
}

test('kotak dan jumlahnya sama dengan aplikasi asli di semua batas keyakinan', () => {
  const found = decode(outputOf(data.rows), data.width, data.height);
  assert.equal(data.expected['0.35'].length, 11);
  for (const [threshold, expected] of Object.entries(data.expected)) {
    const kept = found.filter((d) => d.confidence > Number(threshold));
    assert.equal(kept.length, expected.length, threshold);
    expected.forEach(([id, confidence, ...box], i) => {
      assert.equal(kept[i].classId, id, threshold);
      assert.ok(Math.abs(kept[i].confidence - confidence) < 1e-3, threshold);
      box.forEach((v, k) => assert.ok(Math.abs(kept[i].box[k] - v) < 0.5, `${threshold} ${v} ${kept[i].box[k]}`));
    });
  }
});

test('hanya lima jenis objek, jenis lain tidak dianggap yang paling mirip', () => {
  // Kelas 6 (kereta) lebih yakin daripada kelas 7 (truk), jadi kotaknya bukan truk.
  assert.deepEqual(decode(outputOf([[320, 320, 100, 100, [6, 0.8], [7, 0.6]]]), 640, 640), []);
  assert.deepEqual(CLASSES.map((c) => c.id), [0, 2, 3, 5, 7]);
});

test('kotak yang bertumpuk disatukan hanya jika jenisnya sama', () => {
  const twice: Row[] = [[320, 320, 100, 100, [2, 0.9]], [322, 320, 100, 100, [2, 0.8]]];
  assert.equal(decode(outputOf(twice), 640, 640).length, 1);
  const mixed: Row[] = [[320, 320, 100, 100, [2, 0.9]], [322, 320, 100, 100, [7, 0.8]]];
  assert.equal(decode(outputOf(mixed), 640, 640).length, 2);
});

test('gambar diperkecil dan diberi bingkai seperti di ultralytics', () => {
  for (const { width, height, pixels, expected } of data.letterboxes) {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) rgba.set([...pixels.slice(i * 3, i * 3 + 3), 255], i * 4);
    const input = letterbox(rgba, width, height, 16);
    expected.forEach((v, i) => {
      const actual = input[(i % 3) * 256 + Math.floor(i / 3)] * 255;
      assert.ok(Math.abs(actual - v) <= 1.01, `${width}x${height} ${i}: ${actual} ${v}`);
    });
  }
});

test('menghitung per jenis', () => {
  const found = decode(outputOf(data.rows), data.width, data.height).filter((d) => d.confidence > 0.35);
  assert.deepEqual(countByClass(found), { 0: 4, 2: 3, 3: 4, 5: 0, 7: 0 });
});

test('gambar terlalu besar diperkecil dulu, bentuknya tetap', () => {
  assert.deepEqual(fitSize(4032, 3024), { width: 4032, height: 3024 });
  assert.deepEqual(fitSize(8192, 6144), { width: 4096, height: 3072 });
  assert.deepEqual(fitSize(100_000, 10), { width: 4096, height: 1 });
});

test('ukuran unduhan di tombol sama dengan berkasnya, batasnya sama dengan aplikasi asli', () => {
  assert.equal(statSync('public/model/yolov8n.onnx').size, MODEL_BYTES);
  assert.equal(statSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm').size, RUNTIME_BYTES);
  assert.deepEqual([MIN_THRESHOLD, MAX_THRESHOLD], [0.15, 0.9]);
});
