import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLOUD_MAX, cloudAt, createScene, starLight } from '../lib/wallpaper.ts';

/** Kolom dan baris titik di beberapa layar: laptop, monitor lebar, tablet, HP. */
const SCREENS = [[160, 94], [240, 129], [320, 90], [96, 122], [47, 95], [40, 65]] as const;

test('gunung di bawah, langit di atas, bulan utuh di dalam layar', () => {
  for (const [cols, rows] of SCREENS) {
    const { base, isSky, moon } = createScene(cols, rows);
    const label = `${cols}x${rows}`;
    assert.equal(base.length, cols * rows, label);
    for (let col = 0; col < cols; col++) {
      assert.equal(isSky[(rows - 1) * cols + col], 0, label);
      assert.equal(isSky[col], 1, label);
    }
    assert.ok(moon.col - moon.radius >= 0 && moon.col + moon.radius < cols, `${label} bulan ${moon.col}`);
    assert.ok(base[Math.round(moon.row) * cols + Math.round(moon.col)] > 0.5, label);
    assert.ok(base.every((v) => v >= 0 && v <= 1), label);
  }
});

test('gambarnya sama setiap kali dibuka', () => {
  assert.deepEqual(createScene(60, 40), createScene(60, 40));
});

test('bintang hanya di langit, tidak menimpa bulan, dan hanya sebagian yang berkelip', () => {
  for (const [cols, rows] of SCREENS) {
    const { stars, isSky, moon } = createScene(cols, rows);
    assert.ok(stars.length >= 5, `${cols}x${rows}: ${stars.length}`);
    for (const { col, row } of stars) {
      assert.equal(isSky[row * cols + col], 1);
      assert.ok(Math.hypot(col - moon.col, row - moon.row) > moon.radius);
    }
  }
  const { stars } = createScene(240, 129);
  const swing = stars.map((star) => {
    const light = Array.from({ length: 200 }, (_, i) => starLight(star, i / 10));
    assert.ok(light.every((v) => v > 0 && v <= 1));
    return Math.max(...light) - Math.min(...light);
  });
  assert.ok(swing.some((v) => v > 0.4));
  assert.ok(swing.some((v) => v === 0));
});

test('awannya cukup terang untuk terlihat, juga di layar HP', () => {
  for (const [cols, rows] of SCREENS) {
    for (const start of [0, 200, 900]) {
      let visible = 0;
      for (let col = start; col < start + cols; col++) {
        for (let row = 0; row < rows * 0.5; row++) if (cloudAt(col, row, rows) > 0.2) visible++;
      }
      const share = visible / (cols * rows * 0.5);
      assert.ok(share > 0.04, `${cols}x${rows} mulai ${start}: ${share}`);
    }
  }
});

test('awannya tipis dan menyisakan langit kosong di mana pun gambarnya bergeser', () => {
  const rows = 94;
  for (const start of [0, 500, 4000]) {
    let covered = 0;
    let cells = 0;
    for (let col = start; col < start + 160; col++) {
      for (let row = 0; row < rows * 0.5; row++) {
        const light = cloudAt(col, row, rows);
        assert.ok(light >= 0 && light <= CLOUD_MAX);
        cells++;
        if (light > 0.05) covered++;
      }
    }
    assert.ok(covered / cells > 0.08 && covered / cells < 0.6, `${start}: ${covered / cells}`);
  }
  assert.ok(CLOUD_MAX < 0.5);
});
