import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClusters, pointAt } from '../lib/clusters.ts';

const seeded = () => {
  let seed = 1;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
};

test('jumlah titik mengikuti lebar layar', () => {
  assert.equal(createClusters({ w: 1280, h: 800 }, seeded()).points.length, 120);
  assert.equal(createClusters({ w: 375, h: 812 }, seeded()).points.length, 60);
});

test('saat bar penuh, setiap titik paling dekat dengan pusat klasternya sendiri', () => {
  const random = seeded();
  for (const area of [{ w: 1280, h: 800 }, { w: 375, h: 812 }, { w: 812, h: 375 }]) {
    const { centers, points } = createClusters(area, random);
    for (const p of points) {
      const at = pointAt(p, 1, 7);
      const distances = centers.map((c) => Math.hypot(c.x - at.x, c.y - at.y));
      assert.equal(distances.indexOf(Math.min(...distances)), p.cluster);
      assert.equal(at.joined, true);
      assert.equal(pointAt(p, 0, 0).joined, false);
    }
  }
});
