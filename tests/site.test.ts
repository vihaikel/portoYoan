import assert from 'node:assert/strict';
import { test } from 'node:test';
import { siteUrl } from '../lib/site.ts';

test('alamat website dibaca dari Vercel saat dipublikasikan', () => {
  assert.equal(siteUrl('contoh.vercel.app').href, 'https://contoh.vercel.app/');
});

test('di komputer sendiri memakai alamat lokal', () => {
  assert.equal(siteUrl(undefined).href, 'http://localhost:3100/');
  assert.equal(siteUrl('').href, 'http://localhost:3100/');
});
