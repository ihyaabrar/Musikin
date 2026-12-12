import { state, update, uid, storageKey, getTrack } from './store.js';
import { streamUrl } from './audius.js';

// Imported audio files live in IndexedDB so they survive reloads and stay on the device.
const DB = 'musikin-files';
let dbp;
function db() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('blobs');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }).catch((err) => { dbp = null; throw err; }); // a failed open can be retried later
  return dbp;
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('blobs', mode);
    const req = fn(t.objectStore('blobs'));
    t.oncomplete = () => res(req?.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}

export const getBlob = (id) => tx('readonly', (s) => s.get(id));

// Ask the browser not to evict our files when disk space runs low. Best effort.
const keep = () => navigator.storage?.persist?.().catch(() => {});

export class StorageFullError extends Error {}

// Some Android pickers give no MIME type, so the extension decides whether to try the file.
const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm|weba)$/i;
export const looksLikeAudio = (file) => file.type.startsWith('audio/') || (!file.type && AUDIO_EXT.test(file.name));

function probeDuration(blob) {
  return new Promise((res) => {
    const a = new Audio();
    const url = URL.createObjectURL(blob);
    let timer;
    const done = (d) => { clearTimeout(timer); a.onloadedmetadata = a.onerror = null; URL.revokeObjectURL(url); res(d); };
    timer = setTimeout(() => done(null), 10000); // a decoder that never answers must not hang the import
    a.preload = 'metadata';
    a.onloadedmetadata = () => done(Number.isFinite(a.duration) ? Math.round(a.duration) : 0);
    a.onerror = () => done(null);
    a.src = url;
  });
}

// Returns { added, skipped } counts. Files the browser cannot decode are skipped.
export async function importFiles(fileList) {
  let added = 0;
  let skipped = 0;
  for (const file of fileList) {
    if (!looksLikeAudio(file)) { skipped++; continue; }
    const duration = await probeDuration(file);
    if (duration === null) { skipped++; continue; }
    const id = `f:${uid()}`;
    await tx('readwrite', (s) => s.put(file, id));
    const title = file.name.replace(/\.[^.]+$/, '');
    if (!update((st) => { st.imports = [...st.imports, { id, title, duration, size: file.size }]; })) {
      await tx('readwrite', (s) => s.delete(id)).catch(() => {}); // no list entry: do not leave the blob behind
      throw new StorageFullError('library could not be saved');
    }
    added++;
    keep();
  }
  return { added, skipped };
}

export async function deleteImport(id) {
  await tx('readwrite', (s) => s.delete(id));
  update((st) => {
    st.imports = st.imports.filter((f) => f.id !== id);
    st.liked = st.liked.filter((x) => x !== id);
    st.recent = st.recent.filter((x) => x !== id);
    st.playlists.forEach((p) => { p.trackIds = p.trackIds.filter((x) => x !== id); });
  });
}


// ---------- offline downloads (Audius tracks whose artist allows it) ----------
export const downloading = new Set();

// Downloads are stored per account, so one account removing a track never removes another's.
export const offlineKey = (id) => `${storageKey()}|${id}`;
export const getOffline = (id) => getBlob(offlineKey(id));

// Artwork is saved next to each download, so the track keeps its cover without internet.
// offlineArt maps track id to an object URL the views can show at once.
export const offlineArt = new Map();
const artKey = (id) => `${offlineKey(id)}#art`;

// Best effort: a track without saved artwork still plays and shows its generated cover.
async function saveArt(track) {
  let path;
  try { path = new URL(track.art).pathname; } catch { return; } // no artwork, or not a URL
  for (const url of [track.art, ...(track.mirrors || []).map((m) => m + path)]) {
    try {
      const res = await fetch(url);
      const blob = res.ok && await res.blob();
      if (!blob?.type.startsWith('image/')) continue;
      await tx('readwrite', (s) => s.put(blob, artKey(track.id)));
      showArt(track.id, blob);
      return;
    } catch { /* host down or no CORS header: try the next mirror */ }
  }
}

function showArt(id, blob) {
  if (offlineArt.has(id)) URL.revokeObjectURL(offlineArt.get(id));
  if (blob) offlineArt.set(id, URL.createObjectURL(blob));
  else offlineArt.delete(id);
}

// After sign-in: load this account's saved artwork. Downloads made before artwork
// was saved get it now, when online.
export async function loadOfflineArt() {
  [...offlineArt.keys()].forEach((id) => showArt(id, null));
  for (const id of Object.keys(state.offline)) {
    const blob = await getBlob(artKey(id)).catch(() => null);
    if (blob) showArt(id, blob);
    else if (navigator.onLine) await saveArt(getTrack(id));
  }
}

export async function saveOffline(track) {
  if (!track?.downloadable || state.offline[track.id] || downloading.has(track.id)) return false;
  downloading.add(track.id);
  try {
    const res = await fetch(streamUrl(track.id));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const key = offlineKey(track.id);
    await tx('readwrite', (s) => s.put(blob, key));
    if (!update((st) => { st.offline = { ...st.offline, [track.id]: { size: blob.size, savedAt: Date.now() } }; })) {
      await tx('readwrite', (s) => s.delete(key)).catch(() => {});
      throw new StorageFullError('library could not be saved');
    }
    await saveArt(track);
    keep();
    return true;
  } finally {
    downloading.delete(track.id);
  }
}

async function deleteDownload(id) {
  await tx('readwrite', (s) => { s.delete(artKey(id)); return s.delete(offlineKey(id)); }).catch(() => {}); // already gone
  showArt(id, null);
}

export async function removeOffline(id) {
  await deleteDownload(id);
  update((st) => { const o = { ...st.offline }; delete o[id]; st.offline = o; });
}

export async function removeAllOffline() {
  for (const id of Object.keys(state.offline)) await deleteDownload(id);
  update((st) => { st.offline = {}; });
}
