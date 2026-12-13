import { test } from 'node:test';
import assert from 'node:assert/strict';

// localStorage that can be told to run out of space.
const mem = new Map();
let full = false;
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => {
    if (full) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; }
    mem.set(k, String(v));
  },
  removeItem: (k) => mem.delete(k),
};

const S = await import('../src/store.js');
const F = await import('../src/files.js');

test('update reports a failed save, keeps the change in memory, and calls the error hook once per failure', () => {
  S.useAccount('a@example.com');
  const errors = [];
  S.onSaveError((e) => errors.push(e.name));
  assert.equal(S.update((s) => { s.volume = 0.5; }), true);
  full = true;
  assert.equal(S.update((s) => { s.volume = 0.3; }), false);
  assert.equal(S.state.volume, 0.3);
  assert.deepEqual(errors, ['QuotaExceededError']);
  full = false;
});

test('downloads are keyed per account', () => {
  S.useAccount('a@example.com');
  const a = F.offlineKey('a:1');
  S.useAccount('b@example.com');
  const b = F.offlineKey('a:1');
  assert.notEqual(a, b);
  assert.ok(a.endsWith('|a:1') && b.endsWith('|a:1'));
});

test('files without a MIME type are tried when the extension is audio', () => {
  assert.equal(F.looksLikeAudio({ type: 'audio/mpeg', name: 'x.bin' }), true);
  assert.equal(F.looksLikeAudio({ type: '', name: 'Song.FLAC' }), true);
  assert.equal(F.looksLikeAudio({ type: '', name: 'notes.txt' }), false);
  assert.equal(F.looksLikeAudio({ type: 'image/png', name: 'cover.mp3' }), false);
});

test('a backup restores into another account, checks every value, and restoring twice adds nothing', () => {
  S.useAccount('a@example.com');
  S.update((s) => {
    s.liked = ['a:T1', 'a:T2', 'f:local'];
    s.playlists = [{ id: 'p1', name: 'Road', trackIds: ['a:T1', 'a:T2'], createdAt: 1 }];
    s.remote = { 'a:T1': { id: 'a:T1', title: 'One', artist: 'X', source: 'audius', url: 'https://audius.co/x/one', mirrors: ['https://m1'] } };
  });
  const backup = JSON.parse(JSON.stringify(S.exportLibrary()));
  backup.remote['a:T1'].url = 'javascript:alert(1)';
  backup.liked.push('<img>', 42, 'g:calm-1'); // g: was the generated demo music, now gone
  backup.savedArtists = [{ id: 'u1', name: 'Art', art: 'data:text/html,x', mirrors: ['javascript:x', 'https://ok'] }];

  S.useAccount('b@example.com');
  S.update((s) => { s.playlists = [{ id: 'p1', name: 'Mine', trackIds: ['a:N2'], createdAt: 2 }]; });
  const n = S.mergeLibrary(backup);
  assert.deepEqual(n, { liked: 2, playlists: 0, artists: 1, sets: 0 });
  assert.deepEqual(S.state.liked, ['a:T1', 'a:T2']); // device file and junk dropped
  assert.equal(S.state.playlists[0].name, 'Mine'); // existing playlist kept, tracks added
  assert.deepEqual(S.state.playlists[0].trackIds, ['a:N2', 'a:T1', 'a:T2']);
  assert.equal(S.state.remote['a:T1'].title, 'One');
  assert.equal(S.state.remote['a:T1'].url, undefined); // non-https link removed
  assert.equal(S.state.savedArtists[0].art, undefined);
  assert.deepEqual(S.state.savedArtists[0].mirrors, ['https://ok']);
  assert.deepEqual(S.mergeLibrary(backup), { liked: 0, playlists: 0, artists: 0, sets: 0 });
  assert.throws(() => S.mergeLibrary({ app: 'other' }), S.BackupError);
});

test('moveId places a track before its target moving up and after it moving down', () => {
  assert.deepEqual(S.moveId(['a', 'b', 'c', 'd'], 'd', 'b'), ['a', 'd', 'b', 'c']);
  assert.deepEqual(S.moveId(['a', 'b', 'c', 'd'], 'a', 'c'), ['b', 'c', 'a', 'd']);
  assert.deepEqual(S.moveId(['a', 'b'], 'a', 'x'), ['a', 'b']);
});

test('recent searches drop duplicates (any case), skip one-letter terms and keep the last six', () => {
  S.useAccount('c@example.com');
  ['lofi', 'jazz', 'x', 'LoFi', 'a1', 'a2', 'a3', 'a4', 'a5'].forEach(S.pushSearch);
  assert.deepEqual(S.state.recentSearches, ['a5', 'a4', 'a3', 'a2', 'a1', 'LoFi']);
});

test('clearLibrary removes the library and the saved queue but keeps settings', () => {
  S.useAccount('clear@example.com');
  S.update((s) => { s.theme = 'dark'; s.reduceMotion = true; s.liked = ['a:x']; s.recentSearches = ['jazz']; });
  localStorage.setItem(S.storageKey() + ':queue', '{}');
  S.clearLibrary();
  const saved = JSON.parse(localStorage.getItem(S.storageKey()));
  assert.equal(saved.theme, 'dark');
  assert.equal(saved.reduceMotion, true);
  assert.equal(saved.liked, undefined);
  assert.equal(saved.recentSearches, undefined);
  assert.equal(localStorage.getItem(S.storageKey() + ':queue'), null);
});

test('ids of the removed generated music are dropped when a library loads', () => {
  localStorage.setItem('musikin:v1:old@example.com', JSON.stringify({ liked: ['g:calm-1', 'a:T1'], recent: ['g:x'], playlists: [{ id: 'p1', name: 'Old', trackIds: ['g:y', 'a:T1'], createdAt: 1 }] }));
  S.useAccount('old@example.com');
  assert.deepEqual(S.state.liked, ['a:T1']);
  assert.deepEqual(S.state.recent, []);
  assert.deepEqual(S.state.playlists[0].trackIds, ['a:T1']);
});
