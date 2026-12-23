import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GLITCH_STEPS, glitchText } from '../lib/glitch.ts';

const FROM = 'Finger Math';
const TO = 'penghitung kendaraan';

test('mulai dari teks lama dan berakhir tepat di teks baru', () => {
  assert.equal(glitchText(FROM, TO, 0), FROM);
  assert.equal(glitchText(FROM, TO, GLITCH_STEPS), TO);
  assert.equal(glitchText(TO, FROM, GLITCH_STEPS), FROM);
});

test('huruf yang sudah benar tidak berubah lagi, dan jumlahnya terus bertambah', () => {
  let right = new Set<number>();
  for (let step = 1; step <= GLITCH_STEPS; step++) {
    const text = glitchText(FROM, TO, step);
    const now = new Set([...TO].flatMap((char, i) => (char !== ' ' && text[i] === char ? [i] : [])));
    for (const i of right) assert.ok(now.has(i), `langkah ${step}, huruf ${i}`);
    right = now;
  }
  assert.equal(right.size, TO.replaceAll(' ', '').length);
});

test('spasi teks baru tetap spasi, supaya barisnya tidak patah di tempat lain', () => {
  for (let step = 1; step <= GLITCH_STEPS; step++) assert.equal(glitchText(FROM, TO, step)[10], ' ');
});
