import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEIGHT, KINDS, RADIUS, WIDTH, createGame, cuts, throwFruit } from '../prototypes/fruit-ninja/game.ts';
import type { Fruit } from '../prototypes/fruit-ninja/game.ts';
import { createSession, toArena, visibleCamera } from '../prototypes/fruit-ninja/session.ts';

const lowest = () => 0;
const highest = () => 0.999999;
const FRAME = 1000 / 30;

const fruitAt = (x: number, y: number): Fruit => ({ id: 1, x, y, vx: 0, vy: 0, kind: 0 });

test('lontaran buah level 1 memakai rentang asli', () => {
  const low = throwFruit(1, 1, lowest);
  const high = throwFruit(1, 1, highest);
  assert.deepEqual([low.x, low.y, low.vx, low.vy, low.kind], [100, HEIGHT + RADIUS, -4, -18, 0]);
  assert.deepEqual([high.x, high.y, high.vx, high.vy, high.kind], [WIDTH - 100, HEIGHT + RADIUS, 4, -14, KINDS - 1]);
});

test('lontaran makin cepat tiap level, pecahannya dipotong seperti int() di Python', () => {
  assert.deepEqual([throwFruit(1, 2, lowest).vx, throwFruit(1, 2, lowest).vy], [-5, -19]);
  assert.deepEqual([throwFruit(1, 2, highest).vx, throwFruit(1, 2, highest).vy], [5, -15]);
  assert.deepEqual([throwFruit(1, 3, lowest).vx, throwFruit(1, 3, lowest).vy], [-7, -21]);
});

test('tebasan mengenai buah jika garisnya menyentuh lingkaran', () => {
  const fruit = fruitAt(400, 300);
  assert.equal(cuts({ x: 300, y: 300 }, { x: 500, y: 300 }, fruit), true);
  assert.equal(cuts({ x: 300, y: 335 }, { x: 500, y: 335 }, fruit), true);
  assert.equal(cuts({ x: 300, y: 336 }, { x: 500, y: 336 }, fruit), false);
  assert.equal(cuts({ x: 100, y: 300 }, { x: 300, y: 300 }, fruit), false);
  assert.equal(cuts({ x: 410, y: 300 }, { x: 410, y: 300 }, fruit), true);
});

test('buah pertama muncul di langkah ke-13', () => {
  const game = createGame(lowest);
  for (let i = 0; i < 12; i++) game.step();
  assert.equal(game.fruits.length, 0);
  game.step();
  assert.equal(game.fruits.length, 1);
});

test('buah terpotong +10, buah terlewat -5, dan skor boleh negatif', () => {
  const game = createGame(lowest);
  game.fruits.push(fruitAt(400, 300));
  game.move({ x: 300, y: 300 });
  game.move({ x: 500, y: 300 });
  assert.equal(game.step().cut.length, 1);
  assert.equal(game.score, 10);
  assert.equal(game.fruits.length, 0);

  const missed = createGame(lowest);
  missed.fruits.push(fruitAt(400, HEIGHT + RADIUS + 51));
  missed.step();
  assert.equal(missed.score, -5);
  assert.equal(missed.fruits.length, 0);
});

test('level naik setiap 150 poin, buahnya dibersihkan, dan tidak pernah turun', () => {
  const game = createGame(lowest);
  game.move({ x: 300, y: 300 });
  game.move({ x: 500, y: 300 });
  for (let i = 0; i < 15; i++) game.fruits.push(fruitAt(400, 300));
  game.fruits.push(fruitAt(400, 100));
  assert.equal(game.step().levelUp, false);
  assert.equal(game.score, 150);
  assert.equal(game.step().levelUp, true);
  assert.equal(game.level, 2);
  assert.equal(game.fruits.length, 0);
  game.fruits.push(fruitAt(400, 800));
  game.step();
  assert.equal(game.score, 145);
  game.step();
  assert.equal(game.level, 2);
});

test('tangan yang hilang sebentar tidak memutus tebasan', () => {
  const game = createGame(lowest);
  game.move({ x: 100, y: 300 });
  game.move({ x: 200, y: 300 });
  game.fruits.push(fruitAt(400, 300));
  for (let i = 0; i < 10; i++) {
    game.move(null);
    assert.equal(game.step().cut.length, 0);
    game.fruits[0].y = 300;
    game.fruits[0].vy = 0;
  }
  game.move({ x: 600, y: 300 });
  assert.equal(game.step().cut.length, 1);
});

test('jejak putus jika tangannya hilang lebih dari setengah detik', () => {
  const game = createGame(lowest);
  game.move({ x: 300, y: 300 });
  for (let i = 0; i < 15; i++) game.move(null);
  assert.equal(game.trail.length, 1);
  game.move(null);
  assert.equal(game.trail.length, 0);
});

test('jejak paling panjang delapan titik', () => {
  const game = createGame(lowest);
  for (let i = 0; i < 20; i++) game.move({ x: i, y: 0 });
  assert.equal(game.trail.length, 8);
  assert.equal(game.trail.at(-1)?.x, 19);
});

function run(session: ReturnType<typeof createSession>, from: number, ms: number, onTick?: () => void) {
  let now = from;
  for (; now < from + ms; now += FRAME) {
    onTick?.();
    session.tick(now);
  }
  return now;
}

test('dengan kamera, buah baru dilempar setelah telunjuk terlihat', () => {
  const session = createSession('camera', lowest);
  const now = run(session, 0, 2000);
  assert.equal(session.view().stage, 'guide');
  assert.equal(session.game.fruits.length, 0);
  session.point({ x: 10, y: 10 });
  run(session, now, 1000);
  assert.equal(session.view().stage, 'playing');
  assert.ok(session.game.fruits.length > 0);
});

test('kecepatan permainan sama di layar 30 Hz dan 144 Hz', () => {
  const steps = (hz: number) => {
    const session = createSession('pointer', lowest);
    for (let i = 0; i <= hz; i++) {
      session.point({ x: 790, y: 10 });
      session.tick((i * 1000) / hz);
    }
    return session.game.fruits[0]?.y;
  };
  assert.equal(steps(30), steps(144));
});

test('waktu saat tab browser tersembunyi tidak dihitung', () => {
  const session = createSession('pointer', lowest);
  session.point({ x: 790, y: 10 });
  session.tick(0);
  session.tick(60_000);
  assert.equal(session.game.fruits.length, 0);
  assert.equal(session.view().stage, 'playing');
});

test('berhenti sementara setelah 5 detik tanpa telunjuk, lalu lanjut sendiri', () => {
  const session = createSession('pointer', lowest);
  let now = run(session, 0, 5200);
  assert.equal(session.view().stage, 'away');
  const { score } = session.view();
  now = run(session, now, 3000);
  assert.equal(session.view().score, score);
  session.point({ x: 790, y: 10 });
  run(session, now, 100);
  assert.equal(session.view().stage, 'playing');
});

test('jeda dari tombol hanya berakhir lewat tombol', () => {
  const session = createSession('pointer', lowest);
  session.pause();
  session.point({ x: 1, y: 1 });
  const now = run(session, 0, 1000);
  assert.equal(session.view().stage, 'paused');
  session.resume();
  run(session, now, 100);
  assert.equal(session.view().stage, 'playing');
});

test('naik level menghentikan permainan sampai dilanjutkan', () => {
  const session = createSession('pointer', lowest);
  session.point({ x: 400, y: 300 });
  for (let i = 0; i < 15; i++) session.game.fruits.push(fruitAt(400, 300));
  let now = run(session, 0, 300);
  assert.deepEqual(session.view(), { stage: 'levelup', score: 150, level: 2, seen: true });
  now = run(session, now, 6000);
  assert.equal(session.view().stage, 'levelup');
  session.resume();
  run(session, now, 100);
  assert.equal(session.view().stage, 'playing');
});

test('mengangkat jari dari layar langsung memutus jejak', () => {
  const session = createSession('pointer', lowest);
  session.point({ x: 100, y: 100 });
  const now = run(session, 0, 200);
  session.lift();
  session.point({ x: 700, y: 100 });
  session.tick(now + FRAME);
  assert.ok(session.game.trail.every((tip) => tip.x === 700));
});

test('pembacaan yang hilang sebentar tidak dianggap telunjuk hilang', () => {
  const session = createSession('camera', lowest);
  session.point({ x: 790, y: 10 });
  let now = run(session, 0, 200);
  session.point(null);
  now = run(session, now, 400);
  assert.equal(session.view().seen, true);
  run(session, now, 300);
  assert.equal(session.view().seen, false);
});

test('kursor memakai posisi terbaru tanpa menunggu langkah berikutnya', () => {
  const session = createSession('pointer', lowest);
  session.point({ x: 123, y: 45 });
  assert.deepEqual(session.tip(), { x: 123, y: 45 });
});

test('arena memakai bagian atas dan tengah kamera, supaya telapaknya tetap terlihat', () => {
  assert.deepEqual(visibleCamera(640, 480), { x: 96, y: 0, width: 448, height: 336 });
  // Video tegak dari HP: bagian 4:3 di tengahnya dulu, lalu dipotong sama.
  assert.deepEqual(visibleCamera(480, 640), { x: 72, y: 140, width: 336, height: 252 });
});

test('ujung telunjuk dipetakan seperti cermin ke bagian kamera yang terlihat', () => {
  const rounded = (x: number, y: number) => {
    const tip = toArena({ x, y }, 640, 480);
    return [Math.round(tip.x), Math.round(tip.y)];
  };
  assert.deepEqual(rounded(0.5, 0.35), [400, 300]);
  assert.deepEqual(rounded(0.15, 0), [800, 0]);
  assert.deepEqual(rounded(0.85, 0.7), [0, 600]);
});
