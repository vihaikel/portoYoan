import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tabAfterKey } from '../lib/tabs.ts';

test('panah berputar di ujung, Home dan End ke tepi', () => {
  const tabs = ['deskripsi', 'tampilan'] as const;
  assert.equal(tabAfterKey(tabs, 'deskripsi', 'ArrowRight'), 'tampilan');
  assert.equal(tabAfterKey(tabs, 'tampilan', 'ArrowRight'), 'deskripsi');
  assert.equal(tabAfterKey(tabs, 'deskripsi', 'ArrowLeft'), 'tampilan');
  assert.equal(tabAfterKey(tabs, 'tampilan', 'Home'), 'deskripsi');
  assert.equal(tabAfterKey(tabs, 'deskripsi', 'End'), 'tampilan');
  assert.equal(tabAfterKey(tabs, 'deskripsi', 'a'), null);
});
