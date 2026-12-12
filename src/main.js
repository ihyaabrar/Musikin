import '@fontsource-variable/fraunces';
import '@fontsource-variable/hanken-grotesk';
import './styles.css';
import * as V from './views.js';
import { icon } from './icons.js';
import { esc, clock, tintHsl, hexTint } from './format.js';
import { getCollection, featuredCollection } from './catalog.js';
import {
  state, subscribe, update, getTrack, toggleLike, listIds, getPlaylist, toggleSaved,
  createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist,
  exportLibrary, mergeLibrary, BackupError, movePlaylistTrack, pushSearch,
} from './store.js';
import { importFiles, deleteImport, saveOffline, removeOffline, removeAllOffline, downloading, StorageFullError, loadOfflineArt } from './files.js';
import { Capacitor } from '@capacitor/core';
import * as P from './player.js';
import { onRemote, load as loadRemote, peek as peekRemote, markDead, artUrl } from './audius.js';
import * as A from './auth.js';
import { authScreen } from './authview.js';
import { logoSvg } from './brand.js';
import { useAccount, clearAccountData, onSaveError } from './store.js';

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const npDialog = $('#np');
const queueDialog = $('#queue');
const menuDialog = $('#menu');
const pickDialog = $('#pick');
const promptDialog = $('#prompt');
const confirmDialog = $('#confirm');
const fileInput = $('#file');
let user = null; // signed-in email

// ---------- theme ----------
const media = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = state.theme === 'system' ? (media.matches ? 'dark' : 'light') : state.theme;
  document.documentElement.dataset.theme = t;
  document.documentElement.dataset.motion = state.reduceMotion ? 'reduce' : 'full';
  $('meta[name="theme-color"]').content = t === 'dark' ? '#0a1120' : '#f2f5fa';
}
media.addEventListener('change', applyTheme);
applyTheme();

// ---------- toast ----------
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
}

// ---------- router ----------
let searchQuery = '';
let searchTab = 'tracks';
let reorderId = null; // playlist shown in Edit order mode
function route() {
  const [, name = '', id = ''] = (location.hash || '#/').split('/');
  try { return { name, id: decodeURIComponent(id) }; } catch { return { name: '404', id: '' }; } // malformed %-escape
}

const TITLES = { '': 'Home', search: 'Search', library: 'Library', settings: 'Settings', liked: 'Liked songs', imports: 'On this device', downloads: 'Downloads' };

function renderView({ keepScroll = true } = {}) {
  const { name, id } = route();
  const focusKey = document.activeElement?.dataset?.key;
  const scroll = window.scrollY;
  let html;
  let title = TITLES[name];
  switch (name) {
    case '': html = V.home(); break;
    case 'search': html = V.search(searchQuery, searchTab); break;
    case 'library': html = V.library(); break;
    case 'settings': html = V.settings({ email: user, since: A.accountInfo(user)?.createdAt || Date.now() }); break;
    case 'liked': html = V.liked(); break;
    case 'imports': html = V.imports(); break;
    case 'downloads': html = V.downloads(); break;
    case 'c': html = V.collection(id); title = getCollection(id)?.title; break;
    case 'p': html = V.playlist(id, reorderId === id); title = getPlaylist(id)?.name; break;
    case 'a': html = V.remoteList(id); title = V.remoteTitle(id); break;
    case 'artist': html = V.artist(id); title = (peekRemote('user:' + id)?.value || state.savedArtists.find((a) => a.id === id))?.name || 'Artist'; break;
    case 'ap': html = V.audiusSet(id); title = (peekRemote('set:' + id)?.value || state.savedSets.find((p) => p.id === id))?.name || 'Playlist'; break;
    default: html = V.notFound();
  }
  view.innerHTML = html;
  document.title = `${title || 'Not found'} · Musikin`;
  const section = name === 'c' || name === '' || (name === 'a' && id === 'trending') ? ''
    : ['a', 'artist', 'ap'].includes(name) ? 'search'
    : ['p', 'liked', 'imports', 'downloads'].includes(name) ? 'library' : name;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (keepScroll) window.scrollTo(0, scroll);
  if (focusKey) view.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  decorate(view);
  renderRail();
  if (name === 'settings') watchSettings();
}

const motionOk = () => !state.reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Settings: the section list marks where the reader is, so the long page stays easy to scan.
let setSpy;
let spyHold = 0; // after a jump, the chosen section stays marked while the page scrolls there
function markSection(id) {
  view.querySelectorAll('.set-jump').forEach((b) => {
    if (b.dataset.target !== id) return b.removeAttribute('aria-current');
    b.setAttribute('aria-current', 'true');
    const nav = b.parentElement; // phones: keep the active chip visible in the sideways row
    if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: b.offsetLeft - nav.clientWidth / 2 + b.offsetWidth / 2, behavior: motionOk() ? 'smooth' : 'auto' });
  });
}
function watchSettings() {
  setSpy?.disconnect();
  setSpy = new IntersectionObserver((entries) => {
    const hit = entries.find((e) => e.isIntersecting);
    if (!hit || Date.now() < spyHold) return;
    // At the very bottom the last, short section cannot reach the top band: mark it anyway.
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    markSection(atEnd ? [...view.querySelectorAll('.set')].at(-1).id : hit.target.id);
  }, { rootMargin: '-15% 0px -75% 0px' });
  view.querySelectorAll('.set').forEach((sec) => setSpy.observe(sec));
}

// The desktop sidebar's library list (the rail is hidden on phones, where Library is a tab).
const railLib = $('#rail-lib');
function renderRail() {
  if (!matchMedia('(min-width: 900px)').matches) return;
  const keep = document.activeElement?.closest?.('#rail-lib') ? document.activeElement.getAttribute('href') : null;
  railLib.innerHTML = V.railLibrary(location.hash || '#/');
  if (keep) railLib.querySelector(`[href="${CSS.escape(keep)}"]`)?.focus({ preventScroll: true });
  decorate(railLib);
}
matchMedia('(min-width: 900px)').addEventListener('change', () => { if (user) renderRail(); });

// After any render: retry dead artwork hosts, and tint headers from their artwork.
function decorate(root) {
  // Images from pages that are gone stop being watched, so a long session does not pile them up.
  for (const img of watched) if (!img.isConnected) { artWatch.unobserve(img); watched.delete(img); }
  root.querySelectorAll('img[data-mirrors]').forEach((img) => { artWatch.observe(img); watched.add(img); });
  root.querySelectorAll('[data-tint-src]').forEach((el) => applyTint(el)); // forEach would pass index and list as src/tries
}

// Re-render what depends on data, without stealing the search box from the user.
// While a slider is being dragged, re-rendering would replace it under the pointer,
// so the refresh waits until the drag ends.
let dragging = false;
let refreshLater = false;
document.addEventListener('pointerdown', (e) => { if (e.target.matches?.('input[type=range]')) dragging = true; }, true);
document.addEventListener('pointerup', endDrag, true);
document.addEventListener('pointercancel', endDrag, true);
function endDrag() {
  if (!dragging) return;
  dragging = false;
  if (refreshLater) { refreshLater = false; setTimeout(refresh); }
}

function refresh() {
  if (dragging) { refreshLater = true; return; }
  if (route().name === 'search') { renderResults(); renderRail(); } else renderView();
  if (npDialog.open) renderPlayer();
  if (queueDialog.open) renderQueue();
}

function renderResults() {
  const focusKey = document.activeElement?.dataset?.key;
  $('#results').innerHTML = V.searchResults(searchQuery, searchTab);
  if (focusKey && focusKey !== 'search-input') $('#results').querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  decorate($('#results'));
}

// ---------- artwork ----------
// An Audius node that is down usually hangs rather than failing, so a visible image
// that has not loaded in 5 s counts as failed too. Then the next mirror is tried.
function nextArt(img) {
  if (!img.isConnected) return;
  try { markDead(new URL(img.src).origin); } catch { /* not a URL */ }
  const url = artUrl(img.dataset.orig, img.dataset.mirrors.split(' ').filter(Boolean));
  if (url && url !== img.src) { img.src = url; artWatch.observe(img); } else img.remove();
}
const artTimers = new WeakMap();
const watched = new Set();
const artWatch = new IntersectionObserver((entries) => {
  for (const { target: img, isIntersecting } of entries) {
    if (!isIntersecting || artTimers.has(img)) continue;
    artWatch.unobserve(img);
    const src = img.src;
    artTimers.set(img, setTimeout(() => { artTimers.delete(img); if (img.src === src && !(img.complete && img.naturalWidth)) nextArt(img); }, 5000));
  }
});
document.addEventListener('error', (e) => {
  if (e.target instanceof HTMLImageElement && e.target.dataset.mirrors !== undefined) nextArt(e.target);
}, true);

// Header tint: the hue of the artwork's average colour (lightness comes from the theme).
const tints = new Map();
function applyTint(el, src = el.dataset.tintSrc, tries = (el.dataset.tintMirrors || '').split(' ').filter(Boolean)) {
  const key = el.dataset.tintSrc;
  const set = (c) => { if (c) el.style.setProperty('--tint', c); };
  if (tints.has(key)) return set(tints.get(key));
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 8;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 8, 8);
      const d = g.getImageData(0, 0, 8, 8).data;
      let r = 0, gr = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4;
      const color = tintHsl(r / n, gr / n, b / n);
      tints.set(key, color);
      set(color);
    } catch { tints.set(key, ''); }
  };
  // Some nodes send no CORS header, so the pixels cannot be read: try the next mirror.
  img.onerror = () => {
    const next = tries.shift();
    if (next) applyTint(el, next + new URL(src).pathname, tries);
    else tints.set(key, '');
  };
  img.src = src;
}

// Page change: re-run the enter animation on the content column only.
function enterPage() {
  view.classList.remove('page-enter');
  void view.offsetWidth;
  view.classList.add('page-enter');
}

// The cover the user tapped grows into the header of the page it opens (View Transitions),
// so it is clear where they came from. Skipped when motion is reduced or unsupported.
let tapped = null;
document.addEventListener('click', (e) => {
  if (e.target.closest('#results [data-action], #results a') && route().name === 'search') pushSearch(searchQuery);
  const a = e.target.closest('a[data-vt]');
  tapped = a ? a.querySelector('.tile-art, .lib-art') : null;
}, true);

window.addEventListener('hashchange', () => {
  if (!user) return;
  // A link inside the player or a menu leads to a page: show that page, not the sheet over it.
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  reorderId = null;
  const go = () => {
    renderView({ keepScroll: false });
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  };
  const reduce = state.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = tapped?.isConnected ? tapped : null;
  tapped = null;
  if (!document.startViewTransition || reduce || !from) { go(); enterPage(); return; }
  from.style.viewTransitionName = 'cover';
  document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    go();
    const to = view.querySelector('[data-vt-target]');
    if (to) to.style.viewTransitionName = 'cover';
  }).finished.finally(() => view.querySelectorAll('[data-vt-target]').forEach((el) => { el.style.viewTransitionName = ''; }));
});

// Audius search waits for a pause in typing so each keystroke is not a request.
let searchTimer;
function searchRemote() {
  clearTimeout(searchTimer);
  const q = searchQuery.trim().toLowerCase();
  if (q.length < 2) return;
  searchTimer = setTimeout(() => loadRemote(V.searchKey(searchTab, q)), 350);
}

// ---------- player UI ----------
const mini = $('#mini');
function renderMini() {
  const t = P.currentTrack();
  mini.hidden = !t;
  document.body.classList.toggle('has-mini', !!t);
  if (!t) return;
  const playing = P.player.status === 'playing';
  const art = V.trackArt(t, true);
  const sub = V.statusText() || t.artist;
  mini.innerHTML = `
    <button class="mini-open" data-action="open-player" aria-label="Open player, ${esc(t.title)}">
      <span class="mini-art">${art}</span>
      <span class="row-text"><span class="row-title">${esc(t.title)}</span><span class="row-sub${P.player.status === 'error' ? ' is-error' : ''}">${esc(sub)}</span></span>
    </button>
    <button class="icon-btn hide-sm" data-action="prev" aria-label="Previous">${icon('prev')}</button>
    <button class="play-btn play-btn-sm" data-action="toggle" aria-label="${playing ? 'Pause' : 'Play'}"${P.player.status === 'loading' ? ' aria-busy="true"' : ''}>${icon(playing ? 'pause' : 'play')}</button>
    <button class="icon-btn" data-action="next" aria-label="Next">${icon('next')}</button>
    <button class="icon-btn hide-sm" data-action="open-queue" aria-label="Open queue">${icon('queue')}</button>
    <div class="mini-progress" aria-hidden="true"><span data-progress></span></div>`;
  renderTime();
  decorate(mini);
}

let seeking = false;
function renderTime() {
  const { time, duration } = P.player;
  const pct = duration ? Math.min(100, (time / duration) * 100) : 0;
  const bar = mini.querySelector('[data-progress]');
  if (bar) bar.style.width = pct + '%';
  if (npDialog.open && !seeking) {
    const r = npDialog.querySelector('[data-seek]');
    if (r) {
      r.max = Math.round(duration) || 1;
      r.value = Math.round(time);
      r.style.setProperty('--fill', pct + '%');
      r.setAttribute('aria-valuetext', `${clock(time)} of ${clock(duration)}`);
    }
    npDialog.querySelector('[data-time]').textContent = clock(time);
    npDialog.querySelector('[data-dur]').textContent = clock(duration);
  }
}

function renderPlayer() {
  if (dragging) { refreshLater = true; return; } // seek or volume slider in use
  const focusKey = document.activeElement?.dataset?.key;
  $('#np-body').innerHTML = V.nowPlaying();
  // The player takes its tint from the track: sampled artwork, or the generated cover's colour.
  const t = P.currentTrack();
  const art = t?.source === 'audius' && state.artwork ? artUrl(t.art, t.mirrors) : '';
  npDialog.style.setProperty('--tint', hexTint($('#np-body .np-art svg rect')?.getAttribute('fill') || ''));
  if (art) { npDialog.dataset.tintSrc = art; npDialog.dataset.tintMirrors = t.mirrors.join(' '); applyTint(npDialog); } else delete npDialog.dataset.tintSrc;
  decorate($('#np-body'));
  renderTime();
  if (focusKey) npDialog.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus();
}

function renderQueue() {
  if (dragging) { refreshLater = true; return; } // a row is being dragged
  const focusKey = document.activeElement?.dataset?.key;
  $('#queue-body').innerHTML = V.queueView();
  if (focusKey) queueDialog.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus();
}

let lastTrack = null;
P.onPlayer((kind) => {
  if (kind === 'time') return renderTime();
  document.body.classList.toggle('is-playing', P.player.status === 'playing');
  if (kind === 'sleep') {
    const el = view.querySelector('[data-sleep-text]');
    if (el) el.textContent = V.sleepText();
    if (!P.player.sleepAt && !P.player.sleepEnd) { const sel = view.querySelector('[data-setting="sleep"]'); if (sel) sel.value = '0'; }
    if (npDialog.open) renderPlayer(); // the player has its own sleep timer control
    return;
  }
  renderMini();
  if (npDialog.open) renderPlayer();
  if (queueDialog.open) renderQueue();
  const cur = P.currentTrack()?.id || null;
  if (cur !== lastTrack) { lastTrack = cur; refresh(); }
});

subscribe(() => { refresh(); renderMini(); });

// An Audius list that runs out continues with similar tracks, when the setting allows it.
P.setQueueEnd(async (t) => {
  if (!state.autoRadio || t?.source !== 'audius' || !navigator.onLine) return [];
  return (await loadRemote('radio:' + t.id)).ids.slice(0, 15);
});
onRemote(() => refresh());

// ---------- dialogs ----------
function openDialog(d) {
  if (!d.open) d.showModal();
}
document.querySelectorAll('dialog').forEach((d) => {
  // Click on the backdrop closes.
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
});

// Resolves from the form's submit (reliable everywhere); `close` only covers Escape and the backdrop.
// `check(form)` returns the value to resolve with, or undefined to keep the dialog open.
function formDialog(dialog, html, check) {
  return new Promise((resolve) => {
    dialog.innerHTML = html;
    const form = dialog.querySelector('form');
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (e.submitter?.value !== 'ok') { finish(null); dialog.close(); return; }
      const v = check(form);
      if (v === undefined) return;
      finish(v);
      dialog.close();
    });
    dialog.addEventListener('close', () => finish(null), { once: true });
    openDialog(dialog);
  });
}

function ask(title, value = '', submitLabel = 'Save') {
  const p = formDialog(promptDialog, `
    <form class="modal-body" novalidate>
      <h2 class="title" id="prompt-title">${esc(title)}</h2>
      <label class="field"><span>Name</span><input name="name" maxlength="60" value="${esc(value)}" autocomplete="off" aria-describedby="prompt-error"></label>
      <p class="field-error" id="prompt-error" hidden>Give it a name first.</p>
      <div class="actions end"><button class="btn btn-quiet" value="cancel">Cancel</button><button class="btn btn-solid" value="ok">${esc(submitLabel)}</button></div>
    </form>`, (form) => {
    const input = form.querySelector('input');
    if (input.value.trim()) return input.value.trim();
    form.querySelector('.field-error').hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return undefined;
  });
  promptDialog.querySelector('input').select();
  return p;
}

function confirmAsk(title, body, okLabel) {
  return formDialog(confirmDialog, `
    <form class="modal-body">
      <h2 class="title">${esc(title)}</h2>
      <p class="muted">${esc(body)}</p>
      <div class="actions end"><button class="btn btn-quiet" value="cancel" autofocus>Cancel</button><button class="btn btn-danger" value="ok">${esc(okLabel)}</button></div>
    </form>`, () => true).then(Boolean);
}

function openRowMenu(id, listKey, removable) {
  const t = getTrack(id);
  if (!t) return;
  const opt = (action, ic, label) => `<button class="menu-item" data-action="${action}" data-id="${esc(id)}" data-list="${esc(listKey)}">${icon(ic)}${label}</button>`;
  menuDialog.innerHTML = `
    <div class="sheet-body">
      <div class="menu-head"><p class="row-title">${esc(t.title)}</p><p class="row-sub">${esc(t.artist)}</p></div>
      ${opt('menu-play-next', 'next', 'Play next')}
      ${opt('menu-queue', 'queue', 'Add to queue')}
      ${opt('menu-add', 'plus', 'Add to playlist')}
      ${removable ? opt('menu-remove', 'close', 'Remove from this playlist') : ''}
      ${t.collectionId && listKey !== 'c:' + t.collectionId ? `<a class="menu-item" href="#/c/${t.collectionId}" data-action="close-dialog">${icon('library')}Go to collection</a>` : ''}
      ${t.source === 'file' ? opt('menu-delete-file', 'trash', 'Delete from this device') : ''}
      ${t.source === 'audius' ? opt('radio', 'radio', 'Start radio') : ''}
      ${t.artistId && route().name !== 'artist' ? `<a class="menu-item" href="#/artist/${esc(t.artistId)}" data-action="close-dialog">${icon('user')}Go to artist</a>` : ''}
      ${t.source === 'audius' ? offlineOption(t) : ''}
      ${t.source === 'audius' && t.url ? opt('menu-share', 'share', 'Share') : ''}
      ${t.source === 'audius' ? `<a class="menu-item" href="${esc(t.url)}" target="_blank" rel="noopener">${icon('external')}Open on Audius</a>` : ''}
      <button class="menu-item menu-cancel" data-action="close-dialog">Cancel</button>
    </div>`;
  openDialog(menuDialog);
}

function offlineOption(t) {
  if (state.offline[t.id]) return `<button class="menu-item" data-action="menu-unsave" data-id="${esc(t.id)}">${icon('trash')}Remove download</button>`;
  if (downloading.has(t.id)) return `<p class="menu-note" role="status">Saving for offline</p>`;
  if (!t.downloadable) return `<p class="menu-note">The artist has not allowed downloads for this track, so it only streams.</p>`;
  return `<button class="menu-item" data-action="menu-save" data-id="${esc(t.id)}">${icon('download')}Save for offline</button>`;
}

function openPicker(id) {
  const t = getTrack(id);
  pickDialog.innerHTML = `
    <div class="sheet-body">
      <div class="menu-head"><p class="row-title">Add to playlist</p><p class="row-sub">${esc(t.title)}</p></div>
      <button class="menu-item" data-action="pick-new" data-id="${esc(id)}">${icon('plus')}New playlist</button>
      ${state.playlists.map((p) => `<button class="menu-item" data-action="pick" data-id="${esc(id)}" data-pid="${p.id}">${icon('library')}${esc(p.name)}<span class="menu-count">${p.trackIds.length}</span></button>`).join('')}
      ${state.playlists.length ? '' : '<p class="muted pad">No playlists yet. Make the first one above.</p>'}
      <button class="menu-item menu-cancel" data-action="close-dialog">Cancel</button>
    </div>`;
  openDialog(pickDialog);
}

async function removeAccountFiles() {
  for (const f of [...state.imports]) {
    try { await deleteImport(f.id); } catch { /* already gone */ }
  }
  try { await removeAllOffline(); } catch { /* IndexedDB unavailable */ }
}

// Dialog with one or more password fields. `run(values)` may throw an AuthError naming a field.
function passwordDialog(title, fields, okLabel, run, body = '') {
  return new Promise((resolve) => {
    promptDialog.innerHTML = `
      <form class="modal-body" novalidate>
        <h2 class="title" id="prompt-title">${esc(title)}</h2>
        ${body ? `<p class="muted">${esc(body)}</p>` : ''}
        ${fields.map((f) => `
          <label class="field"><span>${esc(f.label)}</span><input type="password" name="${f.name}" autocomplete="${f.auto}" aria-describedby="err-${f.name}"></label>
          ${f.hint ? `<p class="field-hint">${esc(f.hint)}</p>` : ''}
          <p class="field-error" id="err-${f.name}" hidden></p>`).join('')}
        <div class="actions end"><button type="button" class="btn btn-quiet" data-action="close-dialog">Cancel</button><button class="btn ${okLabel.startsWith('Delete') ? 'btn-danger' : 'btn-solid'}" type="submit">${esc(okLabel)}</button></div>
      </form>`;
    const form = promptDialog.querySelector('form');
    let done = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      form.querySelectorAll('.field-error').forEach((p) => { p.hidden = true; });
      form.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
      const values = Object.fromEntries(new FormData(form));
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        await run(values);
        done = true;
        promptDialog.close();
        resolve(true);
      } catch (err) {
        const field = form.querySelector(`[name="${err.field}"]`) ? err.field : fields[0].name;
        const p = form.querySelector(`#err-${field}`);
        p.textContent = err.message;
        p.hidden = false;
        form.querySelector(`[name="${field}"]`).setAttribute('aria-invalid', 'true');
        form.querySelector(`[name="${field}"]`).focus();
      } finally {
        btn.disabled = false;
      }
    });
    promptDialog.addEventListener('close', () => { if (!done) resolve(false); }, { once: true });
    openDialog(promptDialog);
    form.querySelector('input').focus();
  });
}

// ---------- actions ----------
const actions = {
  'play-list': (el) => P.playList(listIds(el.dataset.list), Number(el.dataset.index)),
  'shuffle-list': (el) => {
    const ids = listIds(el.dataset.list);
    P.playList(ids, Math.floor(Math.random() * ids.length), { shuffle: true });
  },
  like: (el) => {
    const key = el.dataset.key;
    const scope = el.closest('dialog') || document;
    toggleLike(el.dataset.id);
    // Confirm the tap with a single pop on the re-rendered heart.
    const fresh = scope.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (fresh?.classList.contains('is-on')) fresh.classList.add('pop');
  },
  toggle: () => P.toggle(),
  next: () => P.next(),
  prev: () => P.prev(),
  shuffle: () => P.toggleShuffle(),
  repeat: () => P.cycleRepeat(),
  'open-player': () => { renderPlayer(); openDialog(npDialog); },
  'open-queue': () => { renderQueue(); openDialog(queueDialog); },
  'close-dialog': (el) => el.closest('dialog')?.close(),
  'queue-jump': (el) => P.jumpTo(Number(el.dataset.index)),
  'queue-remove': (el) => P.removeFromQueue(Number(el.dataset.index)),
  'queue-clear': () => P.clearQueue(),
  'row-menu': (el) => openRowMenu(el.dataset.id, el.dataset.list, el.dataset.removable === 'true'),
  'menu-play-next': (el) => { menuDialog.close(); P.playNext(el.dataset.id); toast('Plays next'); },
  'menu-queue': (el) => { menuDialog.close(); P.addToQueue(el.dataset.id); toast('Added to queue'); },
  'menu-add': (el) => { menuDialog.close(); openPicker(el.dataset.id); },
  'menu-save': async (el) => {
    menuDialog.close();
    const t = getTrack(el.dataset.id);
    toast(`Saving "${t.title}" for offline`);
    try {
      await saveOffline(t);
      toast('Saved. It plays without internet now.');
    } catch (err) {
      console.warn('Musikin: download failed', err);
      toast(err instanceof StorageFullError || err?.name === 'QuotaExceededError'
        ? 'Not enough storage. Remove some downloads or files, then try again.'
        : navigator.onLine ? 'Could not save this track. Try again later.' : 'You are offline. Connect to save tracks.');
    }
    refresh();
  },
  // The share sheet where there is one (phones), otherwise the link goes to the clipboard.
  'menu-share': async (el) => {
    menuDialog.close();
    const t = getTrack(el.dataset.id);
    const data = { title: t.title, text: `${t.title} by ${t.artist}`, url: t.url };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch (err) { if (err?.name === 'AbortError') return; } // closed by the user
    }
    try { await navigator.clipboard.writeText(t.url); toast('Link copied'); }
    catch { toast('Could not share this track on this device.'); }
  },
  'menu-unsave': async (el) => {
    menuDialog.close();
    await removeOffline(el.dataset.id);
    toast('Download removed');
  },
  'clear-downloads': async () => {
    if (!(await confirmAsk('Remove all downloads?', 'Saved Audius tracks will be deleted from this device. You can stream them again when online.', 'Remove downloads'))) return;
    await removeAllOffline();
    toast('Downloads removed');
  },
  'menu-remove': (el) => {
    menuDialog.close();
    const pid = el.dataset.list.slice(2);
    removeFromPlaylist(pid, el.dataset.id);
    toast(`Removed from ${getPlaylist(pid)?.name || 'playlist'}`);
  },
  'menu-delete-file': async (el) => {
    menuDialog.close();
    const t = getTrack(el.dataset.id);
    if (!(await confirmAsk('Delete this file?', `"${t.title}" will be removed from Musikin on this device. The original file on your device is not touched.`, 'Delete'))) return;
    await deleteImport(t.id);
    P.pruneQueue();
    toast('File deleted');
  },
  pick: (el) => {
    pickDialog.close();
    const p = getPlaylist(el.dataset.pid);
    toast(addToPlaylist(p.id, el.dataset.id) ? `Added to ${p.name}` : `Already in ${p.name}`);
  },
  'pick-new': async (el) => {
    pickDialog.close();
    const name = await ask('New playlist', '', 'Create');
    if (!name) return;
    const p = createPlaylist(name, [el.dataset.id]);
    toast(`Added to ${p.name}`);
  },
  'new-playlist': async () => {
    const name = await ask('New playlist', '', 'Create');
    if (!name) return;
    const p = createPlaylist(name);
    location.hash = `#/p/${p.id}`;
  },
  'rename-playlist': async (el) => {
    const p = getPlaylist(el.dataset.id);
    const name = await ask('Rename playlist', p.name);
    if (name) renamePlaylist(p.id, name);
  },
  reorder: (el) => {
    reorderId = reorderId === el.dataset.id ? null : el.dataset.id;
    renderView();
    view.querySelector('[data-key="pl-order"]')?.focus();
  },
  'delete-playlist': async (el) => {
    const p = getPlaylist(el.dataset.id);
    if (!(await confirmAsk('Delete this playlist?', `"${p.name}" will be removed. The tracks stay in Musikin.`, 'Delete playlist'))) return;
    deletePlaylist(p.id);
    location.hash = '#/library';
    toast('Playlist deleted');
  },
  import: () => fileInput.click(),
  'backup-export': async () => {
    const json = JSON.stringify(exportLibrary(), null, 1);
    const name = `musikin-backup-${new Date().toLocaleDateString('sv')}.json`; // local YYYY-MM-DD
    // The Android WebView cannot download blob links, so the app writes the file itself.
    if (Capacitor.isNativePlatform()) {
      try {
        const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
        await Filesystem.writeFile({ path: `Musikin/${name}`, data: json, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
        toast(`Backup saved to Documents/Musikin/${name}`);
      } catch (err) {
        console.warn('Musikin: backup file failed', err);
        try { await navigator.clipboard.writeText(json); toast('Could not save a file, so the backup was copied. Paste it into a note to keep it.'); }
        catch { toast('Could not save the backup on this device.'); }
      }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup saved to your downloads');
  },
  'backup-import': () => backupInput.click(),
  radio: async (el) => {
    if (el.closest('#menu')) menuDialog.close();
    const id = el.dataset.id;
    toast('Starting radio');
    const l = await loadRemote('radio:' + id);
    if (!l.ids.length) { toast('No similar tracks found right now'); return; }
    P.startRadio(id, l.ids);
    toast(`Radio based on "${getTrack(id).title}"`);
  },
  save: (el) => {
    const { kind, id } = el.dataset;
    const obj = kind === 'artist'
      ? peekRemote('user:' + id)?.value || state.savedArtists.find((a) => a.id === id)
      : peekRemote('set:' + id)?.value || state.savedSets.find((p) => p.id === id);
    if (!obj) return;
    toast(toggleSaved(kind, obj) ? 'Saved to your library' : 'Removed from your library');
  },
  'search-tab': (el) => {
    searchTab = el.dataset.tab;
    renderResults();
    const q = searchQuery.trim().toLowerCase();
    if (q.length >= 2) loadRemote(V.searchKey(searchTab, q));
    $('#results').querySelector(`[data-tab="${searchTab}"]`)?.focus();
  },
  shelf: (el) => {
    const s = document.getElementById(el.dataset.target);
    s?.scrollBy({ left: Number(el.dataset.dir) * s.clientWidth * 0.8, behavior: state.reduceMotion ? 'auto' : 'smooth' });
  },
  retry: (el) => loadRemote(el.dataset.list),
  'search-again': (el) => {
    searchQuery = el.dataset.q;
    $('#q').value = searchQuery;
    renderResults();
    searchRemote();
  },
  'clear-searches': () => { update((s) => { s.recentSearches = []; }, { quiet: true }); renderResults(); $('#q').focus(); },
  mood: (el) => {
    searchQuery = el.dataset.mood;
    $('#q').value = searchQuery;
    renderResults();
    searchRemote();
    $('#q').focus();
  },
  'clear-data': async () => {
    if (!(await confirmAsk('Clear your library?', 'Likes, playlists, history and imported files of this account will be deleted. Your account stays. This cannot be undone.', 'Clear library'))) return;
    await removeAccountFiles();
    clearAccountData();
    location.hash = '#/';
    location.reload();
  },
  'set-jump': (el) => {
    const h = document.getElementById(el.dataset.target)?.querySelector('.set-h');
    if (!h) return;
    h.tabIndex = -1;
    h.focus({ preventScroll: true }); // keyboard and screen reader users land on the section
    h.closest('.set').scrollIntoView({ behavior: motionOk() ? 'smooth' : 'auto', block: 'start' });
    spyHold = Date.now() + 1000;
    markSection(el.dataset.target);
  },
  'clear-history': () => { update((s) => { s.recent = []; }); toast('Listening history cleared'); },
  'sign-out': async () => {
    if (!(await confirmAsk('Sign out?', 'Playback stops. Your library stays on this device for the next time you sign in.', 'Sign out'))) return;
    A.signOut();
    location.hash = '#/';
    location.reload();
  },
  'change-password': async () => {
    const ok = await passwordDialog('Change password', [
      { name: 'current', label: 'Current password', auto: 'current-password' },
      { name: 'next', label: 'New password', auto: 'new-password', hint: `At least ${A.MIN_PASSWORD} characters.` },
    ], 'Save password', (v) => A.changePassword(user, v.current, v.next));
    if (ok) toast('Password changed');
  },
  'delete-account': async () => {
    const ok = await passwordDialog('Delete account?', [
      { name: 'current', label: 'Type your password to confirm', auto: 'current-password' },
    ], 'Delete account', async (v) => {
      await A.deleteAccount(user, v.current);
      await removeAccountFiles();
      clearAccountData();
    }, 'This removes the account, its library and its imported files from this device. It cannot be undone.');
    if (ok) { location.hash = '#/'; location.reload(); }
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.type === 'radio') return;
  const fn = actions[el.dataset.action];
  if (!fn) return;
  if (el.tagName !== 'A') e.preventDefault();
  fn(el);
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'theme') {
    update((s) => { s.theme = t.value; });
    applyTheme();
  } else if (t.dataset.pref) {
    update((s) => { s[t.dataset.pref] = t.checked; });
    applyTheme();
  } else if (t.dataset.setting === 'speed') {
    P.setSpeed(Number(t.value));
    toast(`Playback speed ${t.value}x`);
  } else if (t.dataset.setting === 'librarySort') {
    update((s) => { s.librarySort = t.value; });
  } else if (t.dataset.setting === 'sleep') {
    P.setSleep(t.value === 'end' ? 'end' : Number(t.value));
    toast(V.sleepText() === 'Off' ? 'Sleep timer off' : `Sleep timer set. ${V.sleepText()}`);
  }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') {
    searchQuery = t.value;
    renderResults();
    searchRemote();
  } else if (t.matches('[data-seek]')) {
    seeking = true;
    npDialog.querySelector('[data-time]').textContent = clock(Number(t.value));
    t.style.setProperty('--fill', (Number(t.value) / Number(t.max)) * 100 + '%');
  } else if (t.matches('[data-volume]')) {
    P.setVolume(Number(t.value), false);
  }
});

document.addEventListener('change', (e) => {
  if (e.target.matches('[data-seek]')) {
    P.seek(Number(e.target.value));
    seeking = false;
  } else if (e.target.matches('[data-volume]')) {
    P.setVolume(Number(e.target.value), true);
  }
});

document.addEventListener('submit', (e) => {
  if (e.target.dataset.form === 'search') {
    e.preventDefault();
    pushSearch(searchQuery);
    $('#q').blur();
  }
});

const backupInput = $('#backup-file');
backupInput.addEventListener('change', async () => {
  const file = backupInput.files[0];
  backupInput.value = '';
  if (!file) return;
  try {
    if (file.size > 20 * 1048576) throw new BackupError('too large'); // a library is a few hundred KB
    const n = mergeLibrary(JSON.parse(await file.text()));
    const parts = [[n.liked, 'liked song'], [n.playlists, 'playlist'], [n.artists, 'artist'], [n.sets, 'saved playlist']]
      .filter(([c]) => c).map(([c, w]) => `${c} ${w}${c === 1 ? '' : 's'}`);
    toast(parts.length ? `Restored ${parts.join(', ')}` : 'Everything in this backup is already in your library');
  } catch (err) {
    console.warn('Musikin: restore failed', err);
    toast(err?.message === 'storage full' ? 'Not enough storage to restore this backup.'
      : 'This file is not a Musikin backup.');
  }
});

fileInput.addEventListener('change', async () => {
  const files = [...fileInput.files];
  fileInput.value = '';
  if (!files.length) return;
  toast('Importing');
  try {
    const { added, skipped } = await importFiles(files);
    const parts = [];
    if (added) parts.push(`Added ${added} file${added === 1 ? '' : 's'}`);
    if (skipped) parts.push(`skipped ${skipped} this browser cannot play`);
    toast(parts.join(', ') || 'Nothing imported');
    if (added && route().name !== 'imports') location.hash = '#/imports';
  } catch (err) {
    console.warn('Musikin: import failed', err);
    toast(err instanceof StorageFullError || err?.name === 'QuotaExceededError'
      ? 'Not enough storage. Files imported before this one were kept.'
      : 'Import failed. Try again, or try a different file.');
  }
});

// Arrow keys move between the Audius result tabs (ARIA tabs pattern).
document.addEventListener('keydown', (e) => {
  const tab = e.target.closest?.('[role=tab]');
  if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const tabs = [...tab.parentElement.querySelectorAll('[role=tab]')];
  const i = tabs.indexOf(tab);
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  e.preventDefault();
  tabs[j].click();
});

// Space toggles playback when focus is not on something that uses Space itself.
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat) return;
  const tag = document.activeElement?.tagName;
  if (['INPUT', 'TEXTAREA', 'BUTTON', 'A', 'SELECT'].includes(tag)) return;
  if (!P.currentTrack()) return;
  e.preventDefault();
  P.toggle();
});

// Shift+Left/Right: previous/next track. Left/Right: back or forward 10 seconds.
// Skipped where arrows already mean something: text fields, sliders, selects, tabs, shelves, handles.
document.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  const el = document.activeElement;
  if (el?.matches?.('input, textarea, select, [role=tab], [data-reorder]') || el?.closest?.('.shelf-x, #auth')) return;
  if (!P.currentTrack()) return;
  e.preventDefault();
  const fwd = e.key === 'ArrowRight';
  if (e.shiftKey) { if (fwd) P.next(); else P.prev(); return; }
  P.seek(Math.max(0, Math.min(P.player.duration || 0, P.player.time + (fwd ? 10 : -10))));
});

// ---------- reordering (queue and playlists) ----------
// `list` is 'queue' or a playlist key ('p:<id>'); indexes are positions in what the view shows.
function moveRow(list, from, to) {
  if (list === 'queue') return P.moveInQueue(from, to);
  const ids = listIds(list);
  if (ids[from] && ids[to]) movePlaylistTrack(list.slice(2), ids[from], ids[to]);
}

// Drag by the handle. Pointer events cover mouse, pen and touch alike.
// shortcut: no auto-scroll while dragging, so very long lists need two drags; add it if playlists grow long.
let rowDrag = null;
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest?.('[data-reorder]');
  if (!g || e.button > 0) return;
  e.preventDefault();
  g.setPointerCapture(e.pointerId);
  rowDrag = { g, list: g.dataset.reorder, from: Number(g.dataset.index), to: Number(g.dataset.index), ol: g.closest('ol'), mark: null };
  dragging = true; // hold re-renders until the drop
  g.closest('li').classList.add('is-dragging');
});
document.addEventListener('pointermove', (e) => {
  if (!rowDrag) return;
  const li = document.elementFromPoint(e.clientX, e.clientY)?.closest('li');
  const target = li?.parentElement === rowDrag.ol && li.querySelector('[data-reorder]');
  if (!target) return;
  rowDrag.mark?.classList.remove('drop-before', 'drop-after');
  rowDrag.to = Number(target.dataset.index);
  rowDrag.mark = li;
  if (rowDrag.to !== rowDrag.from) li.classList.add(rowDrag.to < rowDrag.from ? 'drop-before' : 'drop-after');
});
function endRowDrag() {
  if (!rowDrag) return;
  const { g, list, from, to, mark } = rowDrag;
  rowDrag = null;
  mark?.classList.remove('drop-before', 'drop-after');
  g.closest('li')?.classList.remove('is-dragging');
  if (to !== from) moveRow(list, from, to);
}
document.addEventListener('pointerup', endRowDrag);
document.addEventListener('pointercancel', () => { if (rowDrag) rowDrag.to = rowDrag.from; endRowDrag(); });

// Keyboard: arrow keys on a handle move its row one place, and focus follows the row.
document.addEventListener('keydown', (e) => {
  const g = e.target.closest?.('[data-reorder]');
  if (!g || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const list = g.dataset.reorder;
  const from = Number(g.dataset.index);
  const to = from + (e.key === 'ArrowUp' ? -1 : 1);
  const scope = g.closest('dialog') || view;
  if (!scope.querySelector(`[data-reorder="${CSS.escape(list)}"][data-index="${to}"]`)) return;
  moveRow(list, from, to);
  setTimeout(() => scope.querySelector(`[data-key="grip-${CSS.escape(list)}-${to}"]`)?.focus());
  toast(`Moved to position ${list === 'queue' ? to - P.player.queue.pos : to + 1}`);
});

// ---------- sign in ----------
const authRoot = $('#auth');
const appRoot = $('.app');

function showAuth(mode = A.isFirstAccount() ? 'up' : 'in', email = '') {
  appRoot.hidden = true;
  authRoot.hidden = false;
  authRoot.innerHTML = authScreen(mode, email);
  document.title = `${mode === 'up' ? 'Create account' : 'Sign in'} · Musikin`;
  authRoot.querySelector(email ? '[name=password]' : '[name=email]').focus();
}

authRoot.addEventListener('click', (e) => {
  const modeBtn = e.target.closest('[data-auth-mode]');
  if (modeBtn) {
    showAuth(modeBtn.dataset.authMode, authRoot.querySelector('[name=email]').value);
    authRoot.querySelector(`[data-auth-mode="${modeBtn.dataset.authMode}"]`).focus();
    return;
  }
  const eye = e.target.closest('[data-pw-toggle]');
  if (eye) {
    const input = eye.parentElement.querySelector('input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(show));
    eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  }
});

authRoot.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const up = form.dataset.mode === 'up';
  const { email, password } = Object.fromEntries(new FormData(form));
  form.querySelectorAll('.field-error').forEach((p) => { p.hidden = true; });
  form.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
  const btn = form.querySelector('[type=submit]');
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = up ? 'Creating account' : 'Signing in';
  try {
    const first = A.isFirstAccount();
    const e2 = up ? await A.signUp(email, password) : await A.signIn(email, password);
    startApp(e2, { adoptLegacy: up && first });
  } catch (err) {
    if (!(err instanceof A.AuthError)) { console.error(err); err = new A.AuthError('password', 'Something went wrong. Try again.'); }
    const p = form.querySelector(`#err-${err.field}`);
    p.textContent = err.message;
    p.hidden = false;
    const input = form.querySelector(`[name="${err.field}"]`);
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    btn.disabled = false;
    btn.textContent = label;
  }
});

function startApp(email, opts = {}) {
  user = email;
  useAccount(email, opts);
  authRoot.hidden = true;
  authRoot.innerHTML = '';
  appRoot.hidden = false;
  $('.brand').innerHTML = `${logoSvg({ size: 30 })}<span>Musikin</span>`;
  applyTheme();
  P.applyPrefs();
  renderView({ keepScroll: false });
  enterPage();
  renderMini();
  view.focus({ preventScroll: true });
  loadOfflineArt().then(refresh, () => {});
  (window.requestIdleCallback || setTimeout)(() => P.warm(featuredCollection().trackIds[0]));
}

// ---------- offline ----------
// The banner says what still works, so a failed Audius list is not a surprise.
const offlineBar = $('#offline');
function onNetwork() {
  offlineBar.hidden = navigator.onLine;
  document.body.classList.toggle('is-offline', !navigator.onLine);
  if (user) refresh(); // the Home hero and Audius blocks depend on being online
}
addEventListener('online', onNetwork);
addEventListener('offline', onNetwork);
onNetwork();

// Installable web app: the service worker caches the app shell. Not needed inside the native app.
// A new version waits until Musikin is next opened, so an update never cuts off a song.
if (!Capacitor.isNativePlatform() && import.meta.env.PROD && 'serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({
    immediate: true,
    onNeedRefresh: () => toast('An update is ready. It applies the next time you open Musikin.'),
  })).catch(() => {});
}

// Saving the library failed (storage full or blocked): say so once per visit, not on every change.
let warnedSave = false;
onSaveError((err) => {
  console.warn('Musikin: could not save library', err);
  if (warnedSave) return;
  warnedSave = true;
  toast('Storage is full, so recent changes may be lost on reload. Remove downloads or files to free space.');
});

const signedIn = A.currentUser();
if (signedIn) startApp(signedIn);
else showAuth();
