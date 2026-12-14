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

test('a dead artwork host is tried again after a minute', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const src = 'https://slow.example/content/x/150x150.jpg';
  markDead('https://slow.example');
  assert.equal(artUrl(src), '');
  t.mock.timers.tick(61_000);
  assert.equal(artUrl(src), src);
});

test('isCover finds covers and versions by their title, not remixes', async () => {
  const { isCover } = await import('../src/audius.js');
  assert.equal(isCover('Perfect - Ed Sheeran Cover (AlexXx57)'), true);
  assert.equal(isCover('Hati-Hati di Jalan (Versi Akustik)'), true);
  assert.equal(isCover('Blinding Lights (Piano Version)'), true);
  assert.equal(isCover('Blinding Lights - Zaza Remix'), false);
  assert.equal(isCover('Discovery'), false); // "cover" inside a word does not count
  assert.equal(isCover(undefined), false);
});

test('coverOf keeps covers that name the searched song', async () => {
  const { coverOf } = await import('../src/audius.js');
  assert.equal(coverOf('perfect ed sheeran', { title: 'Perfect - Ed Sheeran Cover', artist: 'Alex' }), true);
  assert.equal(coverOf('hati hati di jalan', { title: 'rindu dihatiku cover', artist: 'jalanien' }), false);
  assert.equal(coverOf('hati hati di jalan', { title: 'Hati-Hati di Jalan (Cover)', artist: 'Ana' }), true);
  assert.equal(coverOf('perfect', { title: 'Perfect (Remix)', artist: 'DJ' }), false);
});

test('a mood loads tracks by Audius mood and genre tags, not by title', async () => {
  const calls = [];
  globalThis.fetch = async (url) => { calls.push(String(url)); return { ok: true, json: async () => ({ data: [] }) }; };
  const { load, MOODS } = await import('../src/audius.js');
  await load('mood:chill');
  assert.ok(calls.some((u) => u.includes('/tracks/search?query=&sort_method=popular') && u.includes(MOODS.chill)));
  const n = calls.length;
  assert.equal((await load('mood:constructor')).status, 'ready');
  assert.equal(calls.length, n);
});
