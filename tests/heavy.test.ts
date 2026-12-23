import assert from 'node:assert/strict';
import { test } from 'node:test';
import { takeTurn } from '../lib/heavy.ts';

test('prototype berat yang baru mulai menghentikan yang sedang berjalan', () => {
  const stopped: string[] = [];
  const first = () => stopped.push('pertama');
  takeTurn(first);
  takeTurn(first);
  assert.equal(stopped.length, 0);
  takeTurn(() => stopped.push('kedua'));
  assert.deepEqual(stopped, ['pertama']);
});
