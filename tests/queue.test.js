import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../src/queue.js';
import { rng } from '../src/random.js';
import { encodeWav } from '../src/wav.js';

const ids = ['a', 'b', 'c', 'd'];

test('next stops at the end unless repeat is on', () => {
  let q = Q.createQueue(ids, 3);
  assert.equal(Q.next(q, { auto: true }), null);
  q = Q.cycleRepeat(q); // all
  assert.equal(Q.current(Q.next(q, { auto: true })), 'a');
  q = Q.cycleRepeat(q); // one
  assert.equal(Q.next(q, { auto: true }), q, 'repeat one replays on auto advance');
  assert.equal(Q.current(Q.next(q)), 'a', 'manual next still moves on');
});

test('shuffle keeps the current track first and restores order when off', () => {
  const q = Q.createQueue(ids, 2);
  const s = Q.setShuffle(q, true, rng(1));
  assert.equal(Q.current(s), 'c');
  assert.equal(s.pos, 0);
  assert.deepEqual([...s.list].sort(), [...ids].sort());
  const off = Q.setShuffle(s, false);
  assert.deepEqual(off.list, ids);
  assert.equal(Q.current(off), 'c');
});

test('play next, add and remove keep the current track', () => {
  let q = Q.createQueue(ids, 1);
  q = Q.playNext(q, 'x');
  assert.deepEqual(Q.upcoming(q), ['x', 'c', 'd']);
  q = Q.add(q, 'y');
  assert.deepEqual(Q.upcoming(q), ['x', 'c', 'd', 'y']);
  q = Q.removeAt(q, 0);
  assert.equal(Q.current(q), 'b');
  assert.equal(q.pos, 0);
  assert.equal(Q.removeAt(q, q.pos), q, 'current track cannot be removed');
  q = Q.clearUpcoming(q);
  assert.deepEqual(Q.upcoming(q), []);
});

test('playNext on an empty queue starts it', () => {
  const q = Q.playNext(Q.createQueue(), 'z');
  assert.equal(Q.current(q), 'z');
});

test('prev wraps only with repeat all', () => {
  const q = Q.createQueue(ids, 0);
  assert.equal(Q.prev(q).pos, 0);
  assert.equal(Q.prev(Q.cycleRepeat(q)).pos, 3);
});

test('prune drops missing ids and clears when the current one is gone', () => {
  const q = Q.createQueue(ids, 1);
  assert.deepEqual(Q.prune(q, (id) => id !== 'd').list, ['a', 'b', 'c']);
  assert.equal(Q.current(Q.prune(q, (id) => id !== 'b')), null);
});

test('rng is deterministic per seed', () => {
  assert.equal(rng('x')(), rng('x')());
  assert.notEqual(rng('x')(), rng('y')());
});

test('wav header is valid', () => {
  const buf = encodeWav(new Float32Array([0, 1, -1]), 22050);
  const v = new DataView(buf);
  assert.equal(buf.byteLength, 44 + 6);
  assert.equal(String.fromCharCode(...new Uint8Array(buf, 0, 4)), 'RIFF');
  assert.equal(v.getUint32(24, true), 22050);
  assert.equal(v.getInt16(46, true), 32767);
  assert.equal(v.getInt16(48, true), -32768);
});

test('move reorders upcoming tracks only, and keeps the original order when shuffled', async () => {
  const Q = await import('../src/queue.js');
  const q = Q.createQueue(['a', 'b', 'c', 'd'], 1);
  assert.deepEqual(Q.move(q, 3, 2).list, ['a', 'b', 'd', 'c']);
  assert.deepEqual(Q.move(q, 3, 2).original, ['a', 'b', 'd', 'c']);
  assert.equal(Q.move(q, 0, 3), q); // played track
  assert.equal(Q.move(q, 2, 1), q); // onto the current track
  const s = { ...q, shuffle: true };
  assert.deepEqual(Q.move(s, 2, 3).original, ['a', 'b', 'c', 'd']);
});
