import * as Q from './queue.js';
import { renderTrack } from './synth.js';
import { getBlob, getOffline, removeOffline } from './files.js';
import { streamUrl } from './audius.js';
import { MediaSession } from '@capgo/capacitor-media-session';
import { getTrack, pushRecent, state, update, storageKey } from './store.js';

const audio = new Audio();
audio.preload = 'auto';

// A tiny silent WAV, played inside the tap so later async play() calls are allowed on mobile.
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=';
let unlocked = false;

export const player = {
  sleepAt: 0, // timestamp, or 0
  sleepEnd: false, // stop when the current track ends
  queue: Q.createQueue(),
  status: 'idle', // idle | loading | playing | paused | error
  time: 0,
  duration: 0,
};

const subs = new Set();
const emit = (kind) => subs.forEach((fn) => fn(kind));
export const onPlayer = (fn) => { subs.add(fn); return () => subs.delete(fn); };

// Rendered generated tracks, kept small so memory stays bounded.
const urlCache = new Map();
const pending = new Map();
function remember(id, url) {
  urlCache.set(id, url);
  while (urlCache.size > 6) {
    const [old, oldUrl] = urlCache.entries().next().value;
    if (old === Q.current(player.queue)) break;
    URL.revokeObjectURL(oldUrl);
    urlCache.delete(old);
  }
}

async function urlFor(track) {
  if (track.stream && track.source !== 'audius') return track.stream; // Jamendo, Openverse, Internet Archive, radio: stream only
  if (track.source === 'audius' && !state.offline[track.id]) return streamUrl(track.id); // streamed, the browser buffers it
  if (urlCache.has(track.id)) return urlCache.get(track.id);
  if (track.source === 'audius') {
    // A download whose file is gone (evicted, or removed elsewhere) streams instead, and is unlisted.
    const blob = await getOffline(track.id).catch(() => null);
    if (!blob) {
      removeOffline(track.id); // also drops its saved artwork
      return streamUrl(track.id);
    }
    const url = URL.createObjectURL(blob);
    remember(track.id, url);
    return url;
  }
  if (!pending.has(track.id)) {
    const job = (async () => {
      const blob = track.source === 'gen' ? await renderTrack(track) : await getBlob(track.id); // imported files
      if (!blob) throw new Error('missing file');
      const url = URL.createObjectURL(blob);
      remember(track.id, url);
      return url;
    })().finally(() => pending.delete(track.id));
    pending.set(track.id, job);
  }
  return pending.get(track.id);
}

function unlock() {
  if (unlocked) return;
  unlocked = true;
  const a = new Audio(SILENT);
  a.play().catch(() => {});
}

let loadToken = 0;
let resume = null; // { id, at }: where a queue restored after a restart left off
async function loadCurrent(autoplay = true) {
  const id = Q.current(player.queue);
  const at = resume?.id === id ? resume.at : 0;
  resume = null;
  const track = getTrack(id);
  const token = ++loadToken;
  if (!track) {
    audio.removeAttribute('src');
    player.status = 'idle';
    emit('track');
    return;
  }
  player.status = 'loading';
  // Silence the previous track now: rendering or reading the next one can take a moment,
  // and its late 'ended' or 'timeupdate' events must not act on the new queue.
  audio.pause();
  player.time = 0;
  player.duration = track.duration || 0;
  emit('track');
  try {
    const url = await urlFor(track);
    if (token !== loadToken) return;
    audio.src = url;
    if (at) audio.currentTime = at;
    if (autoplay) await audio.play();
    else player.status = 'paused';
    pushRecent(track.id);
    mediaSession(track);
    prefetchNext();
  } catch (err) {
    if (token !== loadToken) return;
    if (err?.name === 'NotAllowedError') {
      player.status = 'paused';
    } else {
      player.status = 'error';
      console.warn('Musikin: could not play', track.id, err);
    }
  }
  emit('status');
}

function prefetchNext() {
  const n = Q.next(player.queue, { auto: true });
  const t = n && getTrack(Q.current(n));
  if (t && t.source === 'gen' && !urlCache.has(t.id)) setTimeout(() => urlFor(t).catch(() => {}), 1500);
}

function setQueue(q, autoplay = true) {
  player.queue = q;
  return loadCurrent(autoplay);
}

export function playList(ids, start = 0, { shuffle = false } = {}) {
  if (!ids.length) return;
  unlock();
  const q = Q.createQueue(ids, start, { repeat: player.queue.repeat });
  return setQueue(shuffle ? Q.setShuffle(q, true) : player.queue.shuffle ? Q.setShuffle(q, true) : q);
}

// Radio from a track: if it is the one playing, it keeps playing and only what follows changes.
export function startRadio(seedId, ids) {
  if (Q.current(player.queue) === seedId && audio.src) {
    player.queue = Q.createQueue([seedId, ...ids], 0, { repeat: player.queue.repeat });
    emit('queue');
    return;
  }
  playList([seedId, ...ids], 0);
}

export function toggle() {
  unlock();
  if (player.status === 'error') return loadCurrent(true);
  if (!audio.src) return Q.current(player.queue) ? loadCurrent(true) : undefined;
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
}

export function next() {
  unlock();
  const n = Q.next(player.queue);
  if (n) setQueue(n);
  else continueWith(false); // Next on the last track: keep going with similar tracks if allowed
}

export function prev() {
  unlock();
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  const p = Q.prev(player.queue);
  if (p.pos === player.queue.pos) { audio.currentTime = 0; return; }
  setQueue(p);
}

export function seek(sec) {
  if (!audio.src || !Number.isFinite(audio.duration)) return;
  audio.currentTime = Math.max(0, Math.min(audio.duration, sec));
}

// While a slider is dragged only the audio changes; the value is saved when the drag ends,
// so the page is not re-rendered under the user's finger.
export function setVolume(v, save = true) {
  audio.volume = v;
  if (save) update((s) => { s.volume = v; });
  else state.volume = v;
}

export function toggleShuffle() {
  player.queue = Q.setShuffle(player.queue, !player.queue.shuffle);
  emit('queue');
  prefetchNext();
}

export function cycleRepeat() {
  player.queue = Q.cycleRepeat(player.queue);
  emit('queue');
}

export function playNext(id) {
  const wasEmpty = player.queue.pos < 0;
  player.queue = Q.playNext(player.queue, id);
  wasEmpty ? loadCurrent(true) : emit('queue');
}

export function addToQueue(id) {
  const wasEmpty = player.queue.pos < 0;
  player.queue = Q.add(player.queue, id);
  wasEmpty ? loadCurrent(true) : emit('queue');
}

export function removeFromQueue(i) {
  player.queue = Q.removeAt(player.queue, i);
  emit('queue');
}

export function jumpTo(i) {
  unlock();
  setQueue(Q.jump(player.queue, i));
}

export function moveInQueue(from, to) {
  player.queue = Q.move(player.queue, from, to);
  emit('queue');
}

// Undo for a removal: puts an earlier queue back if the same track is still playing.
export function restoreUpcoming(q) {
  if (Q.current(q) !== Q.current(player.queue)) return;
  player.queue = q;
  emit('queue');
}

export function clearQueue() {
  player.queue = Q.clearUpcoming(player.queue);
  emit('queue');
}

// Called after imports are deleted.
export function pruneQueue() {
  const before = Q.current(player.queue);
  player.queue = Q.prune(player.queue, (id) => !!getTrack(id));
  if (Q.current(player.queue) !== before) {
    audio.pause();
    loadCurrent(false);
  } else emit('queue');
}

audio.addEventListener('playing', () => { player.status = 'playing'; emit('status'); });
audio.addEventListener('pause', () => { if (player.status === 'playing') player.status = 'paused'; emit('status'); });
audio.addEventListener('timeupdate', () => {
  if (player.status === 'loading') return;
  player.time = audio.currentTime;
  if (Number.isFinite(audio.duration)) player.duration = audio.duration;
  emit('time');
});
audio.addEventListener('ended', () => {
  if (player.status === 'loading') return; // the old track ending while the next one loads
  if (player.sleepEnd) { clearSleep(); player.status = 'paused'; emit('status'); return; }
  const n = Q.next(player.queue, { auto: true });
  if (!n) { continueWith(); return; }
  if (n === player.queue) { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  setQueue(n);
});
audio.addEventListener('error', () => {
  if (!audio.getAttribute('src')) return;
  player.status = 'error';
  emit('status');
});

// Lock screen, notification and media keys. On Android the plugin also runs a
// media-playback foreground service, which keeps audio going with the screen off.
function mediaSession(track) {
  MediaSession.setMetadata({
    title: track.title, artist: track.artist, album: 'Musikin',
    artwork: track.art ? [{ src: track.art, sizes: '480x480', type: 'image/jpeg' }] : [],
  }).catch(() => {});
}

let lastPos = 0;
function syncSession(kind) {
  const state = player.status === 'playing' ? 'playing' : player.status === 'idle' ? 'none' : 'paused';
  if (kind !== 'time') MediaSession.setPlaybackState({ playbackState: state }).catch(() => {});
  // Position every 5 s is enough for the notification's progress bar.
  const now = Date.now();
  if (Number.isFinite(audio.duration) && audio.duration > 0 && (kind !== 'time' || now - lastPos > 5000)) {
    lastPos = now;
    MediaSession.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: audio.playbackRate }).catch(() => {});
  }
}
onPlayer(syncSession);

const handlers = {
  play: () => { if (audio.paused) toggle(); },
  pause: () => { if (!audio.paused) toggle(); },
  stop: () => audio.pause(),
  nexttrack: () => next(),
  previoustrack: () => prev(),
  seekto: (d) => d.seekTime != null && seek(d.seekTime),
  seekforward: () => seek(audio.currentTime + 10),
  seekbackward: () => seek(audio.currentTime - 10),
};
for (const [action, fn] of Object.entries(handlers)) {
  MediaSession.setActionHandler({ action }, fn).catch(() => {});
}

// When the queue runs out, main.js may supply more (similar tracks). Otherwise playback stops.
let onQueueEnd = null;
export const setQueueEnd = (fn) => { onQueueEnd = fn; };
async function continueWith(ended = true) {
  const before = player.queue;
  const token = loadToken;
  const ids = onQueueEnd ? await onQueueEnd(currentTrack()).catch(() => []) : [];
  // The user picked something else while similar tracks loaded: leave their choice alone.
  if (player.queue !== before || loadToken !== token) return;
  const fresh = (ids || []).filter((id) => !player.queue.list.includes(id));
  if (!fresh.length) {
    if (ended) { player.status = 'paused'; audio.currentTime = 0; emit('status'); }
    return;
  }
  let q = player.queue;
  for (const id of fresh) q = Q.add(q, id);
  setQueue(Q.next(q, { auto: true }) || q);
}

export const currentTrack = () => getTrack(Q.current(player.queue));

// The queue is saved per account, so it comes back after Android ends the app in the background.
let savedAt = 0;
onPlayer((kind) => {
  const k = storageKey();
  if (!k || (kind === 'time' && Date.now() - savedAt < 5000)) return;
  savedAt = Date.now();
  const { list, original, pos, shuffle, repeat } = player.queue;
  try { localStorage.setItem(k + ':queue', JSON.stringify({ list, original, pos, shuffle, repeat, time: player.time })); } catch { /* storage full: the queue is only a convenience */ }
});

// Called once at sign-in. The restored track waits, paused, at the saved position.
export function restoreQueue() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(storageKey() + ':queue')); } catch { /* corrupt: start empty */ }
  const ids = (x) => (Array.isArray(x) ? x.filter((id) => typeof id === 'string') : []);
  if (!s || !Number.isInteger(s.pos) || s.pos < 0) return;
  const list = ids(s.list);
  const q = Q.prune({ list, original: ids(s.original).length ? ids(s.original) : list, pos: Math.min(s.pos, list.length - 1), shuffle: !!s.shuffle,
    repeat: ['off', 'all', 'one'].includes(s.repeat) ? s.repeat : 'off' }, (id) => !!getTrack(id));
  if (q.pos < 0) return;
  player.queue = q;
  player.status = 'paused';
  player.time = Number(s.time) || 0;
  player.duration = currentTrack()?.duration || 0;
  resume = { id: Q.current(q), at: player.time };
  emit('track');
}
export const upcomingIds = () => Q.upcoming(player.queue);

// Render a generated track ahead of time (used for today's pick) so the first tap plays at once.
export function warm(id) {
  const t = getTrack(id);
  if (t && t.source === 'gen' && !urlCache.has(t.id)) urlFor(t).catch(() => {});
}

// Called once the account's preferences are loaded.
export function applyPrefs() {
  audio.volume = state.volume;
  setSpeed(state.speed, false);
}

export function setSpeed(rate, save = true) {
  audio.defaultPlaybackRate = rate; // survives a new src
  audio.playbackRate = rate;
  if (save) update((s) => { s.speed = rate; });
}

// Sleep timer: minutes > 0 pauses after that long, 'end' pauses when the track ends, 0 turns it off.
let sleepTimer;
function clearSleep() {
  clearTimeout(sleepTimer);
  player.sleepAt = 0;
  player.sleepEnd = false;
}
export function setSleep(value) {
  clearSleep();
  if (value === 'end') player.sleepEnd = true;
  else if (value > 0) {
    player.sleepAt = Date.now() + value * 60000;
    sleepTimer = setTimeout(() => { audio.pause(); clearSleep(); emit('sleep'); }, value * 60000);
  }
  emit('sleep');
}
