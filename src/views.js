import { plainCover, noteCover } from './covers.js';
import { icon, iconShape } from './icons.js';
import { esc, clock, minutes, plural, greeting } from './format.js';
import { state, getTrack, getPlaylist, isLiked, isOffline, isSaved, listIds, totalDuration } from './store.js';
import { currentTrack, player } from './player.js';
import { GENRES, peek, load, artUrl } from './audius.js';
import { offlineArt } from './files.js';
import { jamendoOn } from './jamendo.js';
import { iaItems } from './freemusic.js';
import discoveryArt from './assets/discovery.webp';

// Streamed from the internet, as opposed to files on this device.
const SOURCE = { audius: 'Audius', jamendo: 'Jamendo', openverse: 'Openverse', archive: 'Internet Archive', radio: 'Radio Browser' };
export const isRemote = (t) => !!SOURCE[t?.source];
// Openverse names the site it found the track on, and links there.
export const sourceName = (t) => t?.via || SOURCE[t?.source] || '';
// Sources that can find similar tracks, for radio and "More like this".
export const hasRadio = (t) => ['audius', 'jamendo', 'openverse'].includes(t?.source);
const durText = (t) => (t.live ? 'Live' : t.duration ? clock(t.duration) : '');

// The most played radio stations in the phone's region.
export const RADIO_TOP = 'rb-top:' + (navigator.language.split('-')[1] || '').toUpperCase();

// Covers of the four built-in lists: a two-tone tile with the list's own icon, one hue per list.
// No SVG gradient ids: the same cover repeats on a page, and a shared id can break when the first copy is hidden.
const BUILTIN = {
  liked: ['heartFill', '#1d4ed8', '#5b83f5'],
  imports: ['phone', '#206678', '#3c9cb1'],
  downloads: ['download', '#2c3b5e', '#5a6b96'],
  recent: ['clock', '#8a5d12', '#c48a2c'],
};
function builtinCover(key) {
  const [name, from, to] = BUILTIN[key];
  return `<svg class="cover-art" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${from}"/><circle cx="18" cy="12" r="70" fill="${to}"/><circle cx="20" cy="14" r="34" fill="#ffffff" opacity=".12"/><g transform="translate(26 26) scale(2)" fill="#ffffff" color="#ffffff">${iconShape(name)}</g></svg>`;
}

// Remote artwork fades in over a plain grey placeholder (the art box's background), not over a generated
// cover, which marks the user's own music. With online artwork turned off, the generated cover stands in.
// data-mirrors lets main.js retry on another Audius node when this one is down.
function remoteImg(src, mirrors = []) {
  const url = state.artwork ? artUrl(src, mirrors) : '';
  return url ? `<img src="${esc(url)}" data-seed="${esc(src)}" data-orig="${esc(src)}" data-mirrors="${esc(mirrors.join(' '))}" alt="" loading="lazy" decoding="async">` : '';
}
const remoteArt = (seed, src, mirrors) => remoteImg(src, mirrors) || noteCover(seed);

export function trackArt(t, small = false) {
  // A download's saved artwork costs no data, so it shows even with Audius artwork turned off.
  if (t.source === 'audius' && offlineArt.has(t.id)) return plainCover(t.id) + `<img src="${esc(offlineArt.get(t.id))}" alt="" decoding="async">`;
  if (isRemote(t)) return remoteArt(t.id, small ? t.artSmall : t.art, t.mirrors);
  return listCover('imports');
}


const REMOTE_TITLES = { trending: 'Trending this week', underground: 'Underground trending', 'jm-popular': 'Popular on Jamendo', [RADIO_TOP]: 'Live radio', 'rb-hits:ID': 'Hit radio Indonesia', 'rb-hits:US': 'Top 40 radio in the US' };
const MOOD_SUBS = { chill: 'Easygoing jazz, acoustic and lo-fi.', focus: 'Calm ambient, lo-fi and soundtrack music to work to.', night: 'Brooding R&B, deep house and late electronic.', happy: 'Upbeat pop, funk and disco.', workout: 'Energizing electronic, hip-hop and drum and bass.' };
export const remoteTitle = (key) => REMOTE_TITLES[key] || (key.startsWith('mood:') ? key[5].toUpperCase() + key.slice(6) : key.slice(6));

export const listCover = (key) => {
  if (key.startsWith('au:')) {
    const first = getTrack(peek(key.slice(3))?.ids?.[0]);
    return first ? remoteArt(key, first.art) : plainCover(key);
  }
  if (BUILTIN[key]) return builtinCover(key);
  return plainCover(key);
};

// Handle for reordering: drag it, tap it for a menu of moves, or press the arrow keys on it.
// Keyed by position, so focus follows the row to its new place.
const grip = (list, i, title) => `<button class="icon-btn grip" data-action="move-menu" data-reorder="${esc(list)}" data-index="${i}" data-key="grip-${esc(list)}-${i}" aria-haspopup="dialog" aria-label="Move ${esc(title)}">${icon('grip')}</button>`;

// `from` skips the first tracks of the list (shown elsewhere) and keeps each row's place in it.
function trackRows(ids, key, { removable = false, art = true, reorder = false, from = 0 } = {}) {
  const cur = currentTrack()?.id;
  return `<ol class="rows">${ids.slice(from).map((id, n) => {
    const i = n + from;
    const t = getTrack(id);
    if (!t) return '';
    const isCur = t.id === cur;
    const liked = isLiked(t.id);
    return `<li class="row${isCur ? ' is-current' : ''}${art ? ' has-art' : ''}">
      <button class="row-main" data-action="play-list" data-list="${esc(key)}" data-index="${i}" data-key="row-${esc(key)}-${esc(t.id)}" aria-label="Play ${esc(t.title)}, ${esc(t.artist)}${isOffline(t.id) ? '. Saved for offline' : ''}"${isCur ? ' aria-current="true"' : ''}>
        <span class="row-num" aria-hidden="true">${isCur ? '<span class="now-glyph"><i></i><i></i><i></i></span>' : i + 1}</span>
        ${art ? `<span class="row-art" aria-hidden="true">${trackArt(t, true)}</span>` : ''}
        <span class="row-text" title="${esc(t.title)}, ${esc(t.artist)}"><span class="row-title">${esc(t.title)}</span><span class="row-sub">${t.live ? '<span class="badge-live">Live</span> ' : ''}${isOffline(t.id) ? `<span class="saved" title="Saved for offline">${icon('saved')}<span class="sr-only">Saved for offline. </span></span>` : ''}${esc(t.artist)}${!t.live && t.duration ? `<span class="row-dur"><span aria-hidden="true"> · </span>${durText(t)}</span>` : ''}</span></span>
      </button>
      ${reorder ? grip(key, i, t.title) : `<button class="icon-btn like${liked ? ' is-on' : ''}" data-action="like" data-id="${esc(t.id)}" data-key="like-${esc(key)}-${esc(t.id)}" aria-pressed="${liked}" aria-label="Like ${esc(t.title)}">${icon(liked ? 'heartFill' : 'heart')}</button>
      <button class="icon-btn" data-action="row-menu" data-id="${esc(t.id)}" data-list="${esc(key)}" data-removable="${removable}" data-key="menu-${esc(key)}-${esc(t.id)}" aria-label="More options for ${esc(t.title)}">${icon('more')}</button>`}
    </li>`;
  }).join('')}</ol>`;
}

function empty(title, body, action = '') {
  return `<div class="empty"><p class="empty-title">${title}</p><p class="empty-body">${body}</p>${action}</div>`;
}

function ensure(key) {
  if (!peek(key)) queueMicrotask(() => load(key));
}

// Placeholder shaped like what is coming, so the page does not jump when it arrives.
// Which service a list key loads from, for loading and error messages.
const HOSTS = { jm: 'Jamendo', j: 'Jamendo', ov: 'Openverse', o: 'Openverse', ia: 'Internet Archive', rb: 'Radio Browser', chart: 'Apple Music' };
const hostOf = (key) => HOSTS[key.replace(/^(au:)?(radio:)?/, '').split(/[-:]/)[0]] || 'Audius';

function skeleton(kind = 'rows', n = 5, host = 'Audius') {
  const items = Array.from({ length: n }, () => (kind === 'rows'
    ? '<li class="sk-row"><span class="sk sk-art"></span><span class="sk-lines"><span class="sk sk-line"></span><span class="sk sk-line short"></span></span></li>'
    : `<li class="sk-tile${kind === 'artists' ? ' round' : ''}"><span class="sk sk-cover"></span><span class="sk sk-line"></span></li>`)).join('');
  return `<div role="status"><span class="sr-only">Loading from ${host}</span><ul class="sk-${kind === 'rows' ? 'rows' : 'tiles'}" aria-hidden="true">${items}</ul></div>`;
}

// Loading, error, empty and filled states for anything from Audius.
function remoteBlock(key, render, { auto = true, kind = 'rows', none = ['No tracks found on Audius', 'Try a different word or genre.'] } = {}) {
  if (auto) ensure(key);
  const l = peek(key);
  if (!l || l.status === 'loading') return skeleton(kind, 5, hostOf(key));
  if (l.status === 'error') {
    // Offline, every source fails at once: a quiet line each, not a stack of error panels.
    if (!navigator.onLine) return `<p class="muted offline-line">You are offline. <button class="link" data-action="retry" data-list="${esc(key)}" data-key="retry-${esc(key)}">Try again</button></p>`;
    return empty(`${hostOf(key)} is not answering right now`, 'Try again in a moment. Your own music still plays.', retryBtn(key));
  }
  const items = l.ids.length ? l.ids : Array.isArray(l.value) ? l.value : [];
  if (!items.length) return none ? empty(...none) : '';
  return render(items);
}

// ---------- Audius cards ----------
export const artistArt = (a) => remoteArt('artist:' + a.id, a.avatar, a.avatarMirrors);
const setArt = (p) => remoteArt('set:' + p.id, p.art, p.mirrors);
const setKind = (p) => (p.isAlbum ? 'Album' : 'Playlist');

function artistCard(a) {
  return `<a class="tile tile-artist" href="#/artist/${esc(a.id)}" data-vt="art"><span class="tile-art">${artistArt(a)}</span><span class="tile-title">${esc(a.name)}</span><span class="tile-sub">${a.followers ? plural(a.followers, 'follower') : 'Artist'}</span></a>`;
}
function setTile(p) {
  return `<a class="tile" href="#/ap/${esc(p.id)}" data-vt="art"><span class="tile-art">${setArt(p)}</span><span class="tile-title">${esc(p.name)}</span><span class="tile-sub">${setKind(p)}${p.owner ? `, ${esc(p.owner)}` : ''}</span></a>`;
}

// A horizontal shelf, swiped sideways.
let shelfN = 0;
function scroller(label, items) {
  const id = `shelf-${++shelfN}`;
  return `<div class="scroller">
    <div class="shelf shelf-x" id="${id}" role="list" aria-label="${esc(label)}">${items.map((h) => `<div role="listitem">${h}</div>`).join('')}</div>
  </div>`;
}

const SITES = { audius: ['Audius', 'https://audius.co'], jamendo: ['Jamendo', 'https://www.jamendo.com'], openverse: ['Openverse', 'https://openverse.org'], archive: ['the Internet Archive', 'https://archive.org'], radio: ['Radio Browser', 'https://www.radio-browser.info'] };
// One credit per screen, naming only the sources on it.
const credit = (...srcs) => {
  const on = srcs.filter(Boolean);
  const names = on.map((k) => `<a href="${SITES[k][1]}" target="_blank" rel="noopener">${SITES[k][0]}</a>`);
  return `<p class="footnote">Streams from ${new Intl.ListFormat('en').format(names)}. Musikin is not affiliated with ${on.length > 1 ? 'any of them' : SITES[on[0]][0]}.</p>`;
};

function tile(href, art, title, sub) {
  return `<a class="tile" href="${href}" data-vt="art"><span class="tile-art">${art}</span><span class="tile-title">${esc(title)}</span><span class="tile-sub">${esc(sub)}</span></a>`;
}

// S01 Home
// Online with Audius on, the hero is the week's most played track. Offline, or if Audius fails, there is none.
function featureAudius() {
  if (!state.homeAudius || !navigator.onLine) return null;
  ensure('trending');
  const m = peek('trending');
  if (m?.status === 'error') return null;
  const t = getTrack(m?.ids?.[0]);
  if (!t) return `<section class="feature" aria-hidden="true"><span class="feature-art sk"></span><div class="feature-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></section>`;
  return `<section class="feature" aria-labelledby="feat-title">
    <a class="feature-stage" href="#/a/trending" tabindex="-1" aria-hidden="true"><span class="vinyl"></span><span class="feature-art" data-vt="art">${trackArt(t)}</span></a>
    <div class="feature-text">
      <p class="label">Top on Audius this week</p>
      <h2 class="title" id="feat-title"><a href="#/a/trending" data-vt="art">${esc(t.title)}</a></h2>
      <p class="muted">${t.artistId ? `<a href="#/artist/${esc(t.artistId)}">${esc(t.artist)}</a>` : esc(t.artist)}</p>
    </div>
    <div class="actions">
      <button class="play-btn" data-action="play-list" data-list="au:trending" data-index="0" data-key="feat-play" aria-label="Play ${esc(t.title)}">${icon('play')}</button>
      <button class="btn" data-action="radio" data-id="${esc(t.id)}" data-key="feat-radio">${icon('radio')}Start radio</button>
    </div>
  </section>`;
}

export function home() {
  const recent = listIds('recent').slice(0, 5);
  const pls = state.playlists;
  return `
  <header class="page-head home-head"><h1 class="display"><span class="sr-only">Home. </span>${greeting()}</h1>${audiusLive()}</header>
  ${featureAudius() ?? ''}
  ${discovery()}
  <section class="section" aria-labelledby="recent-h">
    <div class="section-row"><h2 class="section-h" id="recent-h">Jump back in</h2>${recent.length ? '<a class="link" href="#/recent">Show all</a>' : ''}</div>
    ${recent.length ? trackRows(recent, 'recent') : empty('Nothing played yet', 'Tracks you play show up here, so you can pick up where you left off.')}
  </section>
  ${state.homeAudius ? because() : ''}
  ${pls.length ? `<section class="section" aria-labelledby="pl-h">
    <h2 class="section-h" id="pl-h">Your playlists</h2>
    <div class="shelf">${pls.map((p) => tile(`#/p/${p.id}`, listCover('p:' + p.id), p.name, plural(p.trackIds.length, 'track'))).join('')}</div>
  </section>` : ''}
  ${state.homeAudius ? homeAudius() : ''}`;
}

// A quiet mark that Audius answered: shown only once this session's trending list has loaded.
function audiusLive() {
  if (!state.homeAudius || !navigator.onLine || peek('trending')?.status !== 'ready') return '';
  return '<span class="live-pill"><span class="live-bars" aria-hidden="true"><i></i><i></i><i></i></span>Audius online</span>';
}

// Daily Discovery: a radio mix seeded by one of the user's own tracks, a different one each day,
// or by a trending track before there is any history. Play mix starts that radio.
function discoverySeed() {
  const own = [...new Set([...state.liked, ...listIds('recent')])].map(getTrack).filter(hasRadio);
  if (own.length) {
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
    return own[day % own.length];
  }
  return getTrack(peek('trending')?.ids?.[1]);
}

function discovery() {
  if (!state.homeAudius || !navigator.onLine) return '';
  const seed = discoverySeed();
  if (!seed) return '';
  return `<section class="discovery" aria-labelledby="disc-h">
    <div class="discovery-text">
      <p class="discovery-kind">Today's mix</p>
      <h2 class="discovery-title" id="disc-h">Daily Discovery</h2>
      <p class="discovery-sub">Fresh picks based on ${esc(seed.title)}</p>
      <button class="discovery-play" data-action="radio" data-id="${esc(seed.id)}" data-key="disc-play">${icon('play')}Play mix</button>
    </div>
    <span class="discovery-art" aria-hidden="true"><img src="${discoveryArt}" alt="" width="160" height="160" decoding="async"></span>
  </section>`;
}

// The latest liked Audius track seeds "Because you liked".
function likedSeed() {
  return state.liked.map(getTrack).find((t) => hasRadio(t) && (t.source !== 'audius' || t.genre || t.artistId));
}

function because() {
  const seed = likedSeed();
  return seed ? `<section class="section" aria-labelledby="because-h">
    <h2 class="section-h" id="because-h">Because you liked ${esc(seed.title)}</h2>
    ${remoteBlock('radio:' + seed.id, (ids) => trackRows(ids.slice(0, 5), 'au:radio:' + seed.id), { none: null })}
  </section>` : '';
}

// The most played songs in a country, from the Apple Music chart. The originals do not stream on
// Musikin, so a song opens a search for covers and remixes; hit radio below plays the originals live.
function chartRows(songs) {
  return `<ol class="rows chart">${songs.slice(0, 10).map((s, i) => `<li class="row">
      <button class="row-main" data-action="find-song" data-q="${esc(s.query)}" data-key="chart-${esc(s.query)}" aria-label="${i + 1}. ${esc(s.title)}, ${esc(s.artist)}. Find covers and remixes">
        <span class="chart-num" aria-hidden="true">${i + 1}</span>
        <span class="row-text"><span class="row-title">${esc(s.title)}</span><span class="row-sub">${esc(s.artist)}</span></span>
        <span class="chart-go" aria-hidden="true">${icon('search')}</span>
      </button>
    </li>`).join('')}</ol>`;
}
function chartSection(country, title) {
  const key = 'chart:' + country;
  if (peek(key)?.status === 'error') return ''; // the chart is a bonus: no error panel on Home
  return `<section class="section" aria-labelledby="chart-${country}-h">
    <h2 class="section-h" id="chart-${country}-h">${title}</h2>
    <p class="muted section-note">From the Apple Music chart. Tap a song to find covers and remixes.</p>
    ${remoteBlock(key, chartRows, { none: null })}
  </section>`;
}
function hitRadio(key, title) {
  return `<section class="section" aria-labelledby="${key.replace(/\W/g, '')}-h">
    <div class="section-row"><h2 class="section-h" id="${key.replace(/\W/g, '')}-h">${title}</h2><a class="link" href="#/a/${encodeURIComponent(key)}">Show all</a></div>
    ${remoteBlock(key, (ids) => trackRows(ids.slice(0, 5), 'au:' + key), { none: null })}
  </section>`;
}

function homeAudius() {
  // The hero above already shows the week's first track (when online), so the shelf starts at the second.
  return `${chartSection('id', 'Top songs in Indonesia')}
  ${hitRadio('rb-hits:ID', 'Hit radio Indonesia')}
  ${chartSection('us', 'Top songs in the US')}
  ${hitRadio('rb-hits:US', 'Top 40 radio in the US')}
  <section class="section" aria-labelledby="trend-h">
    <div class="section-row"><h2 class="section-h" id="trend-h">Trending on Audius</h2><a class="link" href="#/a/trending">Show all</a></div>
    ${remoteBlock('trending', (ids) => trackRows(ids.slice(0, 7), 'au:trending', { from: navigator.onLine ? 1 : 0 }))}
  </section>
  <section class="section" aria-labelledby="sets-h">
    <h2 class="section-h" id="sets-h">Playlists on Audius</h2>
    ${remoteBlock('sets-trending', (sets) => scroller('Playlists on Audius', sets.map(setTile)), { kind: 'tiles', none: null })}
  </section>
  ${jamendoOn ? `<section class="section" aria-labelledby="jm-h">
    <div class="section-row"><h2 class="section-h" id="jm-h">Popular on Jamendo</h2><a class="link" href="#/a/jm-popular">Show all</a></div>
    ${remoteBlock('jm-popular', (ids) => trackRows(ids.slice(0, 6), 'au:jm-popular'))}
  </section>` : ''}
  <section class="section" aria-labelledby="radio-h">
    <div class="section-row"><h2 class="section-h" id="radio-h">Live radio</h2><a class="link" href="#/a/${encodeURIComponent(RADIO_TOP)}">Show all</a></div>
    ${remoteBlock(RADIO_TOP, (ids) => trackRows(ids.slice(0, 5), 'au:' + RADIO_TOP), { none: null })}
  </section>`;
}

// S02 Search
export function search(query = '', tab = 'tracks') {
  return `
  <header class="page-head"><h1 class="display">Search</h1></header>
  <form class="search" role="search" data-form="search">
    <label class="sr-only" for="q">Search songs, artists, albums and radio</label>
    ${icon('search', 'search-icon')}
    <input id="q" name="q" type="search" autocomplete="off" placeholder="Songs, artists, albums or radio" value="${esc(query)}" data-key="search-input">
  </form>
  <div id="results">${searchResults(query, tab)}</div>`;
}

// Groove rings on mood tiles echo the logo; decoration only, text sits on the flat part.
// Search shortcuts that find music on every online source.
const MOODS = ['Chill', 'Focus', 'Night', 'Happy', 'Workout'];
const moodRings = '<svg class="mood-rings" viewBox="0 0 100 100" aria-hidden="true"><circle cx="100" cy="100" r="30"/><circle cx="100" cy="100" r="52"/><circle cx="100" cy="100" r="74"/></svg>';
// Artwork for a mood tile, when src/assets has mood-<name>.webp or .svg; tiles without one keep the rings.
const moodArt = import.meta.glob('./assets/mood-*.{webp,svg}', { eager: true, import: 'default' });
function moodDeco(m) {
  const src = moodArt[`./assets/mood-${m.toLowerCase()}.webp`] || moodArt[`./assets/mood-${m.toLowerCase()}.svg`];
  return src ? `<img class="mood-img" src="${src}" alt="" decoding="async">` : moodRings;
}

export const SEARCH_TABS = [['tracks', 'Tracks'], ['artists', 'Artists'], ['sets', 'Playlists']];
export const searchKey = (tab, q) => ({ tracks: 'search:', artists: 'find-artists:', sets: 'find-sets:' }[tab] + q);

function audiusResults(q, tab) {
  const key = searchKey(tab, q);
  const body = tab === 'artists'
    ? remoteBlock(key, (list) => `<div class="shelf grid-artists">${list.map(artistCard).join('')}</div>`, { auto: false, kind: 'artists', none: ['No artists found on Audius', 'Check the spelling, or try a shorter name.'] })
    : tab === 'sets'
      ? remoteBlock(key, (list) => `<div class="shelf">${list.map(setTile).join('')}</div>`, { auto: false, kind: 'tiles', none: ['No playlists found on Audius', 'Try a mood or genre, like chill or jazz.'] })
      : remoteBlock(key, (ids) => {
        // Covers have their own section below, complete; the Audius list skips them so nothing shows twice.
        const cov = new Set(peek('covers:' + q)?.ids || []);
        const rest = ids.filter((id) => !cov.has(id));
        return rest.length ? trackRows(rest, rest.length === ids.length ? 'au:' + key : 'ids:' + rest.join(',')) : '<p class="muted">Every Audius match is a cover or remix, listed below.</p>';
      }, { auto: false });
  return `<div class="section-row section-gap"><h2 class="section-h">From Audius</h2></div>
    <div class="tabs-inline" role="tablist" aria-label="Audius results">${SEARCH_TABS.map(([v, l]) => `<button role="tab" class="chip" data-action="search-tab" data-tab="${v}" data-key="stab-${v}" aria-selected="${tab === v}" aria-controls="audius-panel" tabindex="${tab === v ? 0 : -1}">${l}</button>`).join('')}</div>
    <div id="audius-panel" role="tabpanel">${body}</div>`;
}

// The other sources, searched for the same words. main.js loads them with Audius, after a pause in typing.
export const moreSearchKeys = (q) => ['covers:' + q, jamendoOn && 'jm-search:' + q, 'ov-search:' + q, 'ia-search:' + q, 'rb-search:' + q].filter(Boolean);

function archiveTile(item) {
  return `<a class="tile" href="#/ia/${encodeURIComponent(item.id)}" data-vt="art"><span class="tile-art">${remoteArt('ia:' + item.id, item.art, [])}</span><span class="tile-title">${esc(item.title)}</span><span class="tile-sub">${esc(item.creator || 'Internet Archive')}</span></a>`;
}

const count = (l) => (l.ids.length ? l.ids : Array.isArray(l.value) ? l.value : []).length;

// A source that found nothing is left out; one line at the end names them all.
function moreResults(q) {
  const nothing = [];
  const part = (title, name, key, render = (ids) => trackRows(ids, 'au:' + key), kind = 'rows') => {
    const l = peek(key);
    if (l?.status === 'ready' && !count(l)) { nothing.push(name); return ''; }
    return `<h2 class="section-h section-gap">${title}</h2>${remoteBlock(key, render, { auto: false, kind, none: null })}`;
  };
  // Covers, remixes and versions first: the closest thing to a full-length hit song that free music has.
  const html = part('Covers, remixes and versions', 'covers or remixes', 'covers:' + q)
    + (jamendoOn ? part('From Jamendo', 'Jamendo tracks', 'jm-search:' + q) : '')
    + part('From Openverse', 'Openverse tracks', 'ov-search:' + q)
    + part('Albums and concerts on the Internet Archive', 'Internet Archive albums', 'ia-search:' + q, (list) => scroller('Internet Archive results', list.map(archiveTile)), 'tiles')
    + part('Radio stations', 'radio stations', 'rb-search:' + q);
  const list = new Intl.ListFormat('en', { type: 'disjunction' }).format(nothing);
  // Most new Indonesian hits have no version on Audius yet; hit radio plays the originals.
  const radio = nothing.includes('covers or remixes') ? ` <a href="#/a/rb-hits%3AID">Hit radio Indonesia</a> and <a href="#/a/rb-hits%3AUS">Top 40 radio</a> play the original hits live.` : '';
  return html + (nothing.length ? `<p class="muted search-none">No ${list} for this search.${radio}</p>` : '') + credit('audius', jamendoOn && 'jamendo', 'openverse', 'archive', 'radio');
}

export function searchResults(query, tab = 'tracks') {
  const q = query.trim().toLowerCase();
  if (!q) {
    const recent = state.recentSearches.length ? `<div class="section-row"><h2 class="section-h">Recent searches</h2><button class="link" data-action="clear-searches" data-key="clear-searches">Clear</button></div>
    <div class="chips recent-q">${state.recentSearches.map((t, i) => `<button class="chip" data-action="search-again" data-q="${esc(t)}" data-key="recent-q-${i}">${icon('search')}${esc(t)}</button>`).join('')}</div>` : '';
    return `<p class="muted search-note">Big-label originals are not on Musikin. Search a song to find covers and remixes by independent artists.</p>
    ${recent}<h2 class="section-h${recent ? ' section-gap' : ''}">Browse by mood</h2>
    <div class="moods">${MOODS.map((m, i) => `<a class="mood mood-${i}" href="#/a/mood:${m.toLowerCase()}" data-key="mood-${i}">${moodDeco(m)}<span>${esc(m)}</span></a>`).join('')}</div>
    <h2 class="section-h section-gap">Genres on Audius</h2>
    <div class="genres">${GENRES.map((g) => `<a class="genre" href="#/a/${encodeURIComponent('genre:' + g)}">${esc(g)}</a>`).join('')}<a class="genre genre-alt" href="#/a/underground">Underground trending</a>${jamendoOn ? '<a class="genre genre-alt" href="#/a/jm-popular">Popular on Jamendo</a>' : ''}<a class="genre genre-alt" href="#/a/${encodeURIComponent(RADIO_TOP)}">Live radio</a></div>`;
  }
  const remote = q.length < 2 ? ''
    : navigator.onLine ? audiusResults(q, tab) + moreResults(q)
    : `<h2 class="section-h section-gap">Online results</h2>${empty('You are offline', 'Songs from the internet show when you reconnect. Your library still plays.', `<button class="btn" data-action="search-again" data-q="${esc(query.trim())}" data-key="search-retry">Try again</button>`)}`;
  const match = (s) => s.toLowerCase().includes(q);
  const mine = [...state.liked, ...listIds('downloads'), ...state.playlists.flatMap((p) => p.trackIds), ...state.recent, ...state.imports.map((f) => f.id)];
  const tracks = [...new Set(mine)].map(getTrack)
    .filter((t) => t && (match(t.title) || match(t.artist)))
    .map((t) => t.id);
  const pls = state.playlists.filter((p) => match(p.name));
  if (!tracks.length && !pls.length) {
    // Online results speak for themselves; the empty state is only for a search with nothing else.
    return remote || `<h2 class="section-h">In your library</h2>${empty(`Nothing in your library for "${esc(query.trim())}"`, 'Try a song title or an artist name.')}`;
  }
  return `
    ${pls.length ? `<h2 class="section-h">Your playlists</h2>
    <div class="shelf">${pls.map((p) => tile(`#/p/${p.id}`, listCover('p:' + p.id), p.name, 'Playlist')).join('')}</div>` : ''}
    ${tracks.length ? `<h2 class="section-h">In your library</h2>${trackRows(tracks.slice(0, 40), 'ids:' + tracks.slice(0, 40).join(','))}` : ''}
    ${remote}`;
}

// S03 Library
// Playlists, saved Audius sets and artists, in the order the user picked.
// Items saved before dates were kept count as oldest; sort is stable, so they keep their order.
export const LIB_SORTS = [['recent', 'Recently added'], ['az', 'A to Z'], ['type', 'By type']];
function sortedLibrary() {
  const all = [
    ...state.playlists.map((p) => ({ type: 0, name: p.name, when: p.createdAt || 0, args: [`#/p/${p.id}`, listCover('p:' + p.id), p.name, `Playlist, ${plural(p.trackIds.length, 'track')}`] })),
    ...state.savedSets.map((p) => ({ type: 1, name: p.name, when: p.savedAt || 0, args: p.id.startsWith('ia:')
      ? [`#/ia/${encodeURIComponent(p.id.slice(3))}`, setArt(p), p.name, `Album on the Internet Archive${p.owner ? `, ${p.owner}` : ''}`]
      : [`#/ap/${esc(p.id)}`, setArt(p), p.name, `${setKind(p)} on Audius${p.owner ? `, ${p.owner}` : ''}`] })),
    ...state.savedArtists.map((a) => ({ type: 2, name: a.name, when: a.savedAt || 0, args: [`#/artist/${esc(a.id)}`, `<span class="round">${artistArt(a)}</span>`, a.name, 'Artist on Audius'] })),
  ];
  const by = { recent: (a, b) => b.when - a.when, az: (a, b) => a.name.localeCompare(b.name), type: (a, b) => a.type - b.type };
  return all.sort(by[state.librarySort] || by.recent);
}

export function library() {
  const count = state.playlists.length + state.savedSets.length + state.savedArtists.length;
  const item = (href, art, title, sub) => `<li><a class="lib-item" href="${href}" data-vt="art"><span class="lib-art">${art}</span><span class="row-text"><span class="row-title">${esc(title)}</span><span class="row-sub">${esc(sub)}</span></span></a></li>`;
  return `
  <header class="page-head page-head-row">
    <h1 class="display">Library</h1>
    <div class="actions">
      <button class="btn" data-action="new-playlist" data-key="lib-new">${icon('plus')}New playlist</button>
      <button class="btn" data-action="import" data-key="lib-import">${icon('import')}Import files</button>
    </div>
  </header>
  ${count > 1 ? `<label class="lib-sort">Sort<select data-setting="librarySort" data-key="lib-sort">${LIB_SORTS.map(([v, l]) => `<option value="${v}"${state.librarySort === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
  <ul class="lib">
    ${item('#/liked', listCover('liked'), 'Liked songs', plural(listIds('liked').length, 'track'))}
    ${item('#/imports', listCover('imports'), 'On this device', plural(state.imports.length, 'file'))}
    ${item('#/downloads', listCover('downloads'), 'Downloads', `${plural(listIds('downloads').length, 'track')}, plays offline`)}
    ${item('#/recent', listCover('recent'), 'Recently played', plural(listIds('recent').length, 'track'))}
    ${sortedLibrary().map((x) => item(...x.args)).join('')}
  </ul>
  ${state.playlists.length ? '' : empty('No playlists yet', 'Make one here, or use the More button on any track and choose Add to playlist.')}`;
}

// Top app bar of a page under a tab: Back, and the page title once the big one scrolls away.
// The title here is hidden from screen readers; they have the page's own heading.
export const topBar = (title = '') => `<div class="topbar"><button class="icon-btn" data-action="back" data-key="topbar-back" aria-label="Back">${icon('back')}</button><p class="topbar-title" aria-hidden="true">${esc(title)}</p></div>`;

function detailHead({ key, kind, title, sub, extra = '', art = listCover(key) }) {
  const ids = listIds(key);
  const live = getTrack(ids[0])?.live; // a list of radio stations has no length to add up
  const meta = live ? plural(ids.length, 'station') : [plural(ids.length, 'track'), ids.length ? minutes(totalDuration(ids)) : ''].filter(Boolean).join(', ');
  return `${topBar(title)}
  <header class="detail-head tinted">
    <span class="detail-art" data-vt-target>${art}</span>
    <div class="detail-text">
      <p class="label">${kind}</p>
      <h1 class="display">${esc(title)}</h1>
      ${sub ? `<p class="detail-sub">${esc(sub)}</p>` : ''}
      <p class="muted">${esc(meta)}</p>
      <div class="actions">
        ${ids.length ? `<button class="play-btn" data-action="play-list" data-list="${esc(key)}" data-index="0" data-key="detail-play" aria-label="Play ${esc(title)}">${icon('play')}</button>
        <button class="btn" data-action="shuffle-list" data-list="${esc(key)}" data-key="detail-shuffle">${icon('shuffle')}Shuffle</button>` : ''}
        ${extra}
      </div>
    </div>
  </header>`;
}

// S04 detail views
export function playlist(id, reordering = false) {
  const p = getPlaylist(id);
  if (!p) return notFound('This playlist was deleted or never existed.');
  const key = 'p:' + id;
  const ids = listIds(key);
  const order = ids.length > 1 ? `<button class="btn${reordering ? ' is-on' : ''}" data-action="reorder" data-id="${p.id}" data-key="pl-order" aria-pressed="${reordering}">${icon(reordering ? 'check' : 'grip')}${reordering ? 'Done' : 'Edit order'}</button>` : '';
  const extra = reordering ? order : `${order}<button class="btn" data-action="rename-playlist" data-id="${p.id}" data-key="pl-rename">${icon('edit')}Rename</button>
    <button class="btn btn-quiet" data-action="delete-playlist" data-id="${p.id}" data-key="pl-delete">${icon('trash')}Delete</button>`;
  return detailHead({ key, kind: 'Playlist', title: p.name, extra })
    + (ids.length ? trackRows(ids, key, { removable: true, reorder: reordering }) : empty('This playlist is empty', 'Press the More button on any track and choose Add to playlist.', '<a class="btn" href="#/search">Find music</a>'));
}

export function liked() {
  const ids = listIds('liked');
  return detailHead({ key: 'liked', kind: 'Your list', title: 'Liked songs' })
    + (ids.length ? trackRows(ids, 'liked') : empty('No liked songs yet', 'Press the heart on any track to keep it here.'));
}

export function imports() {
  const extra = `<button class="btn" data-action="import" data-key="imp-import">${icon('import')}Import files</button>`;
  const ids = listIds('imports');
  return detailHead({ key: 'imports', kind: 'Your files', title: 'On this device', extra })
    + (ids.length ? trackRows(ids, 'imports') : empty('No files yet', 'Import audio files from this device. They stay here and are never uploaded.'));
}

export function recent() {
  const ids = listIds('recent');
  return detailHead({ key: 'recent', kind: 'Your history', title: 'Recently played' })
    + (ids.length ? trackRows(ids, 'recent') : empty('Nothing played yet', 'Tracks you play show up here, so you can pick up where you left off.'));
}

// S12 Downloads
export function downloads() {
  const ids = listIds('downloads');
  return detailHead({ key: 'downloads', kind: 'Plays offline', title: 'Downloads', sub: 'Audius tracks you saved. Only tracks whose artist allows downloads can be saved.' })
    + (ids.length ? trackRows(ids, 'downloads') : empty('No downloads yet', 'On an Audius track, open the More menu and choose Save for offline. Tracks whose artist does not allow downloads cannot be saved.', '<a class="btn" href="#/a/trending">Browse trending</a>'));
}

// S11 Audius list (trending or a genre)
export function remoteList(key) {
  if (!REMOTE_TITLES[key] && !(key.startsWith('genre:') && GENRES.includes(key.slice(6))) && !(key.startsWith('mood:') && Object.hasOwn(MOOD_SUBS, key.slice(5)))) return notFound();
  if (key === 'jm-popular' && !jamendoOn) return notFound();
  if (key.startsWith('rb-top:') && key !== RADIO_TOP) return notFound();
  ensure(key);
  const subs = { trending: 'The most played tracks on Audius this week.', underground: 'Rising tracks from artists with smaller followings.', 'jm-popular': 'The most popular Creative Commons tracks on Jamendo this week.', [RADIO_TOP]: 'The most played stations in your region, live.', 'rb-hits:ID': 'Pop stations in Indonesia playing the hits, live.', 'rb-hits:US': 'Top 40 stations in the US playing the hits, live.' };
  return detailHead({ key: 'au:' + key, kind: `On ${hostOf(key)}`, title: remoteTitle(key), sub: subs[key] || (key.startsWith('mood:') ? `${MOOD_SUBS[key.slice(5)]} Picked by how artists tag their tracks.` : 'Popular this month in this genre.') })
    + remoteBlock(key, (ids) => trackRows(ids, 'au:' + key))
    + credit(key.startsWith('jm-') ? 'jamendo' : key.startsWith('rb-') ? 'radio' : 'audius');
}

// An Internet Archive item: an album, a concert or a record, with its MP3 files as tracks.
export function archiveItem(id) {
  ensure('ia:' + id);
  const item = iaItems.get(id);
  if (!item) {
    if (peek('ia:' + id)?.status === 'error') return `${topBar()}<header class="page-head"><h1 class="display">Internet Archive</h1></header>${empty('Could not load this item', 'Check your internet connection and try again.', retryBtn('ia:' + id))}`;
    return `${topBar()}<header class="detail-head tinted"><span class="detail-art sk"></span><div class="detail-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></header>${skeleton('rows', 5, 'Internet Archive')}`;
  }
  const key = 'au:ia:' + id;
  const link = `<a class="icon-btn" href="${esc(item.url)}" target="_blank" rel="noopener" aria-label="Open on the Internet Archive" title="Open on the Internet Archive">${icon('external')}</a>`;
  // Saved with the other albums; the ia: prefix keeps it apart from Audius ids.
  const save = saveBtn('ia', 'ia:' + id, isSaved('set', 'ia:' + id));
  return detailHead({ key, kind: 'On the Internet Archive', title: item.title, sub: item.creator, art: remoteArt('ia:' + id, item.art, []), extra: save + link })
    + remoteBlock('ia:' + id, (ids) => trackRows(ids, key, { art: false }), { none: ['Nothing to play here', 'This item has no MP3 files.'] })
    + credit('archive');
}

const retryBtn = (key) => `<button class="btn" data-action="retry" data-list="${esc(key)}" data-key="retry-${esc(key)}">Try again</button>`;
const saveBtn = (kind, id, on) => `<button class="btn${on ? ' is-on' : ''}" data-action="save" data-kind="${kind}" data-id="${esc(id)}" data-key="save-${kind}" aria-pressed="${on}">${icon(on ? 'check' : 'plus')}${on ? 'Saved' : 'Save'}</button>`;
// Icon only, so it sits in the same row as Play, Shuffle and Save on a phone.
const audiusLink = (url) => `<a class="icon-btn" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Open on Audius" title="Open on Audius">${icon('external')}</a>`;
const fmtCount = (n) => new Intl.NumberFormat([], { notation: 'compact' }).format(n);

// S13 Artist
export function artist(id) {
  ensure('user:' + id);
  const u = peek('user:' + id);
  const snap = state.savedArtists.find((a) => a.id === id);
  const a = u?.value || snap;
  if (!a) {
    if (u?.status === 'error') return `${topBar()}<header class="page-head"><h1 class="display">Artist</h1></header>${empty('Could not load this artist', 'Check your internet connection and try again.', retryBtn('user:' + id))}`;
    return `${topBar()}<header class="artist-head tinted"><span class="artist-avatar sk"></span><div class="artist-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></header>${skeleton('rows')}`;
  }
  const key = 'au:artist:' + id;
  const ids = listIds(key);
  const banner = state.artwork ? artUrl(a.banner, a.bannerMirrors) : '';
  const small = state.artwork && a.bannerSmall ? artUrl(a.bannerSmall, a.bannerMirrors) : '';
  return `${topBar(a.name)}
  <header class="artist-head tinted">
    ${banner ? `<span class="artist-banner" aria-hidden="true"><picture>${small ? `<source media="(min-width: 800px)" srcset="${esc(banner)}">` : ''}<img src="${esc(small || banner)}" data-orig="${esc(small ? a.bannerSmall : a.banner)}" data-mirrors="${esc(a.bannerMirrors.join(' '))}" alt="" decoding="async"></picture></span>` : ''}
    <span class="artist-avatar" data-vt-target>${artistArt(a)}</span>
    <div class="artist-text">
      <p class="label">Artist${a.verified ? `<span class="verified">${icon('check')}Verified on Audius</span>` : ''}</p>
      <h1 class="display">${esc(a.name)}</h1>
      <p class="muted">${[a.followers ? `${fmtCount(a.followers)} followers` : '', a.tracks ? plural(a.tracks, 'track') : ''].filter(Boolean).join(', ')}</p>
      <div class="actions">
        ${ids.length ? `<button class="play-btn" data-action="play-list" data-list="${esc(key)}" data-index="0" data-key="artist-play" aria-label="Play ${esc(a.name)}">${icon('play')}</button>
        <button class="btn" data-action="shuffle-list" data-list="${esc(key)}" data-key="artist-shuffle">${icon('shuffle')}Shuffle</button>` : ''}
        ${saveBtn('artist', a.id, isSaved('artist', a.id))}
        ${audiusLink(a.url)}
      </div>
    </div>
  </header>
  ${a.bio ? `<details class="bio"><summary>About ${esc(a.name)}</summary><p>${esc(a.bio)}</p></details>` : ''}
  <section class="section" aria-labelledby="pop-h">
    <h2 class="section-h" id="pop-h">Popular</h2>
    ${remoteBlock('artist:' + id, (list) => trackRows(list.slice(0, 10), key), { none: ['No tracks yet', 'This artist has not published any tracks that can be streamed.'] })}
  </section>
  ${setsSection(id)}
  ${relatedSection(id)}
  ${credit('audius')}`;
}

function setsSection(id) {
  ensure('sets:' + id);
  const l = peek('sets:' + id);
  if (l?.status === 'ready' && !l.value.length) return '';
  return `<section class="section" aria-labelledby="sets-h"><h2 class="section-h" id="sets-h">Albums and playlists</h2>
    ${remoteBlock('sets:' + id, (sets) => scroller('Albums and playlists', sets.map(setTile)), { kind: 'tiles', none: null })}</section>`;
}

function relatedSection(id) {
  ensure('related:' + id);
  const l = peek('related:' + id);
  if (l?.status === 'ready' && !l.value.length) return '';
  return `<section class="section" aria-labelledby="rel-h"><h2 class="section-h" id="rel-h">Similar artists</h2>
    ${remoteBlock('related:' + id, (list) => scroller('Similar artists', list.map(artistCard)), { kind: 'artists', none: null })}</section>`;
}

// S14 Audius playlist or album
export function audiusSet(id) {
  ensure('set:' + id);
  ensure('pl:' + id);
  const m = peek('set:' + id);
  const p = m?.value || state.savedSets.find((x) => x.id === id);
  if (!p) {
    if (m?.status === 'error') return `${topBar()}<header class="page-head"><h1 class="display">Playlist</h1></header>${empty('Could not load this playlist', 'Check your internet connection and try again.', retryBtn('set:' + id))}`;
    return `${topBar()}<header class="detail-head tinted"><span class="detail-art sk"></span><div class="detail-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></header>${skeleton('rows')}`;
  }
  const key = 'au:pl:' + id;
  const by = p.ownerId ? `<a href="#/artist/${esc(p.ownerId)}">${esc(p.owner)}</a>` : esc(p.owner);
  return detailHead({
    key, kind: `${setKind(p)} on Audius`, title: p.name, art: setArt(p),
    extra: saveBtn('set', p.id, isSaved('set', p.id)) + audiusLink(p.url),
  }).replace('<p class="muted">', `<p class="detail-by">${p.owner ? `By ${by}` : ''}</p><p class="muted">`)
    + remoteBlock('pl:' + id, (ids) => trackRows(ids, key, { art: !p.isAlbum }), { none: ['Nothing to play here', 'The tracks in this playlist are private, removed, or need an Audius account.'] })
    + (p.count > listIds(key).length && peek('pl:' + id)?.status === 'ready' ? `<p class="footnote">${p.count - listIds(key).length} of ${p.count} tracks are not available to stream outside Audius.</p>` : '')
    + credit('audius');
}

// S09 Settings
export const SPEEDS = [0.75, 1, 1.25, 1.5];
export const SLEEPS = [[0, 'Off'], [15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], ['end', 'End of this track']];

function sw(pref, label, desc) {
  return `<label class="switch-row">
    <span class="switch-text"><span class="switch-label">${label}</span><span class="switch-desc">${desc}</span></span>
    <input type="checkbox" role="switch" class="switch" data-pref="${pref}" data-key="pref-${pref}"${state[pref] ? ' checked' : ''}>
  </label>`;
}

export function sleepText() {
  if (player.sleepEnd) return 'Stops when this track ends';
  if (player.sleepAt) return `Stops at ${new Date(player.sleepAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  return 'Off';
}

// Settings rows share one shape: what it is on the left, the control on the right, all on one left edge.
const SET_GROUPS = { account: 'Account', look: 'Appearance', play: 'Playback', net: 'Online music and data', lib: 'Library and backup', danger: 'Delete data', about: 'About' };
const setText = (label, desc = '') => `<span class="switch-text"><span class="switch-label">${label}</span>${desc ? `<span class="switch-desc">${desc}</span>` : ''}</span>`;
const fieldRow = (label, desc, control) => `<label class="set-row">${setText(label, desc)}${control}</label>`;
// A row that does something: opens a dialog, saves a file, deletes.
const actionRow = (action, label, desc, { danger = false, disabled = false } = {}) =>
  `<button class="set-row set-action${danger ? ' is-danger' : ''}" data-action="${action}" data-key="set-${action}"${disabled ? ' disabled' : ''}>${setText(label, desc)}</button>`;
// A row showing a value; tapping it opens a sheet with the choices.
const choiceRow = (action, label, value) => `<button class="set-row set-action" data-action="${action}" data-key="set-${action}" aria-haspopup="dialog">${setText(label, value)}</button>`;
export const THEMES = [['system', 'Phone setting'], ['light', 'Light'], ['dark', 'Dark']];
// A group: a small accent title, its rows, then a note under them when it needs one.
const group = (id, body, note = '') => `<section class="set" aria-labelledby="set-${id}-h">
    <h2 class="set-h" id="set-${id}-h">${SET_GROUPS[id]}</h2>
    <div class="set-list">${body}</div>${note ? `<p class="set-note">${note}</p>` : ''}
  </section>`;

export function settings({ email, since }) {
  const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;
  const fileBytes = state.imports.reduce((n, f) => n + (f.size || 0), 0);
  const dl = Object.values(state.offline);
  return `
  <header class="page-head"><h1 class="display">Settings</h1></header>
  <div class="set-layout">

  ${group('account', `
    <div class="set-row set-profile">
      <span class="avatar" aria-hidden="true">${esc(email[0].toUpperCase())}</span>
      ${setText(esc(email), `On this device since ${new Date(since).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}`)}
    </div>
    ${actionRow('change-password', 'Change password')}
    ${actionRow('sign-out', 'Sign out', 'Your library stays on this device.')}`)}

  ${group('look', `
    ${choiceRow('pick-theme', 'Theme', THEMES.find(([v]) => v === state.theme)?.[1] || 'Phone setting')}
    ${sw('reduceMotion', 'Reduce motion', 'Also follows your phone setting.')}
    ${sw('haptics', 'Vibrate on taps', 'On like, long-press and moving a track.')}`)}

  ${group('play', `
    ${choiceRow('pick-speed', 'Playback speed', `${state.speed}x`)}
    ${choiceRow('pick-sleep', 'Sleep timer', `<span data-sleep-text>${sleepText()}</span>`)}
    ${fieldRow('Volume', 'On top of the phone volume.', `<input type="range" min="0" max="1" step="0.05" value="${state.volume}" data-volume data-key="set-volume" aria-label="Volume">`)}
    ${sw('autoRadio', 'Keep playing similar tracks', 'When an Audius, Jamendo or Openverse list ends.')}`)}

  ${group('net', `
    ${sw('homeAudius', 'Show online music on Home', 'Trending tracks, playlists and live radio.')}
    ${sw('artwork', 'Load online artwork', 'Turn off to save mobile data.')}`,
  'Downloads and your own files play without internet.')}

  ${group('lib', `
    <div class="set-row">${setText('In your library', `${plural(listIds('liked').length, 'liked song')}, ${plural(state.playlists.length, 'playlist')}, ${plural(state.savedArtists.length + state.savedSets.length, 'saved Audius item')}`)}</div>
    ${actionRow('backup-export', 'Save backup', 'Likes, playlists and saved artists, to Documents.')}
    ${actionRow('backup-import', 'Restore from backup', 'Adds to this library. Nothing is removed.')}
    ${actionRow('clear-history', 'Clear listening history', plural(state.recent.length, 'track'), { disabled: !state.recent.length })}
    ${actionRow('clear-downloads', 'Remove all downloads', `${plural(dl.length, 'track')}, ${mb(dl.reduce((n, o) => n + o.size, 0))}`, { disabled: !dl.length })}
    <div class="set-row">${setText('Files on this device', `${plural(state.imports.length, 'file')}, ${mb(fileBytes)}`)}</div>`,
  'Your library lives only on this phone. A backup keeps it if you clear the app data or change phones. Files and downloads are not in it.')}

  ${group('danger', `
    ${actionRow('clear-data', 'Clear my library', 'Settings and account stay.', { danger: true })}
    ${actionRow('delete-account', 'Delete account', 'And everything in it.', { danger: true })}`,
  'These cannot be undone. Save a backup first.')}

  ${group('about', `
    <div class="set-row">${setText('Version', 'Musikin 0.7.0 for Android')}</div>
    <a class="set-row set-action" href="https://audius.co" target="_blank" rel="noopener">${setText('Music from Audius', 'Artists publish their own music there. Musikin is not affiliated with Audius.')}${icon('external', 'set-chev')}</a>
    ${jamendoOn ? `<a class="set-row set-action" href="https://www.jamendo.com" target="_blank" rel="noopener">${setText('Music from Jamendo', 'Creative Commons music, credited to its artists. Musikin is not affiliated with Jamendo.')}${icon('external', 'set-chev')}</a>` : ''}
    <a class="set-row set-action" href="https://openverse.org" target="_blank" rel="noopener">${setText('Music from Openverse', 'Openly licensed music found across the web. Each track links to its source.')}${icon('external', 'set-chev')}</a>
    <a class="set-row set-action" href="https://archive.org" target="_blank" rel="noopener">${setText('Music from the Internet Archive', 'Netlabel albums, live concerts and old records from its open collections.')}${icon('external', 'set-chev')}</a>
    <a class="set-row set-action" href="https://www.radio-browser.info" target="_blank" rel="noopener">${setText('Radio from Radio Browser', 'A community directory of internet radio stations.')}${icon('external', 'set-chev')}</a>
    <div class="set-row">${setText('Type', 'Poppins, open licence.')}</div>`)}

  </div>`;
}

export function notFound(msg = 'There is nothing at this address.') {
  return `<header class="page-head"><h1 class="display">Not found</h1></header>${empty(msg, 'Head back to your library or home.', '<div class="actions"><a class="btn" href="#/">Go home</a><a class="btn" href="#/library">Open library</a></div>')}`;
}

// S05 Now playing body: the player, then what comes next and where it came from.
export function nowPlaying() {
  const t = currentTrack();
  if (!t) return empty('Nothing is playing', 'Pick a track from any list to start.');
  const q = player.queue;
  const liked = isLiked(t.id);
  const artistLink = t.artistId ? `<a href="#/artist/${esc(t.artistId)}" data-action="close-dialog">${esc(t.artist)}</a>` : esc(t.artist);
  const sub = isRemote(t) ? `${artistLink}<span aria-hidden="true"> · </span><a href="${esc(t.url)}" target="_blank" rel="noopener">on ${sourceName(t)}</a>`
    : esc(t.artist);
  return `
  <div class="np-main">
    <div class="np-stage"><span class="vinyl" aria-hidden="true"></span><div class="np-art">${trackArt(t)}</div></div>
    <div class="np-meta">
      <div class="np-text">
        <h2 class="np-title" id="np-title">${esc(t.title)}</h2>
        <p class="muted">${sub}</p>
      </div>
      <button class="icon-btn like${liked ? ' is-on' : ''}" data-action="like" data-id="${esc(t.id)}" data-key="np-like" aria-pressed="${liked}" aria-label="Like">${icon(liked ? 'heartFill' : 'heart')}</button>
      <button class="icon-btn" data-action="row-menu" data-id="${esc(t.id)}" data-list="" data-removable="false" data-key="np-more" aria-label="More options for ${esc(t.title)}">${icon('more')}</button>
    </div>
    <div class="seek">
      <input type="range" class="seek-range" data-seek min="0" max="${Math.round(player.duration) || 1}" step="1" value="${Math.round(player.time)}" aria-label="Seek" data-key="np-seek"${t.live ? ' disabled' : ''}>
      <div class="seek-times"><span data-time>${clock(player.time)}</span><span data-dur>${t.live ? 'Live' : clock(player.duration)}</span></div>
    </div>
    <div class="transport">
      <button class="icon-btn toggle${q.shuffle ? ' is-on' : ''}" data-action="shuffle" aria-pressed="${q.shuffle}" aria-label="Shuffle" data-key="np-shuffle">${icon('shuffle')}</button>
      <button class="icon-btn big" data-action="prev" aria-label="Previous" data-key="np-prev">${icon('prev')}</button>
      <button class="play-btn play-btn-lg" data-action="toggle" data-key="np-toggle" aria-label="${player.status === 'playing' ? 'Pause' : 'Play'}">${icon(player.status === 'playing' ? 'pause' : 'play')}</button>
      <button class="icon-btn big" data-action="next" aria-label="Next" data-key="np-next">${icon('next')}</button>
      <button class="icon-btn toggle${q.repeat !== 'off' ? ' is-on' : ''}" data-action="repeat" aria-label="Repeat: ${q.repeat === 'one' ? 'this track' : q.repeat}" data-key="np-repeat">${icon('repeat')}${q.repeat === 'one' ? '<span class="repeat-one" aria-hidden="true">1</span>' : ''}</button>
    </div>
    <p class="np-status" role="status">${statusText()}</p>
    <div class="np-foot">
      <button class="btn btn-quiet" data-action="open-queue" data-key="np-queue">${icon('queue')}Queue</button>
      ${playerOptions()}
    </div>
  </div>
  <aside class="np-side" aria-label="Up next and more">
    ${upNext()}
    ${hasRadio(t) ? moreLike(t) : ''}
    ${t.artistId ? aboutArtist(t.artistId) : ''}
  </aside>`;
}

// Speed and sleep timer next to the controls, so changing them does not mean leaving the music.
function playerOptions() {
  const on = player.sleepEnd || player.sleepAt;
  const sleep = player.sleepEnd ? 'End of track' : player.sleepAt ? sleepText().replace('Stops at ', 'Until ') : 'Off';
  return `<span class="np-opts">
    <button class="np-opt" data-action="pick-speed" data-key="np-speed" aria-haspopup="dialog" aria-label="Playback speed, ${state.speed}x">${icon('speed')}<span aria-hidden="true">${state.speed}x</span></button>
    <button class="np-opt${on ? ' is-on' : ''}" data-action="pick-sleep" data-key="np-sleep" aria-haspopup="dialog" aria-label="Sleep timer, ${esc(sleepText())}">${icon('moon')}<span aria-hidden="true">${esc(sleep)}</span></button>
  </span>`;
}

function upNext() {
  const q = player.queue;
  const rest = q.list.slice(q.pos + 1, q.pos + 4);
  return `<section class="np-card"><div class="section-row"><h3 class="section-h">Up next</h3><button class="link" data-action="open-queue" data-key="np-queue-all">Full queue</button></div>
    ${rest.length ? `<ol class="rows">${rest.map((id, j) => {
      const r = getTrack(id);
      const i = q.pos + 1 + j;
      return r ? `<li class="row"><button class="row-main" data-action="queue-jump" data-index="${i}" data-key="np-up-${i}" aria-label="Play ${esc(r.title)} now"><span class="row-art" aria-hidden="true">${trackArt(r, true)}</span><span class="row-text"><span class="row-title">${esc(r.title)}</span><span class="row-sub">${esc(r.artist)}</span></span><span class="row-dur">${durText(r)}</span></button></li>` : '';
    }).join('')}</ol>` : `<p class="muted np-none">${state.autoRadio && hasRadio(currentTrack()) ? 'Similar tracks play after this one.' : 'Playback stops after this track.'}</p>`}
  </section>`;
}

function moreLike(t) {
  const key = 'radio:' + t.id;
  return `<section class="np-card"><div class="section-row"><h3 class="section-h">More like this</h3><button class="link" data-action="radio" data-id="${esc(t.id)}" data-key="np-radio">Start radio</button></div>
    ${remoteBlock(key, (ids) => {
      // Skip what is already queued (after Start radio the two lists would repeat each other).
      const fresh = ids.filter((id) => !player.queue.list.includes(id)).slice(0, 5);
      return fresh.length ? trackRows(fresh, 'ids:' + fresh.join(','), { art: true }) : '<p class="muted np-none">Everything similar is already in your queue.</p>';
    }, { none: ['No similar tracks', `${hostOf(key)} has nothing close to this one right now.`] })}
  </section>`;
}

function aboutArtist(id) {
  ensure('user:' + id);
  const a = peek('user:' + id)?.value;
  if (!a) return '';
  return `<section class="np-card"><h3 class="section-h">About the artist</h3>
    <a class="artist-row" href="#/artist/${esc(a.id)}" data-action="close-dialog"><span class="round artist-row-art">${artistArt(a)}</span><span class="row-text"><span class="row-title">${esc(a.name)}</span><span class="row-sub">${a.followers ? `${fmtCount(a.followers)} followers` : 'Artist'}</span></span>${icon('back', 'chev')}</a>
    ${a.bio ? `<p class="muted np-bio">${esc(a.bio.length > 180 ? a.bio.slice(0, 180).trimEnd() + '…' : a.bio)}</p>` : ''}
  </section>`;
}

export function statusText() {
  if (player.status === 'loading') return 'Preparing track';
  if (player.status === 'error') return 'Could not play this track. Press play to try again.';
  return '';
}

// S06 Queue body
export function queueView() {
  const t = currentTrack();
  if (!t) return empty('The queue is empty', 'Play a list, or choose Add to queue from any track menu.');
  const q = player.queue;
  const rest = q.list.slice(q.pos + 1);
  return `
  <h3 class="section-h">Now playing</h3>
  <ol class="rows"><li class="row is-current"><span class="row-main static"><span class="row-num" aria-hidden="true"><span class="now-glyph"><i></i><i></i><i></i></span></span><span class="row-text"><span class="row-title">${esc(t.title)}</span><span class="row-sub">${esc(t.artist)}</span></span></span></li></ol>
  <div class="queue-head"><h3 class="section-h">Up next</h3>${rest.length ? '<button class="btn btn-quiet" data-action="queue-clear" data-key="q-clear">Clear</button>' : ''}</div>
  ${rest.length ? `<ol class="rows">${rest.map((id, j) => {
    const i = q.pos + 1 + j;
    const r = getTrack(id);
    return `<li class="row">${grip('queue', i, r.title)}<button class="row-main" data-action="queue-jump" data-index="${i}" data-key="q-row-${i}" aria-label="Play ${esc(r.title)} now"><span class="row-num" aria-hidden="true">${j + 1}</span><span class="row-text"><span class="row-title">${esc(r.title)}</span><span class="row-sub">${esc(r.artist)}</span></span><span class="row-dur">${durText(r)}</span></button><button class="icon-btn" data-action="queue-remove" data-index="${i}" data-key="q-rm-${i}" aria-label="Remove ${esc(r.title)} from queue">${icon('close')}</button></li>`;
  }).join('')}</ol>` : empty('Nothing next', q.repeat === 'all' ? 'Repeat is on, so the list starts again.' : 'Playback stops after this track.')}`;
}
