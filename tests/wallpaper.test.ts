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

/** Puncak di garis langit yang menonjol jelas dari lembah di kedua sisinya. */
function summits(cols: number, rows: number) {
  const { isSky } = createScene(cols, rows);
  const top = Array.from({ length: cols }, (_, col) => {
    let row = 0;
    while (isSky[row * cols + col]) row++;
    return row;
  });
  const found: { col: number; row: number }[] = [];
  let peak = 0;
  let valley = 0;
  let climbing = true;
  for (let col = 1; col < cols; col++) {
    if (climbing) {
      if (top[col] < top[peak]) peak = col;
      if (top[col] > top[peak] + rows * 0.04) {
        found.push({ col: peak, row: top[peak] });
        climbing = false;
        valley = col;
      }
    } else {
      if (top[col] > top[valley]) valley = col;
      if (top[col] < top[valley] - rows * 0.04) {
        climbing = true;
        peak = col;
      }
    }
  }
  return found;
}

test('tiga gunung di layar lebar, dua di layar HP', () => {
  for (const [cols, rows] of [...SCREENS, [84, 41], [105, 43], [128, 90]] as const) {
    assert.equal(summits(cols, rows).length, cols <= 90 ? 2 : 3, `${cols}x${rows}`);
  }
});

test('gunung yang lebih jauh lebih rendah dan lebih redup', () => {
  for (const [cols, rows] of SCREENS) {
    const { base } = createScene(cols, rows);
    const byHeight = summits(cols, rows).sort((a, b) => a.row - b.row);
    // Puncaknya bergerigi, jadi titik tertingginya bisa sedikit bergeser dari batas terang dan gelap.
    const reach = Math.max(2, Math.round(cols * 0.03));
    const light = byHeight.map(({ col, row }) => Math.max(...base.slice((row + 2) * cols + col - reach, (row + 2) * cols + col + reach + 1)));
    for (let i = 1; i < light.length; i++) assert.ok(light[i] < light[i - 1] - 0.1, `${cols}x${rows}: ${light}`);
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
