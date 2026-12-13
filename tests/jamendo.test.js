import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normJamendo, jamendoTracks } from '../src/jamendo.js';

test('normJamendo maps a Jamendo track to a stream-only remote track', () => {
  const t = normJamendo({ id: '123', name: 'Song', artist_name: 'Ana', duration: 200, image: 'https://img/x', audio: 'https://stream/x', shareurl: 'https://www.jamendo.com/track/123', audiodownload_allowed: true });
  assert.equal(t.id, 'j:123');
  assert.equal(t.source, 'jamendo');
  assert.equal(t.stream, 'https://stream/x');
  assert.equal(t.downloadable, false); // the terms allow no offline copies
  assert.equal(t.artistId, '');
});

test('jamendoTracks treats headers.status "failed" (sent with HTTP 200) as an error and drops tracks without audio', async () => {
  const reply = (body) => async () => ({ ok: true, json: async () => body });
  globalThis.fetch = reply({ headers: { status: 'failed', error_message: 'Invalid Client Id' }, results: [] });
  await assert.rejects(jamendoTracks('/tracks/', 'limit=1'), /Invalid Client Id/);
  globalThis.fetch = reply({ headers: { status: 'success' }, results: [{ id: '1', name: 'A', audio: 'https://s/1' }, { id: '2', name: 'B', audio: '' }] });
  assert.deepEqual((await jamendoTracks('/tracks/', 'limit=2')).map((t) => t.id), ['j:1']);
});
