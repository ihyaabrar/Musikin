import { shuffled } from './random.js';

// Pure queue model. `list` is the play order, `original` the unshuffled order.
export function createQueue(ids = [], start = 0, { shuffle = false, repeat = 'off' } = {}) {
  const q = { original: ids.slice(), list: ids.slice(), pos: ids.length ? start : -1, shuffle: false, repeat };
  return shuffle ? setShuffle(q, true) : q;
}

export const current = (q) => (q.pos >= 0 ? q.list[q.pos] : null);
export const upcoming = (q) => (q.pos >= 0 ? q.list.slice(q.pos + 1) : []);

export function setShuffle(q, on, rand = Math.random) {
  const cur = current(q);
  if (on) {
    const rest = q.original.slice();
    if (cur != null) rest.splice(rest.indexOf(cur), 1);
    const list = cur != null ? [cur, ...shuffled(rest, rand)] : shuffled(rest, rand);
    return { ...q, shuffle: true, list, pos: list.length ? 0 : -1 };
  }
  const list = q.original.slice();
  const pos = cur != null ? list.indexOf(cur) : -1;
  return { ...q, shuffle: false, list, pos };
}

const REPEATS = ['off', 'all', 'one'];
export const cycleRepeat = (q) => ({ ...q, repeat: REPEATS[(REPEATS.indexOf(q.repeat) + 1) % 3] });

// Returns the next queue, or null when playback should stop.
export function next(q, { auto = false } = {}) {
  if (q.pos < 0) return null;
  if (auto && q.repeat === 'one') return q;
  if (q.pos + 1 < q.list.length) return { ...q, pos: q.pos + 1 };
  if (q.repeat === 'all' || (!auto && q.repeat === 'one')) return { ...q, pos: 0 };
  return null;
}

export function prev(q) {
  if (q.pos < 0) return q;
  if (q.pos > 0) return { ...q, pos: q.pos - 1 };
  return q.repeat === 'all' ? { ...q, pos: q.list.length - 1 } : q;
}

export const jump = (q, pos) => (pos >= 0 && pos < q.list.length ? { ...q, pos } : q);

function insertAfterCurrent(arr, cur, id) {
  const out = arr.slice();
  const at = cur != null ? out.indexOf(cur) + 1 : out.length;
  out.splice(at, 0, id);
  return out;
}

export function playNext(q, id) {
  if (q.pos < 0) return createQueue([id], 0, q);
  const cur = current(q);
  const list = q.list.slice();
  list.splice(q.pos + 1, 0, id);
  return { ...q, list, original: insertAfterCurrent(q.original, cur, id) };
}

export function add(q, id) {
  if (q.pos < 0) return createQueue([id], 0, q);
  return { ...q, list: [...q.list, id], original: [...q.original, id] };
}

// Removes the item at play-order index `i`. The current track cannot be removed.
export function removeAt(q, i) {
  if (i === q.pos || i < 0 || i >= q.list.length) return q;
  const id = q.list[i];
  const list = q.list.slice();
  list.splice(i, 1);
  const original = q.original.slice();
  const oi = original.lastIndexOf(id);
  if (oi >= 0) original.splice(oi, 1);
  return { ...q, list, original, pos: i < q.pos ? q.pos - 1 : q.pos };
}

export function clearUpcoming(q) {
  if (q.pos < 0) return q;
  const cur = current(q);
  const list = q.list.slice(0, q.pos + 1);
  const keep = new Set(list);
  const original = q.original.filter((id) => keep.has(id) || id === cur);
  return { ...q, list, original };
}

// Drop ids that no longer exist (deleted imports).
export function prune(q, exists) {
  const cur = current(q);
  if (cur != null && !exists(cur)) return createQueue([], 0, q);
  const list = q.list.filter(exists);
  return { ...q, list, original: q.original.filter(exists), pos: cur != null ? list.indexOf(cur) : -1 };
}

// Moves the upcoming item at play-order index `from` to `to`. Played and current items stay put.
export function move(q, from, to) {
  const n = q.list.length;
  if (from === to || from <= q.pos || to <= q.pos || from >= n || to >= n) return q;
  const list = q.list.slice();
  list.splice(to, 0, ...list.splice(from, 1));
  // Unshuffled, the play order is the list order; shuffled, the original order is kept for un-shuffling.
  return { ...q, list, original: q.shuffle ? q.original : list.slice() };
}
