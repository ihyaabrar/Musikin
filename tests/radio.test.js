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

test('isCover finds covers, remixes and other versions by their title', async () => {
  const { isCover } = await import('../src/audius.js');
  assert.equal(isCover('Perfect - Ed Sheeran Cover (AlexXx57)'), true);
  assert.equal(isCover('Hati-Hati di Jalan (Versi Akustik)'), true);
  assert.equal(isCover('Blinding Lights (Piano Version)'), true);
  assert.equal(isCover('Blinding Lights - Zaza Remix'), true);
  assert.equal(isCover('Nightcore - Blinding Lights'), true);
  assert.equal(isCover('blinding lights (sped up)'), true);
  assert.equal(isCover('Live Your Life'), false); // "live" alone is not a version
  assert.equal(isCover('Discovery'), false); // "cover" inside a word does not count
  assert.equal(isCover(undefined), false);
});

test('coverOf keeps covers that name the searched song', async () => {
  const { coverOf } = await import('../src/audius.js');
  assert.equal(coverOf('perfect ed sheeran', { title: 'Perfect - Ed Sheeran Cover', artist: 'Alex' }), true);
  assert.equal(coverOf('hati hati di jalan', { title: 'rindu dihatiku cover', artist: 'jalanien' }), false);
  assert.equal(coverOf('hati hati di jalan', { title: 'Hati-Hati di Jalan (Cover)', artist: 'Ana' }), true);
  assert.equal(coverOf('perfect', { title: 'Perfect (Remix)', artist: 'DJ' }), true);
  assert.equal(coverOf('perfect', { title: 'Imperfect (Remix)', artist: 'DJ' }), false);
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

test('a short song name must be a whole part of the title, not inside another song', async () => {
  const { coverOf } = await import('../src/audius.js');
  const v = (q, title) => coverOf(q, { title, artist: 'x' });
  assert.equal(v('stuck', 'Stuck on you (Acoustic)'), false);
  assert.equal(v('about you', "Thinkin' About You [Instrumental]"), false);
  assert.equal(v('vogue', "En Vogue - My Lovin' (Remix)"), false);
  assert.equal(v("like it's christmas", "It's Beginning to Look a Lot Like Christmas [Remix]"), false);
  assert.equal(v('the cure', 'Olivia Rodrigo - The Cure (A Priori Remix)'), true);
  assert.equal(v('last christmas', 'Last Christmas Cover Song New Version 2024'), true);
  assert.equal(v('blinding lights', 'Y2meta.app - Nightcore - Blinding Lights'), true);
  assert.equal(v('mmg', 'Trap Queen (MMG Remix)'), false); // a credit in brackets is not the song
  assert.equal(v('stuck', 'Stuck (NOLA Bounce) [TikTok Version]'), true);
});

test('browse lists drop long mixes and repeated songs', async () => {
  const { songs, remoteTracks } = await import('../src/audius.js');
  const put = (id, title, artist, duration) => remoteTracks.set(id, { id, title, artist, duration });
  put('a:s1', 'Song', 'Ana', 200);
  put('a:s2', 'song ', 'ANA', 210); // same song uploaded twice
  put('a:s3', 'Year Mix', 'DJ', 72 * 60);
  put('a:s4', 'Other', 'Ana', 180);
  assert.deepEqual(songs(['a:s1', 'a:s2', 'a:s3', 'a:s4', 'a:none']), ['a:s1', 'a:s4']);
});
