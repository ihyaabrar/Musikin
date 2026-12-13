import { remoteTracks, peek, setSeedLookup } from './audius.js';

// Streamed tracks, by id prefix. Their details are kept in state.remote while the user keeps them.
const REMOTE = { a: 'audius', j: 'jamendo', o: 'openverse', i: 'archive', r: 'radio' };
const remoteSource = (id) => (id[1] === ':' && REMOTE[id[0]]) || '';

const LEGACY_KEY = 'musikin:v1';
const DEFAULTS = {
  liked: [], playlists: [], recent: [], imports: [], remote: {}, offline: {},
  savedArtists: [], savedSets: [], // snapshots of Audius artists and playlists, newest first
  recentSearches: [], librarySort: 'recent',
  theme: 'system', volume: 0.9, speed: 1, reduceMotion: false, artwork: true, homeAudius: true, autoRadio: true, haptics: true,
};
// Settings, not library: Clear my library keeps them.
const PREFS = ['theme', 'volume', 'speed', 'reduceMotion', 'artwork', 'homeAudius', 'autoRadio', 'haptics', 'librarySort'];

// Each account has its own library under its own key. No account: nothing is saved.
let key = null;
export const storageKey = () => key;
export const state = { ...DEFAULTS };

export function useAccount(email, { adoptLegacy = false } = {}) {
  key = `${LEGACY_KEY}:${email}`;
  // Data from before accounts existed goes to the first account made on this device.
  if (adoptLegacy && localStorage.getItem(LEGACY_KEY) && !localStorage.getItem(key)) {
    localStorage.setItem(key, localStorage.getItem(LEGACY_KEY));
    localStorage.removeItem(LEGACY_KEY);
  }
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch { /* corrupt: start clean */ }
  Object.assign(state, structuredClone(DEFAULTS), saved);
  // The generated demo music is gone; its ids (g:) left in older libraries are dropped.
  const real = (ids) => ids.filter((id) => !id.startsWith('g:'));
  state.liked = real(state.liked);
  state.recent = real(state.recent);
  state.playlists.forEach((p) => { p.trackIds = real(p.trackIds); });
}

export function clearAccountData() {
  if (!key) return;
  localStorage.removeItem(key);
  localStorage.removeItem(key + ':queue');
}

// Clear my library: everything the user collected goes, their settings stay.
export function clearLibrary() {
  if (!key) return;
  localStorage.setItem(key, JSON.stringify(Object.fromEntries(PREFS.map((k) => [k, state[k]]))));
  localStorage.removeItem(key + ':queue');
}
const subs = new Set();

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

// Keep metadata only for streamed tracks the user kept (liked, playlist, history, downloads).
function keepRemote(s) {
  const used = new Set([...s.liked, ...s.recent, ...Object.keys(s.offline), ...s.playlists.flatMap((p) => p.trackIds)]);
  const next = {};
  for (const id of used) {
    if (remoteSource(id)) {
      const t = remoteTracks.get(id) || s.remote[id];
      if (t) next[id] = t;
    }
  }
  s.remote = next;
}

// main.js shows a message when saving fails; set with onSaveError.
let saveError = () => {};
export const onSaveError = (fn) => { saveError = fn; };

// Returns false when the change could not be saved (storage full or blocked).
// The change still applies in memory for this visit.
export function update(fn, { quiet = false } = {}) {
  fn(state);
  keepRemote(state);
  let ok = true;
  try {
    if (key) localStorage.setItem(key, JSON.stringify(state));
  } catch (err) {
    ok = false;
    saveError(err);
  }
  if (!quiet) subs.forEach((s) => s());
  return ok;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export function getTrack(id) {
  if (!id) return null;
  if (remoteSource(id)) return remoteTracks.get(id) || state.remote[id] || null;
  if (id.startsWith('f:')) {
    const f = state.imports.find((x) => x.id === id);
    return f ? { ...f, artist: 'On this device', source: 'file' } : null;
  }
  return null;
}

export const isLiked = (id) => state.liked.includes(id);
setSeedLookup((id) => getTrack(id));

export const isSaved = (kind, id) => (kind === 'artist' ? state.savedArtists : state.savedSets).some((x) => x.id === id);
// Saves a snapshot so the Library can show it offline. Returns true when it is now saved.
export function toggleSaved(kind, obj) {
  const k = kind === 'artist' ? 'savedArtists' : 'savedSets';
  const on = !isSaved(kind, obj.id);
  update((s) => { s[k] = on ? [{ ...obj, savedAt: Date.now() }, ...s[k]] : s[k].filter((x) => x.id !== obj.id); });
  return on;
}
export const isOffline = (id) => !!state.offline[id];
export function toggleLike(id) {
  update((s) => {
    s.liked = s.liked.includes(id) ? s.liked.filter((x) => x !== id) : [id, ...s.liked];
  });
}

// Searches the user acted on (opened or played a result, or pressed Enter), newest first.
export function pushSearch(q) {
  const term = q.trim().slice(0, 80);
  if (term.length < 2) return;
  update((s) => { s.recentSearches = [term, ...s.recentSearches.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6); }, { quiet: true });
}

export function pushRecent(id) {
  update((s) => {
    s.recent = [id, ...s.recent.filter((x) => x !== id)].slice(0, 12);
  });
}

export const getPlaylist = (id) => state.playlists.find((p) => p.id === id) || null;

export function createPlaylist(name, trackIds = []) {
  const p = { id: uid(), name: name.trim(), trackIds, createdAt: Date.now() };
  update((s) => { s.playlists = [p, ...s.playlists]; });
  return p;
}

export function renamePlaylist(id, name) {
  update(() => { const p = getPlaylist(id); if (p) p.name = name.trim(); });
}

export function deletePlaylist(id) {
  update((s) => { s.playlists = s.playlists.filter((p) => p.id !== id); });
}

// Returns false when the track is already in the playlist.
export function addToPlaylist(pid, tid) {
  const p = getPlaylist(pid);
  if (!p || p.trackIds.includes(tid)) return false;
  update(() => { p.trackIds.push(tid); });
  return true;
}

export function removeFromPlaylist(pid, tid) {
  update(() => { const p = getPlaylist(pid); if (p) p.trackIds = p.trackIds.filter((x) => x !== tid); });
}

// List keys are how views tell the player "play this list".
export function listIds(key) {
  if (key === 'liked') return state.liked.filter(getTrack);
  if (key === 'imports') return state.imports.map((f) => f.id);
  if (key === 'downloads') return Object.keys(state.offline).filter(getTrack);
  if (key === 'recent') return state.recent.filter(getTrack);
  if (key.startsWith('p:')) return (getPlaylist(key.slice(2))?.trackIds || []).filter(getTrack);
  if (key.startsWith('au:')) return peek(key.slice(3))?.ids || [];
  if (key.startsWith('ids:')) return key.slice(4).split(',').filter(getTrack);
  return [];
}

export const totalDuration = (ids) => ids.reduce((sum, id) => sum + (getTrack(id)?.duration || 0), 0);

// ---------- backup ----------
// A backup holds what cannot be found again: likes, playlists, saved artists and playlists,
// and the Audius track details they need. Files on this device and downloads stay out
// (they are large and belong to the device), and so do device preferences.
export function exportLibrary() {
  const { liked, playlists, savedArtists, savedSets, remote } = state;
  return { app: 'musikin', version: 1, exportedAt: new Date().toISOString(), liked, playlists, savedArtists, savedSets, remote };
}

// The file comes from outside, so every value is checked before it enters the library.
const TRACK_ID = /^[ajoir]:[\w.~-]{1,128}$/; // streamed tracks; device files do not travel
const okId = (x) => typeof x === 'string' && TRACK_ID.test(x);
const okText = (x) => typeof x === 'string' && x.length <= 300;
// Links are shown as href and src: anything other than https is dropped.
const okValue = (v) => (typeof v === 'string' ? !/^[a-z][\w+.-]*:/i.test(v) || v.startsWith('https://') : typeof v === 'number' || typeof v === 'boolean');
function snapshot(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o) || !okText(o.id)) return null;
  const out = {};
  for (const [k, v] of Object.entries(o)) {
    if (Array.isArray(v)) out[k] = v.filter((x) => typeof x === 'string' && x.startsWith('https://'));
    else if (okValue(v) && (typeof v !== 'string' || v.length <= 2000)) out[k] = v;
  }
  return out;
}

export class BackupError extends Error {}

// Adds the backup to the current library; nothing already here is removed or replaced.
// Returns counts of what was added. Throws BackupError when the file is not a Musikin backup.
export function mergeLibrary(data) {
  if (data?.app !== 'musikin' || data.version !== 1) throw new BackupError('not a Musikin backup');
  const arr = (x) => (Array.isArray(x) ? x : []);
  const added = { liked: 0, playlists: 0, artists: 0, sets: 0 };
  const ok = update((s) => {
    for (const [id, t] of Object.entries(data.remote || {})) {
      const clean = okId(id) && snapshot(t);
      if (clean && !s.remote[id]) s.remote[id] = { ...clean, id, source: remoteSource(id) };
    }
    const liked = arr(data.liked).filter((id) => okId(id) && !s.liked.includes(id));
    s.liked = [...s.liked, ...liked];
    added.liked = liked.length;
    for (const p of arr(data.playlists)) {
      if (!okText(p?.id) || !okText(p.name) || !p.name.trim()) continue;
      const ids = [...new Set(arr(p.trackIds).filter(okId))];
      const mine = s.playlists.find((x) => x.id === p.id);
      if (mine) mine.trackIds = [...mine.trackIds, ...ids.filter((id) => !mine.trackIds.includes(id))];
      else { s.playlists.push({ id: p.id, name: p.name.trim(), trackIds: ids, createdAt: Number(p.createdAt) || Date.now() }); added.playlists++; }
    }
    for (const [k, n] of [['savedArtists', 'artists'], ['savedSets', 'sets']]) {
      const fresh = arr(data[k]).map(snapshot).filter((o) => o && !s[k].some((x) => x.id === o.id));
      s[k] = [...s[k], ...fresh];
      added[n] = fresh.length;
    }
  });
  if (!ok) throw new BackupError('storage full');
  return added;
}

// Puts `fromId` where `toId` is: before it when moving up, after it when moving down.
// Ids, not positions, because a playlist view hides tracks that no longer exist.
export function moveId(arr, fromId, toId) {
  const from = arr.indexOf(fromId);
  const to = arr.indexOf(toId);
  if (from < 0 || to < 0 || from === to) return arr;
  const out = arr.filter((x) => x !== fromId);
  out.splice(out.indexOf(toId) + (from < to ? 1 : 0), 0, fromId);
  return out;
}

export function movePlaylistTrack(pid, fromId, toId) {
  update(() => { const p = getPlaylist(pid); if (p) p.trackIds = moveId(p.trackIds, fromId, toId); });
}
