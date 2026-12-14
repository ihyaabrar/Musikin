import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLength, normOpenverse, archiveTracks, radioSearch, normStation } from '../src/freemusic.js';

const reply = (body) => async () => ({ ok: true, json: async () => body });

test('parseLength reads seconds and clock times', () => {
  assert.equal(parseLength('245.3'), 245);
  assert.equal(parseLength('4:05'), 245);
  assert.equal(parseLength('1:02:03'), 3723);
  assert.equal(parseLength('n/a'), 0);
  assert.equal(parseLength(undefined), 0);
});

test('normOpenverse converts milliseconds, keeps https only, names the source site', () => {
  const t = normOpenverse({ id: 'u1', title: 'T', creator: 'C', duration: 235000, url: 'https://s/1.mp3', thumbnail: 'http://x/img', foreign_landing_url: 'https://www.jamendo.com/track/1', source: 'jamendo' });
  assert.equal(t.id, 'o:u1');
  assert.equal(t.duration, 235);
  assert.equal(t.art, '');
  assert.equal(t.via, 'Jamendo');
  assert.equal(t.downloadable, false);
});

test('archiveTracks keeps one copy of each track (VBR first), in track order', async () => {
  globalThis.fetch = reply({ metadata: { title: 'Live 1977', creator: 'Band' }, files: [
    { name: 'b.mp3', format: 'VBR MP3', track: '2', length: '60' },
    { name: 'a.mp3', format: 'VBR MP3', track: '1', length: '1:00' },
    { name: 'a_64kb.mp3', format: '64Kbps MP3', track: '1' },
    { name: 'cover.jpg', format: 'JPEG' },
  ] });
  const list = await archiveTracks('live-1977');
  assert.deepEqual(list.map((t) => t.title), ['a', 'b']);
  assert.equal(list[0].id, 'i:live-1977~0');
  assert.equal(list[0].stream, 'https://archive.org/download/live-1977/a.mp3');
  assert.equal(list[0].artist, 'Band');
});

test('radioSearch drops plain http, HLS and failing stations', async () => {
  const st = (over) => ({ stationuuid: 'id', name: 'S', url_resolved: 'https://s/live', codec: 'MP3', hls: 0, lastcheckok: 1, ...over });
  globalThis.fetch = reply([st({ stationuuid: 'ok' }), st({ url_resolved: 'http://s/live' }), st({ hls: 1 }), st({ lastcheckok: 0 })]);
  const list = await radioSearch('jazz');
  assert.deepEqual(list.map((t) => t.id), ['r:ok']);
  assert.equal(list[0].live, true);
});

test('a station names its country and at most two tags', () => {
  const s = normStation({ stationuuid: 'u1', name: ' Jazz FM ', countrycode: 'id', tags: 'jazz, smooth, talk', url_resolved: 'https://s.example/a' });
  assert.equal(s.title, 'Jazz FM');
  assert.equal(s.artist, 'Indonesia, jazz, smooth');
  assert.equal(normStation({ stationuuid: 'u2' }).artist, 'Radio station');
});

test('a chart song becomes a search without feat. or version notes', async () => {
  const { chartQuery, normChart } = await import('../src/freemusic.js');
  assert.equal(chartQuery('Titik Nadir (feat. Monita Tahalea)'), 'Titik Nadir');
  assert.equal(chartQuery('Last Christmas (Single Version)'), 'Last Christmas');
  assert.equal(chartQuery('Teh Hijau'), 'Teh Hijau');
  assert.equal(chartQuery('(Untitled)'), '(Untitled)');
  const songs = normChart({ feed: { results: [{ name: 'Stuck', artistName: 'LANY' }, { artistName: 'no title' }] } });
  assert.deepEqual(songs, [{ title: 'Stuck', artist: 'LANY', query: 'Stuck' }]);
  assert.deepEqual(normChart(null), []);
});
