import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './styles.css';
import * as V from './views.js';
import { icon } from './icons.js';
import { esc, clock } from './format.js';
import {
  state, subscribe, update, getTrack, toggleLike, listIds, getPlaylist, toggleSaved,
  createPlaylist, renamePlaylist, deletePlaylist, addToPlaylist, removeFromPlaylist,
  exportLibrary, mergeLibrary, BackupError, movePlaylistTrack, pushSearch,
} from './store.js';
import { importFiles, deleteImport, saveOffline, removeOffline, removeAllOffline, downloading, StorageFullError, loadOfflineArt } from './files.js';
import { setBars, tick, onBack, share, openUrl, saveTextFile } from './native.js';
import * as P from './player.js';
import { iaItems } from './freemusic.js';
import { noteCover } from './covers.js';
import { onRemote, load as loadRemote, peek as peekRemote, markDead, artUrl } from './audius.js';
import * as A from './auth.js';
import { authScreen } from './authview.js';
import { useAccount, clearAccountData, clearLibrary, onSaveError } from './store.js';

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
  setBars(t);
}
media.addEventListener('change', applyTheme);
applyTheme();

// ---------- toast and announcements ----------
// A modal dialog makes everything outside it inert, so messages move into the top open dialog
// to stay visible and be read out. The text is set a frame later so the moved region announces it.
const topLayer = () => [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
function speak(el, text) {
  const host = topLayer();
  if (el.parentElement !== host) host.append(el);
  el.classList.toggle('in-dialog', host !== document.body);
  requestAnimationFrame(() => { el.firstElementChild.textContent = text; });
}

let toastTimer;
let toastUndo = null;
// `undo`, when given, adds an Undo button and keeps the message up longer.
function toast(msg, undo = null) {
  const el = $('#toast');
  toastUndo = undo;
  el.innerHTML = `<span></span>${undo ? '<button type="button" class="toast-btn" data-action="toast-undo">Undo</button>' : ''}`;
  speak(el, msg);
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  // Long enough to read: at least 4 s, more for long messages and for an Undo.
  toastTimer = setTimeout(hideToast, Math.max(4000, msg.length * 70) + (undo ? 4000 : 0));
}
function hideToast() {
  const el = $('#toast');
  el.classList.remove('is-on');
  toastUndo = null;
  el.querySelector('.toast-btn')?.remove();
}

// Read out without showing anything: track changes, search results.
let lastSaid = '';
function announce(msg) {
  if (!msg || msg === lastSaid) return;
  lastSaid = msg;
  speak($('#announcer'), msg);
}

// Haptics follow the Vibrate setting.
const buzz = (strong) => { if (state.haptics) tick(strong); };

// ---------- router ----------
let searchQuery = '';
let searchTab = 'tracks';
let reorderId = null; // playlist shown in Edit order mode
function route() {
  const [, name = '', id = ''] = (location.hash || '#/').split('/');
  try { return { name, id: decodeURIComponent(id) }; } catch { return { name: '404', id: '' }; } // malformed %-escape
}

const TITLES = { '': 'Home', search: 'Search', library: 'Library', settings: 'Settings', liked: 'Liked songs', imports: 'On this device', downloads: 'Downloads', recent: 'Recently played' };

// Focus survives a re-render: the same control by its key or, when that row is gone,
// the row now in its place (its play button, so a second tap never hits a neighbour's heart).
function keepFocus(root, render) {
  const el = document.activeElement;
  const key = root.contains(el) ? el.dataset?.key : null;
  const li = key ? el.closest('li') : null;
  const lists = () => [...root.querySelectorAll('ol')];
  const at = li ? [lists().indexOf(li.parentElement), [...li.parentElement.children].indexOf(li)] : null;
  render();
  if (!key) return;
  let next = root.querySelector(`[data-key="${CSS.escape(key)}"]`);
  if (!next && at) {
    const rows = lists()[at[0]]?.children;
    next = rows?.length ? rows[Math.min(at[1], rows.length - 1)].querySelector('.row-main, [data-key]') : null;
  }
  next?.focus({ preventScroll: true });
}

function renderView({ keepScroll = true } = {}) {
  keepFocus(view, () => drawView(keepScroll));
  decorate(view);
}

const MAIN_TABS = ['', 'search', 'library', 'settings'];
const fromTab = new Map(); // page address -> the tab it was opened from
let curTab = '';

function drawView(keepScroll) {
  const { name, id } = route();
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
    case 'recent': html = V.recent(); break;
    case 'p': html = V.playlist(id, reorderId === id); title = getPlaylist(id)?.name; break;
    case 'a': html = V.remoteList(id); title = V.remoteTitle(id); break;
    case 'artist': html = V.artist(id); title = (peekRemote('user:' + id)?.value || state.savedArtists.find((a) => a.id === id))?.name || 'Artist'; break;
    case 'ia': html = V.archiveItem(id); title = iaItems.get(id)?.title || 'Internet Archive'; break;
    case 'ap': html = V.audiusSet(id); title = (peekRemote('set:' + id)?.value || state.savedSets.find((p) => p.id === id))?.name || 'Playlist'; break;
    default: html = V.notFound();
  }
  view.innerHTML = html;
  document.title = `${title || 'Not found'} · Musikin`;
  // The tab a page was opened from stays lit (an artist opened from Home is still Home).
  // A page opened from outside the app falls back to the tab its kind belongs to.
  const section = MAIN_TABS.includes(name) ? name : fromTab.get(location.hash) ?? (fromTab.size ? curTab
    : name === 'a' && id === 'trending' ? ''
    : ['a', 'artist', 'ap', 'ia'].includes(name) ? 'search' : 'library');
  fromTab.set(location.hash, section);
  curTab = section;
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === section) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (keepScroll) window.scrollTo(0, scroll);
}

const motionOk = () => !state.reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;

// After any render: retry dead artwork hosts and fade artwork in once it loads.
function decorate(root) {
  // Images from pages that are gone stop being watched, so a long session does not pile them up.
  for (const img of watched) if (!img.isConnected) { artWatch.unobserve(img); watched.delete(img); }
  root.querySelectorAll('img[data-mirrors]').forEach((img) => {
    artWatch.observe(img);
    watched.add(img);
    const shown = () => img.classList.add('is-loaded');
    img.addEventListener('load', shown, { once: true });
    if (img.complete && img.naturalWidth) shown();
    // Failed before it was on the page, where the error listener below could not act on it.
    else if (img.complete && img.getAttribute('src')) nextArt(img, true);
  });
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
  if (route().name === 'search') renderResults(); else renderView();
  if (npDialog.open) renderPlayer();
  if (queueDialog.open) renderQueue();
}

function renderResults() {
  const results = $('#results');
  keepFocus(results, () => { results.innerHTML = V.searchResults(searchQuery, searchTab); });
  decorate(results);
  // The results list is rebuilt on every key, so its own live region cannot announce: say the outcome here.
  const q = searchQuery.trim().toLowerCase();
  const l = q.length >= 2 ? peekRemote(V.searchKey(searchTab, q)) : null;
  if (l?.status === 'ready') {
    const n = (l.ids.length ? l.ids : l.value || []).length;
    announce(n ? `${n} results from Audius for ${searchQuery.trim()}` : `No results from Audius for ${searchQuery.trim()}`);
  } else if (l?.status === 'error') announce('Could not reach Audius');
}

// ---------- artwork ----------
// An Audius node that is down usually hangs rather than failing, so a visible image that has not
// loaded in 8 s moves on to the next mirror. Only a real error marks the host as down (for a minute,
// see audius.js): a slow image says little about the host. When every host has been tried, a note
// cover takes the image's place, so no row is left with an empty box.
function nextArt(img, failed) {
  if (!img.isConnected) return;
  let from = '';
  try { from = new URL(img.src).origin; } catch { /* not a URL */ }
  if (failed && from) markDead(from);
  const tried = new Set((img.dataset.tried || '').split(' ').filter(Boolean));
  if (from) tried.add(from);
  img.dataset.tried = [...tried].join(' ');
  let orig = null;
  try { orig = new URL(img.dataset.orig); } catch { /* no source */ }
  const hosts = orig ? [orig.origin, ...img.dataset.mirrors.split(' ').filter(Boolean)] : [];
  const left = hosts.filter((h) => !tried.has(h));
  // Hosts not known to be down go first.
  const next = left.find((h) => artUrl(h + orig.pathname) !== '') || left[0];
  if (next) { img.src = next + orig.pathname + orig.search; artWatch.observe(img); return; }
  img.insertAdjacentHTML('beforebegin', noteCover(img.dataset.seed || img.dataset.orig || ''));
  img.remove();
}
const artTimers = new WeakMap();
const watched = new Set();
const artWatch = new IntersectionObserver((entries) => {
  for (const { target: img, isIntersecting } of entries) {
    if (!isIntersecting || artTimers.has(img)) continue;
    artWatch.unobserve(img);
    if (img.complete && !img.naturalWidth) { nextArt(img, true); continue; }
    const src = img.src;
    artTimers.set(img, setTimeout(() => { artTimers.delete(img); if (img.src === src && !(img.complete && img.naturalWidth)) nextArt(img, false); }, 8000));
  }
});
document.addEventListener('error', (e) => {
  if (e.target instanceof HTMLImageElement && e.target.dataset.mirrors !== undefined) nextArt(e.target, true);
}, true);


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

// Back stack. The system Back is the only way back, so the app knows how each page change came about.
let nav = 'push'; // push, back or replace
let depth = 0; // pages Back can return to inside the app
let lastHash = location.hash || '#/';
const scrolls = new Map();
const goBack = () => { nav = 'back'; history.back(); };
// The bar's Back arrow: back a page, or to the tab when the page was opened from outside the app.
const upBack = () => (depth ? goBack() : replaceRoute('#/' + curTab));
// The bar shows the page title once the big heading has scrolled under it.
addEventListener('scroll', () => {
  const bar = view.querySelector('.topbar');
  const h = view.querySelector('h1');
  if (bar && h) bar.classList.toggle('is-titled', h.getBoundingClientRect().bottom < bar.getBoundingClientRect().bottom);
}, { passive: true });
const replaceRoute = (hash) => { nav = 'replace'; location.replace(hash); };

window.addEventListener('hashchange', () => {
  const how = nav;
  nav = 'push';
  scrolls.set(lastHash, window.scrollY);
  lastHash = location.hash || '#/';
  if (how === 'back') depth = Math.max(0, depth - 1);
  else if (how === 'push') depth++;
  if (!user) return;
  // A link inside the player or a menu leads to a page: show that page, not the sheet over it.
  document.querySelectorAll('dialog[open]').forEach((d) => { d.opener = null; d.close(); });
  reorderId = null;
  const y = how === 'back' ? scrolls.get(lastHash) || 0 : 0;
  const go = () => {
    renderView({ keepScroll: false });
    window.scrollTo(0, y);
    // Land on the page title, so a screen reader says where the user is.
    const h = view.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } else view.focus({ preventScroll: true });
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
  searchTimer = setTimeout(() => {
    loadRemote(V.searchKey(searchTab, q));
    V.moreSearchKeys(q).forEach((key) => loadRemote(key));
  }, 350);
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
  keepFocus(mini, () => {
    mini.innerHTML = `
    <button class="mini-open" data-action="open-player" data-key="mini-open">
      <span class="mini-art" aria-hidden="true">${art}</span>
      <span class="row-text"><span class="sr-only">Open player. </span><span class="row-title">${esc(t.title)}</span><span class="row-sub${P.player.status === 'error' ? ' is-error' : ''}">${esc(sub)}</span></span>
    </button>
    <button class="icon-btn hide-sm" data-action="prev" data-key="mini-prev" aria-label="Previous">${icon('prev')}</button>
    <button class="play-btn play-btn-sm" data-action="toggle" data-key="mini-toggle" aria-label="${playing ? 'Pause' : 'Play'}"${P.player.status === 'loading' ? ' aria-busy="true"' : ''}>${icon(playing ? 'pause' : 'play')}</button>
    <button class="icon-btn" data-action="next" data-key="mini-next" aria-label="Next">${icon('next')}</button>
    <button class="icon-btn hide-sm" data-action="open-queue" data-key="mini-queue" aria-label="Open queue">${icon('queue')}</button>
    <div class="mini-progress" aria-hidden="true"><span data-progress></span></div>`;
  });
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
    npDialog.querySelector('[data-dur]').textContent = P.currentTrack()?.live ? 'Live' : clock(duration);
  }
}

function renderPlayer() {
  if (dragging) { refreshLater = true; return; } // seek or volume slider in use
  // The status line is a live region: keep the same element across renders so changes are read out.
  const status = $('#np-body .np-status');
  keepFocus(npDialog, () => { $('#np-body').innerHTML = V.nowPlaying(); });
  const fresh = $('#np-body .np-status');
  if (status && fresh) { fresh.replaceWith(status); if (status.textContent !== fresh.textContent) status.textContent = fresh.textContent; }
  decorate($('#np-body'));
  renderTime();
}

function renderQueue() {
  if (dragging) { refreshLater = true; return; } // a row is being dragged
  keepFocus(queueDialog, () => { $('#queue-body').innerHTML = V.queueView(); });
}

let lastTrack = null;
P.onPlayer((kind) => {
  if (kind === 'time') return renderTime();
  if (kind === 'skip') { const t = P.currentTrack(); if (t) toast(`Skipped ${t.title}. It would not play.`); return; }
  document.body.classList.toggle('is-playing', P.player.status === 'playing');
  if (kind === 'sleep') {
    const el = view.querySelector('[data-sleep-text]');
    if (el) el.textContent = V.sleepText();
    if (npDialog.open) renderPlayer(); // the player has its own sleep timer control
    return;
  }
  renderMini();
  if (npDialog.open) renderPlayer();
  if (queueDialog.open) renderQueue();
  const cur = P.currentTrack()?.id || null;
  if (cur !== lastTrack) {
    if (lastTrack && cur) { const t = P.currentTrack(); announce(`Playing ${t.title}, ${t.artist}`); }
    lastTrack = cur;
    refresh();
  }
});

subscribe(() => { refresh(); renderMini(); });

// An Audius list that runs out continues with similar tracks, when the setting allows it.
P.setQueueEnd(async (t) => {
  if (!state.autoRadio || !V.hasRadio(t) || !navigator.onLine) return [];
  return (await loadRemote('radio:' + t.id)).ids.slice(0, 15);
});
onRemote(() => refresh());

// ---------- dialogs ----------
function openDialog(d) {
  // Bottom sheets get a grab handle (swipe down to close); menus refill their content, so check each time.
  if (d.classList.contains('sheet') && !d.querySelector(':scope > .sheet-grab')) d.insertAdjacentHTML('afterbegin', '<div class="sheet-grab" aria-hidden="true"></div>');
  if (d.open) return;
  const el = document.activeElement;
  d.opener = el && el !== document.body ? { el, key: el.dataset?.key } : null;
  d.showModal();
}
document.querySelectorAll('dialog').forEach((d) => {
  // A tap on the backdrop closes a sheet. Not a form (it would lose what was typed) or the full-screen player.
  d.addEventListener('click', (e) => { if (e.target === d && d.classList.contains('sheet')) d.close(); });
  d.addEventListener('close', () => {
    // Messages shown inside this dialog go back to the page.
    for (const el of d.querySelectorAll('#toast, #announcer')) { el.classList.remove('in-dialog'); topLayer().append(el); }
    // Focus returns to what opened the dialog, or to its replacement if that was re-rendered meanwhile.
    const o = d.opener;
    d.opener = null;
    if (!o) return;
    requestAnimationFrame(() => {
      const el = o.el?.isConnected ? o.el : o.key && document.querySelector(`[data-key="${CSS.escape(o.key)}"]`);
      el?.focus({ preventScroll: true });
    });
  });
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
      e.preventDefault(); // Cancel is a plain button, so every submit (Save, or Enter in the field) means OK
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
      <label class="field"><span>Name</span><input name="name" maxlength="60" value="${esc(value)}" autocomplete="off" enterkeyhint="done"></label>
      <p class="field-error" id="prompt-error" hidden>Give it a name first.</p>
      <div class="actions end"><button type="button" class="btn btn-quiet" data-action="close-dialog">Cancel</button><button class="btn btn-solid" value="ok">${esc(submitLabel)}</button></div>
    </form>`, (form) => {
    const input = form.querySelector('input');
    if (input.value.trim()) return input.value.trim();
    form.querySelector('.field-error').hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'prompt-error'); // only while the error shows
    input.focus();
    return undefined;
  });
  promptDialog.querySelector('input').select();
  return p;
}

function confirmAsk(title, body, okLabel) {
  return formDialog(confirmDialog, `
    <form class="modal-body">
      <h2 class="title" id="confirm-title">${esc(title)}</h2>
      <p class="muted" id="confirm-body">${esc(body)}</p>
      <div class="actions end"><button type="button" class="btn btn-quiet" data-action="close-dialog" autofocus>Cancel</button><button class="btn btn-danger" value="ok">${esc(okLabel)}</button></div>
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
      ${t.source === 'file' ? opt('menu-delete-file', 'trash', 'Delete from this device') : ''}
      ${V.hasRadio(t) ? opt('radio', 'radio', 'Start radio') : ''}
      ${t.artistId && route().name !== 'artist' ? `<a class="menu-item" href="#/artist/${esc(t.artistId)}" data-action="close-dialog">${icon('user')}Go to artist</a>` : ''}
      ${V.isRemote(t) ? offlineOption(t) : ''}
      ${V.isRemote(t) && t.url ? opt('menu-share', 'share', 'Share') : ''}
      ${V.isRemote(t) ? `<a class="menu-item" href="${esc(t.url)}" target="_blank" rel="noopener">${icon('external')}Open on ${V.sourceName(t)}</a>` : ''}
    </div>`;
  menuDialog.setAttribute('aria-label', 'Track options'); // the move menu renames it
  openDialog(menuDialog);
}

// A sheet of choices, the current one checked: Android's way to pick one value.
let choicePick = null;
function openChoice(title, opts, cur, pick) {
  choicePick = pick;
  menuDialog.innerHTML = `
    <div class="sheet-body">
      <div class="menu-head"><p class="row-title" id="choice-title">${esc(title)}</p></div>
      <div role="radiogroup" aria-labelledby="choice-title">${opts.map(([v, label]) => {
        const on = String(v) === String(cur);
        return `<button class="menu-item" role="radio" aria-checked="${on}" data-action="choice" data-value="${esc(String(v))}"${on ? ' autofocus' : ''}>${on ? icon('check') : '<span class="icon"></span>'}${esc(label)}</button>`;
      }).join('')}</div>
    </div>`;
  menuDialog.setAttribute('aria-label', title);
  openDialog(menuDialog);
}

function offlineOption(t) {
  if (state.offline[t.id]) return `<button class="menu-item" data-action="menu-unsave" data-id="${esc(t.id)}">${icon('trash')}Remove download</button>`;
  if (downloading.has(t.id)) return `<p class="menu-note" role="status">Saving for offline</p>`;
  if (!t.downloadable) return `<button class="menu-item" disabled>${icon('download')}<span class="menu-text">Save for offline<span class="menu-sub">Streaming only</span></span></button>`;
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
    buzz();
    // Confirm the tap with a single pop on the re-rendered heart.
    const fresh = scope.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (fresh?.classList.contains('is-on')) fresh.classList.add('pop');
  },
  toggle: () => P.toggle(),
  'toast-undo': () => { const fn = toastUndo; hideToast(); fn?.(); },
  next: () => P.next(),
  prev: () => P.prev(),
  shuffle: () => P.toggleShuffle(),
  repeat: () => P.cycleRepeat(),
  'open-player': () => { renderPlayer(); openDialog(npDialog); },
  'open-queue': () => { renderQueue(); openDialog(queueDialog); },
  'close-dialog': (el) => el.closest('dialog')?.close(),
  'pick-theme': () => openChoice('Theme', V.THEMES, state.theme, (v) => { update((s) => { s.theme = v; }); applyTheme(); }),
  'pick-speed': () => openChoice('Playback speed', V.SPEEDS.map((v) => [v, `${v}x`]), state.speed, (v) => { P.setSpeed(Number(v)); refresh(); }),
  'pick-sleep': () => openChoice('Sleep timer', V.SLEEPS, P.player.sleepEnd ? 'end' : P.player.sleepAt ? '' : 0, (v) => {
    P.setSleep(v === 'end' ? 'end' : Number(v));
    toast(V.sleepText() === 'Off' ? 'Sleep timer off' : `Sleep timer set. ${V.sleepText()}`);
  }),
  choice: (el) => { const pick = choicePick; menuDialog.close(); pick?.(el.dataset.value); },
  back: () => upBack(),
  'queue-jump': (el) => P.jumpTo(Number(el.dataset.index)),
  'queue-remove': (el) => {
    const before = P.player.queue;
    const t = getTrack(before.list[Number(el.dataset.index)]);
    P.removeFromQueue(Number(el.dataset.index));
    toast(`Removed ${t?.title || 'track'} from the queue`, () => P.restoreUpcoming(before));
  },
  'queue-clear': () => {
    const before = P.player.queue;
    P.clearQueue();
    toast('Queue cleared', () => P.restoreUpcoming(before));
  },
  'move-menu': (el) => { if (!dragMoved) openMoveMenu(el.dataset.reorder, Number(el.dataset.index)); },
  'move-to': (el) => {
    const { list } = el.dataset;
    const from = Number(el.dataset.index);
    const to = Number(el.dataset.to);
    menuDialog.opener = { key: `grip-${list}-${to}` }; // focus follows the row to its new place
    menuDialog.close();
    buzz(true);
    moveRow(list, from, to);
    toast(`Moved to position ${list === 'queue' ? to - P.player.queue.pos : to + 1}`);
  },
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
  'menu-share': async (el) => {
    menuDialog.close();
    const t = getTrack(el.dataset.id);
    if (!(await share({ title: t.title, text: `${t.title} by ${t.artist}`, url: t.url }))) toast('Could not open the share sheet.');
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
    const before = getPlaylist(pid)?.trackIds.slice();
    removeFromPlaylist(pid, el.dataset.id);
    toast(`Removed from ${getPlaylist(pid)?.name || 'playlist'}`, before && (() => update(() => { const p = getPlaylist(pid); if (p) p.trackIds = before; })));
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
    replaceRoute('#/library'); // Back must not lead to the deleted playlist
    toast('Playlist deleted');
  },
  import: () => fileInput.click(),
  'backup-export': async () => {
    const json = JSON.stringify(exportLibrary(), null, 1);
    const now = new Date();
    const name = `musikin-backup-${now.toLocaleDateString('sv')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.json`; // local time
    try {
      toast(`Backup saved to ${await saveTextFile(name, json)}`);
    } catch (err) {
      console.warn('Musikin: backup file failed', err);
      toast(/permission/i.test(err?.message || '')
        ? 'Musikin needs storage access to save the backup. Allow it when asked, then try again.'
        : 'Could not save the backup. Check that the phone has free storage, then try again.');
    }
  },
  'backup-import': () => backupInput.click(),
  radio: async (el) => {
    if (el.closest('#menu')) menuDialog.close();
    const id = el.dataset.id;
    const l = await loadRemote('radio:' + id);
    if (!l.ids.length) { toast('No similar tracks found right now'); return; }
    P.startRadio(id, l.ids);
    toast(`Radio based on "${getTrack(id).title}"`);
  },
  save: (el) => {
    const { kind, id } = el.dataset;
    const ia = kind === 'ia' && iaItems.get(id.slice(3));
    const obj = kind === 'artist'
      ? peekRemote('user:' + id)?.value || state.savedArtists.find((a) => a.id === id)
      : ia ? { id, name: ia.title, owner: ia.creator, art: ia.art, mirrors: [], isAlbum: true }
      : peekRemote('set:' + id)?.value || state.savedSets.find((p) => p.id === id);
    if (!obj) return;
    const list = kind === 'artist' ? 'artist' : 'set';
    if (toggleSaved(list, obj)) toast('Saved to your library');
    else toast('Removed from your library', () => toggleSaved(list, obj));
  },
  'search-tab': (el) => {
    searchTab = el.dataset.tab;
    renderResults();
    const q = searchQuery.trim().toLowerCase();
    if (q.length >= 2) loadRemote(V.searchKey(searchTab, q));
    $('#results').querySelector(`[data-tab="${searchTab}"]`)?.focus();
  },
  retry: (el) => loadRemote(el.dataset.list),
  // A chart song on Home: search for it, results load while the Search page opens.
  'find-song': (el) => {
    searchQuery = el.dataset.q;
    searchTab = 'tracks';
    searchRemote();
    location.hash = '#/search';
  },
  'search-again': (el) => {
    searchQuery = el.dataset.q;
    $('#q').value = searchQuery;
    renderResults();
    searchRemote();
  },
  'clear-searches': () => { update((s) => { s.recentSearches = []; }, { quiet: true }); renderResults(); $('#q').focus(); },
  'clear-data': async () => {
    if (!(await confirmAsk('Clear your library?', 'Likes, playlists, saved artists and albums, history, recent searches, downloads and imported files of this account will be deleted. Your settings and account stay. This cannot be undone.', 'Clear library'))) return;
    await removeAccountFiles();
    clearLibrary();
    location.hash = '#/';
    location.reload();
  },
  'clear-history': () => {
    const before = state.recent.slice();
    update((s) => { s.recent = []; });
    toast('Listening history cleared', () => update((s) => { s.recent = before; }));
  },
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
  if (t.dataset.pref) {
    update((s) => { s[t.dataset.pref] = t.checked; });
    applyTheme();
  } else if (t.dataset.setting === 'librarySort') {
    update((s) => { s.librarySort = t.value; });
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
    if (skipped) parts.push(`skipped ${skipped} this phone cannot play`);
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

// ---------- reordering (queue and playlists) ----------
// `list` is 'queue' or a playlist key ('p:<id>'); indexes are positions in what the view shows.
function moveRow(list, from, to) {
  if (list === 'queue') return P.moveInQueue(from, to);
  const ids = listIds(list);
  if (ids[from] && ids[to]) movePlaylistTrack(list.slice(2), ids[from], ids[to]);
}

// Drag by the handle. Pointer events cover mouse, pen and touch alike.
let rowDrag = null;
let dragMoved = false;

// Tapping the handle (or Enter on it) offers the moves as a menu, so no drag is needed.
function openMoveMenu(list, i) {
  const ids = list === 'queue' ? P.player.queue.list : listIds(list);
  const first = list === 'queue' ? P.player.queue.pos + 1 : 0;
  const last = ids.length - 1;
  const t = getTrack(ids[i]);
  if (!t) return;
  const opt = (to, ic, label) => `<button class="menu-item" data-action="move-to" data-list="${esc(list)}" data-index="${i}" data-to="${to}">${ic}${label}</button>`;
  const up = icon('down', 'flip');
  menuDialog.innerHTML = `
    <div class="sheet-body">
      <div class="menu-head"><p class="row-title">${esc(t.title)}</p><p class="row-sub">Position ${i - first + 1} of ${last - first + 1}</p></div>
      ${i > first ? opt(i - 1, up, 'Move up') + (i - 1 > first ? opt(first, up, 'Move to top') : '') : ''}
      ${i < last ? opt(i + 1, icon('down'), 'Move down') + (i + 1 < last ? opt(last, icon('down'), 'Move to bottom') : '') : ''}
    </div>`;
  menuDialog.setAttribute('aria-label', 'Move track');
  openDialog(menuDialog);
}
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest?.('[data-reorder]');
  if (!g || e.button > 0) return;
  e.preventDefault();
  g.setPointerCapture(e.pointerId);
  rowDrag = { g, list: g.dataset.reorder, from: Number(g.dataset.index), to: Number(g.dataset.index), ol: g.closest('ol'), mark: null, y0: e.clientY, box: scrollBox(g.closest('ol')), edge: 0 };
  dragMoved = false;
  dragging = true; // hold re-renders until the drop
  g.closest('li').classList.add('is-dragging');
});
// The list a row sits in scrolls in a sheet (the queue) or with the page.
function scrollBox(el) {
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    if (n.scrollHeight > n.clientHeight && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n;
  }
  return null;
}
// Held near the top or bottom edge, the list scrolls, so a row can cross a long list in one drag.
function edgeScroll() {
  if (!rowDrag?.edge) return;
  (rowDrag.box || window).scrollBy(0, rowDrag.edge);
  dragOver(rowDrag.x, rowDrag.y);
  requestAnimationFrame(edgeScroll);
}
document.addEventListener('pointermove', (e) => {
  if (!rowDrag) return;
  if (Math.abs(e.clientY - rowDrag.y0) > 8) dragMoved = true; // a drag, not a tap: the click after it opens no menu
  const { box } = rowDrag;
  const top = box ? box.getBoundingClientRect().top : 0;
  const bottom = box ? box.getBoundingClientRect().bottom : ($('.dock')?.getBoundingClientRect().top || innerHeight);
  const edge = e.clientY < top + 56 ? -10 : e.clientY > bottom - 56 ? 10 : 0;
  const was = rowDrag.edge;
  Object.assign(rowDrag, { x: e.clientX, y: e.clientY, edge });
  if (edge && !was) requestAnimationFrame(edgeScroll);
  dragOver(e.clientX, e.clientY);
});
function dragOver(x, y) {
  const li = document.elementFromPoint(x, y)?.closest('li');
  const target = li?.parentElement === rowDrag.ol && li.querySelector('[data-reorder]');
  if (!target) return;
  rowDrag.mark?.classList.remove('drop-before', 'drop-after');
  rowDrag.to = Number(target.dataset.index);
  rowDrag.mark = li;
  if (rowDrag.to !== rowDrag.from) li.classList.add(rowDrag.to < rowDrag.from ? 'drop-before' : 'drop-after');
}
function endRowDrag() {
  if (!rowDrag) return;
  const { g, list, from, to, mark } = rowDrag;
  rowDrag = null;
  mark?.classList.remove('drop-before', 'drop-after');
  g.closest('li')?.classList.remove('is-dragging');
  if (to !== from) { buzz(true); moveRow(list, from, to); }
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

// ---------- Android ----------
// Back closes the top sheet, then leaves edit mode, then goes back a page.
// On Home the app goes to the background, so the music keeps playing.
// From a main tab, Back goes Home, like other Android apps.
onBack(() => {
  const top = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (top) {
    if (!top.querySelector('[type=submit]:disabled')) top.close(); // a running action (password check) finishes first
    return true;
  }
  if (!user) return false;
  if (reorderId) { reorderId = null; renderView(); return true; }
  const { name } = route();
  if (name === '') return false;
  if (!depth || ['search', 'library', 'settings'].includes(name)) replaceRoute('#/');
  else goBack();
  return true;
});

// Tapping the tab you are on scrolls that page back to the top.
document.addEventListener('click', (e) => {
  const tab = e.target.closest?.('.tab[aria-current="page"]');
  if (!tab || location.hash.replace(/^#\/?/, '') !== (tab.getAttribute('href') || '').replace(/^#\/?/, '')) return;
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: motionOk() ? 'smooth' : 'auto' });
});

// While the keyboard is up, the tab bar and mini player would cover the field and the results.
const editing = (el) => !!el?.matches?.('input:not([type=range], [type=checkbox], [type=radio], [type=file]), textarea');
document.addEventListener('focusin', (e) => document.body.classList.toggle('typing', editing(e.target)));
document.addEventListener('focusout', () => document.body.classList.remove('typing'));
// The keyboard closed (the window grew back) while a field kept focus: let go of it so the bars return.
let lastH = innerHeight;
addEventListener('resize', () => {
  if (innerHeight - lastH > 150 && editing(document.activeElement)) document.activeElement.blur();
  lastH = innerHeight;
});

// The tab bar and mini player grow with large text; content and messages make room for their real height.
const bars = new ResizeObserver(() => {
  const root = document.documentElement.style;
  const tabs = $('.tabs');
  if (!tabs.offsetHeight) return; // hidden while typing: keep the last real heights
  root.setProperty('--tab-h', `${tabs.offsetHeight}px`);
  if (!mini.hidden) root.setProperty('--mini-h', `${mini.offsetHeight}px`);
});
bars.observe($('.tabs'));
bars.observe(mini);

// Long-press a track row for its menu. The WebView's own menu and text selection never show.
document.addEventListener('contextmenu', (e) => {
  if (e.target.closest?.('input, textarea')) return;
  e.preventDefault();
  const more = e.target.closest?.('.row')?.querySelector('[data-action=row-menu]');
  if (more) { buzz(true); more.click(); }
});

// Links to web pages (Audius) open in a Custom Tab over the app.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[target=_blank]');
  if (!a) return;
  e.preventDefault();
  openUrl(a.href);
});

// Swipe down on the player's header or cover, or a sheet's handle, to close it.
let swipe = null;
document.addEventListener('pointerdown', (e) => {
  const d = e.target.closest?.('dialog.player[open], dialog.sheet[open]');
  if (!d || e.pointerType === 'mouse' || !e.target.closest('.player-top, .np-art, .sheet-grab, .sheet-top')) return;
  if (e.target.closest('button, a, select, input')) return;
  swipe = { d, y0: e.clientY, t0: e.timeStamp, dy: 0 };
});
document.addEventListener('pointermove', (e) => {
  if (!swipe) return;
  swipe.dy = Math.max(0, e.clientY - swipe.y0);
  swipe.d.style.transition = 'none';
  swipe.d.style.transform = `translateY(${swipe.dy}px)`;
});
function endSwipe(e, cancelled) {
  if (!swipe) return;
  const { d, dy, t0 } = swipe;
  swipe = null;
  d.style.transition = '';
  const fling = dy > 40 && dy / Math.max(1, e.timeStamp - t0) > 0.5; // px per ms
  if (!cancelled && (dy > 120 || fling)) {
    d.style.transform = `translateY(${dy + 80}px)`; // keeps sliding down while it fades
    d.close();
    setTimeout(() => { d.style.transform = ''; }, 260);
  } else d.style.transform = '';
}
document.addEventListener('pointerup', (e) => endSwipe(e, false));
document.addEventListener('pointercancel', (e) => endSwipe(e, true));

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
  applyTheme();
  P.applyPrefs();
  renderView({ keepScroll: false });
  P.restoreQueue(); // after the first render: its refresh expects the page (and search results) to exist
  enterPage();
  renderMini();
  view.focus({ preventScroll: true });
  loadOfflineArt().then(refresh, () => {});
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
