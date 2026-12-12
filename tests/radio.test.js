import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mixRadio, artUrl, markDead } from '../src/audius.js';

test('radio mixes two genre picks per artist pick, without the seed or repeats', () => {
  const out = mixRadio('a:seed', ['a:g1', 'a:g2', 'a:seed', 'a:g3', 'a:g4'], ['a:x1', 'a:g1', 'a:x2']);
  assert.deepEqual(out, ['a:g1', 'a:g2', 'a:x1', 'a:g3', 'a:g4', 'a:x2']);
});

test('radio respects the length limit and handles empty sources', () => {
  assert.equal(mixRadio('s', Array.from({ length: 50 }, (_, i) => 'g' + i), [], 30).length, 30);
  assert.deepEqual(mixRadio('s', [], []), []);
  assert.deepEqual(mixRadio('s', [], ['a', 'b']), ['a', 'b']);
});

test('artwork falls back to a live mirror once a host is marked dead', () => {
  const src = 'https://dead.example/content/abc/150x150.jpg';
  const mirrors = ['https://m1.example', 'https://m2.example'];
  assert.equal(artUrl(src, mirrors), src);
  markDead('https://dead.example');
  assert.equal(artUrl(src, mirrors), 'https://m1.example/content/abc/150x150.jpg');
  markDead('https://m1.example');
  assert.equal(artUrl(src, mirrors), 'https://m2.example/content/abc/150x150.jpg');
  markDead('https://m2.example');
  assert.equal(artUrl(src, mirrors), '');
});
