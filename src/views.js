import { collections, getCollection, featuredCollection, allGenTracks, MOODS } from './catalog.js';
import { cover, plainCover } from './covers.js';
import { icon } from './icons.js';
import { esc, clock, minutes, plural, greeting, hexTint } from './format.js';
import { state, getTrack, getPlaylist, isLiked, isOffline, isSaved, listIds, totalDuration } from './store.js';
import { currentTrack, player } from './player.js';
import { GENRES, peek, load, artUrl } from './audius.js';
import { offlineArt } from './files.js';
import { jamendoOn } from './jamendo.js';
import { iaItems } from './freemusic.js';

// Streamed from the internet, as opposed to generated or on this device.
const SOURCE = { audius: 'Audius', jamendo: 'Jamendo', openverse: 'Openverse', archive: 'Internet Archive', radio: 'Radio Browser' };
export const isRemote = (t) => !!SOURCE[t?.source];
// Openverse names the site it found the track on, and links there.
export const sourceName = (t) => t?.via || SOURCE[t?.source] || '';
// Sources that can find similar tracks, for radio and "More like this".
export const hasRadio = (t) => ['audius', 'jamendo', 'openverse'].includes(t?.source);
// The tint is sampled from the artwork, which needs CORS; Internet Archive and radio images do not allow it.
export const tintable = (t) => isRemote(t) && t.source !== 'archive' && t.source !== 'radio';
const durText = (t) => (t.live ? 'Live' : t.duration ? clock(t.duration) : '');

// The most played radio stations in the phone's region.
export const RADIO_TOP = 'rb-top:' + (navigator.language.split('-')[1] || '').toUpperCase();

const likedGlyph = '<path d="M50 66 36 52.6a8.8 8.8 0 0 1 14-11.3 8.8 8.8 0 0 1 14 11.3Z" fill="#ffffff"/>';
const downloadGlyph = '<path d="M45 34h10v16h8L50 64 37 50h8Z" fill="#ffffff"/>';
const fileGlyph = '<path d="M44 36h14l6 6v22H44Z" fill="#ffffff" opacity=".9"/>';

// Remote artwork sits on a generated cover, so a failed or slow image still leaves a cover.
// data-mirrors lets main.js retry on another Audius node when this one is down.
function remoteImg(src, mirrors = []) {
  const url = state.artwork ? artUrl(src, mirrors) : '';
  return url ? `<img src="${esc(url)}" data-orig="${esc(src)}" data-mirrors="${esc(mirrors.join(' '))}" alt="" loading="lazy" decoding="async">` : '';
}
const remoteArt = (seed, src, mirrors) => plainCover(seed) + remoteImg(src, mirrors);

export function trackArt(t, small = false) {
  if (t.source === 'gen') return cover('c:' + t.collectionId);
  // A download's saved artwork costs no data, so it shows even with Audius artwork turned off.
  if (t.source === 'audius' && offlineArt.has(t.id)) return plainCover(t.id) + `<img src="${esc(offlineArt.get(t.id))}" alt="" decoding="async">`;
  if (isRemote(t)) return remoteArt(t.id, small ? t.artSmall : t.art, t.mirrors);
  return listCover('imports');
}

// The first flat fill of a generated cover: the tint used behind headers until (or instead of) artwork.
const tintOf = (svg) => hexTint(svg.match(/fill="(#[0-9a-f]{6})"/i)?.[1] || '');
// Header attributes: a fallback tint now, and the artwork for main.js to sample a truer one.
const tintAttrs = (svg, src = '', mirrors = []) => {
  const url = src && state.artwork ? artUrl(src, mirrors) : '';
  return ` style="--tint:${tintOf(svg)}"${url ? ` data-tint-src="${esc(url)}" data-tint-mirrors="${esc(mirrors.join(' '))}"` : ''}`;
};

const REMOTE_TITLES = { trending: 'Trending this week', underground: 'Underground trending', 'jm-popular': 'Popular on Jamendo', [RADIO_TOP]: 'Live radio' };
export const remoteTitle = (key) => REMOTE_TITLES[key] || key.slice(6);

export const listCover = (key) => {
  if (key.startsWith('au:')) {
    const first = getTrack(peek(key.slice(3))?.ids?.[0]);
    return first ? remoteArt(key, first.art) : plainCover(key);
  }
  if (key.startsWith('c:')) return cover(key);
  if (key === 'liked') return plainCover('liked-songs', likedGlyph);
  if (key === 'imports') return plainCover('on-device', fileGlyph);
  if (key === 'downloads') return plainCover('downloads', downloadGlyph);
  return plainCover(key);
};

// Handle for reordering: drag it, tap it for a menu of moves, or press the arrow keys on it.
// Keyed by position, so focus follows the row to its new place.
const grip = (list, i, title) => `<button class="icon-btn grip" data-action="move-menu" data-reorder="${esc(list)}" data-index="${i}" data-key="grip-${esc(list)}-${i}" aria-haspopup="dialog" aria-label="Move ${esc(title)}">${icon('grip')}</button>`;

function trackRows(ids, key, { removable = false, art = !key.startsWith('c:'), reorder = false } = {}) {
  const cur = currentTrack()?.id;
  return `<ol class="rows">${ids.map((id, i) => {
    const t = getTrack(id);
    if (!t) return '';
    const isCur = t.id === cur;
    const liked = isLiked(t.id);
    return `<li class="row${isCur ? ' is-current' : ''}${art ? ' has-art' : ''}">
      <button class="row-main" data-action="play-list" data-list="${esc(key)}" data-index="${i}" data-key="row-${esc(key)}-${esc(t.id)}" aria-label="Play ${esc(t.title)}, ${esc(t.artist)}${isOffline(t.id) ? '. Saved for offline' : ''}"${isCur ? ' aria-current="true"' : ''}>
        <span class="row-num" aria-hidden="true">${isCur ? '<span class="now-glyph"><i></i><i></i><i></i></span>' : i + 1}</span>
        ${art ? `<span class="row-art" aria-hidden="true">${trackArt(t, true)}</span>` : ''}
        <span class="row-text" title="${esc(t.title)}, ${esc(t.artist)}"><span class="row-title">${esc(t.title)}</span><span class="row-sub">${isOffline(t.id) ? `<span class="saved" title="Saved for offline">${icon('saved')}<span class="sr-only">Saved for offline. </span></span>` : ''}${esc(t.artist)}</span></span>
        <span class="row-dur">${durText(t)}</span>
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
const HOSTS = { jm: 'Jamendo', j: 'Jamendo', ov: 'Openverse', o: 'Openverse', ia: 'Internet Archive', rb: 'Radio Browser' };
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
    return empty(`Could not reach ${hostOf(key)}`, 'Check your internet connection and try again. Your own music still works offline.',
      `<button class="btn" data-action="retry" data-list="${esc(key)}" data-key="retry-${esc(key)}">Try again</button>`);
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

const audiusCredit = `<p class="footnote">Trending and genre tracks stream from <a href="https://audius.co" target="_blank" rel="noopener">Audius</a>, an open music platform where artists publish their own music. Musikin is not affiliated with Audius.</p>`;
const freeCredit = `<p class="footnote">More music comes from <a href="https://openverse.org" target="_blank" rel="noopener">Openverse</a> and the <a href="https://archive.org" target="_blank" rel="noopener">Internet Archive</a>, under the licence each track shows on its own page, and live radio from the <a href="https://www.radio-browser.info" target="_blank" rel="noopener">Radio Browser</a> directory. Musikin is not affiliated with any of them.</p>`;
const jamendoCredit = `<p class="footnote">Jamendo tracks stream from <a href="https://www.jamendo.com" target="_blank" rel="noopener">Jamendo</a> under Creative Commons licences, credited to their artists. Musikin is not affiliated with Jamendo.</p>`;

function tile(href, art, title, sub) {
  return `<a class="tile" href="${href}" data-vt="art"><span class="tile-art">${art}</span><span class="tile-title">${esc(title)}</span><span class="tile-sub">${esc(sub)}</span></a>`;
}

// S01 Home
// Online with Audius on, the hero is real music: the week's most played track.
// Offline, or if Audius fails, it falls back to a collection made on this device.
function featureAudius() {
  if (!state.homeAudius || !navigator.onLine) return null;
  ensure('trending');
  const m = peek('trending');
  if (m?.status === 'error') return null;
  const t = getTrack(m?.ids?.[0]);
  if (!t) return `<section class="feature" aria-hidden="true"><span class="feature-art sk"></span><div class="feature-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></section>`;
  return `<section class="feature" aria-labelledby="feat-title">
    <a class="feature-art" href="#/a/trending" tabindex="-1" aria-hidden="true" data-vt="art">${trackArt(t)}</a>
    <div class="feature-text">
      <p class="label">Most played on Audius this week</p>
      <h2 class="title" id="feat-title"><a href="#/a/trending" data-vt="art">${esc(t.title)}</a></h2>
      <p class="muted">${t.artistId ? `<a href="#/artist/${esc(t.artistId)}">${esc(t.artist)}</a>` : esc(t.artist)}</p>
      <div class="actions">
        <button class="play-btn" data-action="play-list" data-list="au:trending" data-index="0" data-key="feat-play" aria-label="Play ${esc(t.title)}">${icon('play')}</button>
        <button class="btn" data-action="radio" data-id="${esc(t.id)}" data-key="feat-radio">${icon('radio')}Start radio</button>
      </div>
    </div>
  </section>`;
}

export function home() {
  const f = featuredCollection();
  const recent = listIds('recent').slice(0, 6);
  const pls = state.playlists;
  return `
  <header class="page-head"><h1 class="display"><span class="sr-only">Home. </span>${greeting()}</h1></header>
  ${featureAudius() ?? `<section class="feature" aria-labelledby="feat-title">
    <a class="feature-art" href="#/c/${f.id}" tabindex="-1" aria-hidden="true">${cover('c:' + f.id)}</a>
    <div class="feature-text">
      <p class="label">Today's pick</p>
      <h2 class="title" id="feat-title"><a href="#/c/${f.id}">${esc(f.title)}</a></h2>
      <p class="muted">${esc(f.blurb)}</p>
      <div class="actions">
        <button class="play-btn" data-action="play-list" data-list="c:${f.id}" data-index="0" data-key="feat-play" aria-label="Play ${esc(f.title)}">${icon('play')}</button>
        <button class="btn" data-action="shuffle-list" data-list="c:${f.id}" data-key="feat-shuffle">${icon('shuffle')}Shuffle</button>
      </div>
    </div>
  </section>`}
  <section class="section" aria-labelledby="recent-h">
    <h2 class="section-h" id="recent-h">Jump back in</h2>
    ${recent.length
      ? `<div class="recent">${recent.map((id, i) => {
        const t = getTrack(id);
        return `<button class="recent-item" data-action="play-list" data-list="recent" data-index="${i}" data-key="recent-${esc(id)}"><span class="recent-art">${trackArt(t, true)}</span><span class="recent-text" title="${esc(t.title)}, ${esc(t.artist)}"><span class="row-title">${esc(t.title)}</span><span class="row-sub">${esc(t.artist)}</span></span></button>`;
      }).join('')}</div>`
      : empty('Nothing played yet', 'Tracks you play show up here, so you can pick up where you left off.')}
  </section>
  ${state.homeAudius ? homeAudius() : ''}
  <section class="section" aria-labelledby="coll-h">
    <h2 class="section-h" id="coll-h">Collections</h2>
    <div class="shelf">${collections.map((c) => tile(`#/c/${c.id}`, cover('c:' + c.id), c.title, c.mood)).join('')}</div>
  </section>
  ${pls.length ? `<section class="section" aria-labelledby="pl-h">
    <h2 class="section-h" id="pl-h">Your playlists</h2>
    <div class="shelf">${pls.map((p) => tile(`#/p/${p.id}`, listCover('p:' + p.id), p.name, plural(p.trackIds.length, 'track'))).join('')}</div>
  </section>` : ''}
  <p class="footnote">Tracks in the collections are generated on this device, so they play without internet.</p>
  ${audiusCredit}
  ${jamendoOn && state.homeAudius ? jamendoCredit : ''}
  ${state.homeAudius ? freeCredit : ''}`;
}

// The latest liked Audius track seeds "Because you liked".
function likedSeed() {
  return state.liked.map(getTrack).find((t) => hasRadio(t) && (t.source !== 'audius' || t.genre || t.artistId));
}

function homeAudius() {
  const seed = likedSeed();
  return `<section class="section" aria-labelledby="trend-h">
    <div class="section-row"><h2 class="section-h" id="trend-h">Trending on Audius</h2><a class="link" href="#/a/trending">Show all</a></div>
    ${remoteBlock('trending', (ids) => trackRows(ids.slice(0, 6), 'au:trending'))}
  </section>
  ${seed ? `<section class="section" aria-labelledby="because-h">
    <h2 class="section-h" id="because-h">Because you liked ${esc(seed.title)}</h2>
    ${remoteBlock('radio:' + seed.id, (ids) => trackRows(ids.slice(0, 5), 'au:radio:' + seed.id), { none: null })}
  </section>` : ''}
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
    <label class="sr-only" for="q">Search tracks, collections and playlists</label>
    ${icon('search', 'search-icon')}
    <input id="q" name="q" type="search" autocomplete="off" placeholder="Track, collection or mood" value="${esc(query)}" data-key="search-input">
  </form>
  <div id="results">${searchResults(query, tab)}</div>`;
}

// Groove rings on mood tiles echo the logo; decoration only, text sits on the flat part.
const moodRings = '<svg class="mood-rings" viewBox="0 0 100 100" aria-hidden="true"><circle cx="100" cy="100" r="30"/><circle cx="100" cy="100" r="52"/><circle cx="100" cy="100" r="74"/></svg>';

export const SEARCH_TABS = [['tracks', 'Tracks'], ['artists', 'Artists'], ['sets', 'Playlists']];
export const searchKey = (tab, q) => ({ tracks: 'search:', artists: 'find-artists:', sets: 'find-sets:' }[tab] + q);

function audiusResults(q, tab) {
  const key = searchKey(tab, q);
  const body = tab === 'artists'
    ? remoteBlock(key, (list) => `<div class="shelf grid-artists">${list.map(artistCard).join('')}</div>`, { auto: false, kind: 'artists', none: ['No artists found on Audius', 'Check the spelling, or try a shorter name.'] })
    : tab === 'sets'
      ? remoteBlock(key, (list) => `<div class="shelf">${list.map(setTile).join('')}</div>`, { auto: false, kind: 'tiles', none: ['No playlists found on Audius', 'Try a mood or genre, like chill or jazz.'] })
      : remoteBlock(key, (ids) => trackRows(ids, 'au:' + key), { auto: false });
  return `<div class="section-row section-gap"><h2 class="section-h">From Audius</h2></div>
    <div class="tabs-inline" role="tablist" aria-label="Audius results">${SEARCH_TABS.map(([v, l]) => `<button role="tab" class="chip" data-action="search-tab" data-tab="${v}" data-key="stab-${v}" aria-selected="${tab === v}" aria-controls="audius-panel" tabindex="${tab === v ? 0 : -1}">${l}</button>`).join('')}</div>
    <div id="audius-panel" role="tabpanel">${body}</div>`;
}

// The other sources, searched for the same words. main.js loads them with Audius, after a pause in typing.
export const moreSearchKeys = (q) => [jamendoOn && 'jm-search:' + q, 'ov-search:' + q, 'ia-search:' + q, 'rb-search:' + q].filter(Boolean);

function archiveTile(item) {
  return `<a class="tile" href="#/ia/${encodeURIComponent(item.id)}" data-vt="art"><span class="tile-art">${remoteArt('ia:' + item.id, item.art, [])}</span><span class="tile-title">${esc(item.title)}</span><span class="tile-sub">${esc(item.creator || 'Internet Archive')}</span></a>`;
}

function moreResults(q) {
  const rows = (key, none) => remoteBlock(key, (ids) => trackRows(ids, 'au:' + key), { auto: false, none });
  const part = (title, body) => `<h2 class="section-h section-gap">${title}</h2>${body}`;
  return (jamendoOn ? part('From Jamendo', rows('jm-search:' + q, ['No tracks found on Jamendo', 'Try a mood or genre, like piano or chill.'])) : '')
    + part('From Openverse', rows('ov-search:' + q, ['No tracks found on Openverse', 'Try a mood or an instrument, like piano.']))
    + part('Albums and concerts on the Internet Archive', remoteBlock('ia-search:' + q, (list) => scroller('Internet Archive results', list.map(archiveTile)), { auto: false, kind: 'tiles', none: ['Nothing found on the Internet Archive', 'Try an artist, a genre or a year.'] }))
    + part('Radio stations', rows('rb-search:' + q, ['No stations found', 'Try a station name, a city or a genre.']))
    + freeCredit;
}

export function searchResults(query, tab = 'tracks') {
  const q = query.trim().toLowerCase();
  if (!q) {
    const recent = state.recentSearches.length ? `<div class="section-row"><h2 class="section-h">Recent searches</h2><button class="link" data-action="clear-searches" data-key="clear-searches">Clear</button></div>
    <div class="chips recent-q">${state.recentSearches.map((t, i) => `<button class="chip" data-action="search-again" data-q="${esc(t)}" data-key="recent-q-${i}">${icon('search')}${esc(t)}</button>`).join('')}</div>` : '';
    return `${recent}<h2 class="section-h${recent ? ' section-gap' : ''}">Browse by mood</h2>
    <div class="moods">${MOODS.map((m, i) => `<button class="mood mood-${i}" data-action="mood" data-mood="${esc(m)}" data-key="mood-${i}">${moodRings}<span>${esc(m)}</span></button>`).join('')}</div>
    <h2 class="section-h section-gap">Genres on Audius</h2>
    <div class="genres">${GENRES.map((g) => `<a class="genre" href="#/a/${encodeURIComponent('genre:' + g)}">${esc(g)}</a>`).join('')}<a class="genre genre-alt" href="#/a/underground">Underground trending</a>${jamendoOn ? '<a class="genre genre-alt" href="#/a/jm-popular">Popular on Jamendo</a>' : ''}<a class="genre genre-alt" href="#/a/${encodeURIComponent(RADIO_TOP)}">Live radio</a></div>`;
  }
  const remote = q.length < 2 ? '' : audiusResults(q, tab) + moreResults(q);
  const match = (s) => s.toLowerCase().includes(q);
  const tracks = [...allGenTracks(), ...state.imports.map((f) => getTrack(f.id))]
    .filter((t) => match(t.title) || match(t.artist) || (t.recipe && (match(t.recipe.title) || match(t.recipe.mood))))
    .map((t) => t.id);
  const colls = collections.filter((c) => match(c.title) || match(c.mood) || match(c.blurb));
  const pls = state.playlists.filter((p) => match(p.name));
  if (!tracks.length && !colls.length && !pls.length) {
    // With Audius results below, one quiet line is enough; on its own it gets the full empty state.
    return remote ? `<p class="muted">Nothing in your collections or files matches "${esc(query.trim())}".</p>${remote}`
      : `<h2 class="section-h">In Musikin</h2>${empty(`Nothing in Musikin for "${esc(query.trim())}"`, 'Try a mood like Calm or Night, or a collection name.')}`;
  }
  return `
    ${colls.length || pls.length ? `<h2 class="section-h">Collections and playlists</h2>
    <div class="shelf">${colls.map((c) => tile(`#/c/${c.id}`, cover('c:' + c.id), c.title, c.mood)).join('')}${pls.map((p) => tile(`#/p/${p.id}`, listCover('p:' + p.id), p.name, 'Playlist')).join('')}</div>` : ''}
    ${tracks.length ? `<h2 class="section-h">Tracks</h2>${trackRows(tracks.slice(0, 40), 'ids:' + tracks.slice(0, 40).join(','))}` : ''}
    ${remote}`;
}

// S03 Library
// Playlists, saved Audius sets and artists, in the order the user picked.
// Items saved before dates were kept count as oldest; sort is stable, so they keep their order.
export const LIB_SORTS = [['recent', 'Recently added'], ['az', 'A to Z'], ['type', 'By type']];
function sortedLibrary() {
  const all = [
    ...state.playlists.map((p) => ({ type: 0, name: p.name, when: p.createdAt || 0, args: [`#/p/${p.id}`, listCover('p:' + p.id), p.name, `Playlist, ${plural(p.trackIds.length, 'track')}`] })),
    ...state.savedSets.map((p) => ({ type: 1, name: p.name, when: p.savedAt || 0, args: [`#/ap/${esc(p.id)}`, setArt(p), p.name, `${setKind(p)} on Audius${p.owner ? `, ${p.owner}` : ''}`] })),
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
    ${sortedLibrary().map((x) => item(...x.args)).join('')}
  </ul>
  ${state.playlists.length ? '' : empty('No playlists yet', 'Make one here, or use the More button on any track and choose Add to playlist.')}`;
}

function detailHead({ key, kind, title, sub, extra = '', art = listCover(key), tintSrc = '', tintMirrors = [] }) {
  const ids = listIds(key);
  const meta = [plural(ids.length, 'track'), ids.length ? minutes(totalDuration(ids)) : ''].filter(Boolean).join(', ');
  return `
  <header class="detail-head tinted"${tintAttrs(art, tintSrc, tintMirrors)}>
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
export function collection(id) {
  const c = getCollection(id);
  if (!c) return notFound('This collection does not exist.');
  return detailHead({ key: 'c:' + id, kind: `Collection, ${c.mood}`, title: c.title, sub: c.blurb }) + trackRows(listIds('c:' + id), 'c:' + id);
}

export function playlist(id, reordering = false) {
  const p = getPlaylist(id);
  if (!p) return notFound('This playlist was deleted or never existed.');
  const key = 'p:' + id;
  const ids = listIds(key);
  const order = ids.length > 1 ? `<button class="btn${reordering ? ' is-on' : ''}" data-action="reorder" data-id="${p.id}" data-key="pl-order" aria-pressed="${reordering}">${icon(reordering ? 'check' : 'grip')}${reordering ? 'Done' : 'Edit order'}</button>` : '';
  const extra = reordering ? order : `${order}<button class="btn" data-action="rename-playlist" data-id="${p.id}" data-key="pl-rename">${icon('edit')}Rename</button>
    <button class="btn btn-quiet" data-action="delete-playlist" data-id="${p.id}" data-key="pl-delete">${icon('trash')}Delete</button>`;
  return detailHead({ key, kind: 'Playlist', title: p.name, extra })
    + (ids.length ? trackRows(ids, key, { removable: true, reorder: reordering }) : empty('This playlist is empty', 'Open any collection, press the More button on a track and choose Add to playlist.', '<a class="btn" href="#/">Browse collections</a>'));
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

// S12 Downloads
export function downloads() {
  const ids = listIds('downloads');
  return detailHead({ key: 'downloads', kind: 'Plays offline', title: 'Downloads', sub: 'Audius tracks you saved. Only tracks whose artist allows downloads can be saved.' })
    + (ids.length ? trackRows(ids, 'downloads') : empty('No downloads yet', 'On an Audius track, open the More menu and choose Save for offline. Tracks whose artist does not allow downloads cannot be saved.', '<a class="btn" href="#/a/trending">Browse trending</a>'));
}

// S11 Audius list (trending or a genre)
export function remoteList(key) {
  if (!REMOTE_TITLES[key] && !(key.startsWith('genre:') && GENRES.includes(key.slice(6)))) return notFound();
  if (key === 'jm-popular' && !jamendoOn) return notFound();
  if (key.startsWith('rb-top:') && key !== RADIO_TOP) return notFound();
  ensure(key);
  const first = getTrack(peek(key)?.ids?.[0]);
  const subs = { trending: 'The most played tracks on Audius this week.', underground: 'Rising tracks from artists with smaller followings.', 'jm-popular': 'The most popular Creative Commons tracks on Jamendo this week.', [RADIO_TOP]: 'The most played stations in your region, live.' };
  return detailHead({ key: 'au:' + key, kind: `On ${hostOf(key)}`, title: remoteTitle(key), sub: subs[key] || 'Popular this month in this genre.', tintSrc: tintable(first) ? first.art : '', tintMirrors: first?.mirrors })
    + remoteBlock(key, (ids) => trackRows(ids, 'au:' + key))
    + (key.startsWith('jm-') ? jamendoCredit : key.startsWith('rb-') ? freeCredit : audiusCredit);
}

// An Internet Archive item: an album, a concert or a record, with its MP3 files as tracks.
export function archiveItem(id) {
  ensure('ia:' + id);
  const item = iaItems.get(id);
  if (!item) {
    if (peek('ia:' + id)?.status === 'error') return `<header class="page-head"><h1 class="display">Internet Archive</h1></header>${empty('Could not load this item', 'Check your internet connection and try again.', retryBtn('ia:' + id))}`;
    return `<header class="detail-head"><span class="detail-art sk"></span><div class="detail-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></header>${skeleton('rows', 5, 'Internet Archive')}`;
  }
  const key = 'au:ia:' + id;
  const link = `<a class="icon-btn" href="${esc(item.url)}" target="_blank" rel="noopener" aria-label="Open on the Internet Archive" title="Open on the Internet Archive">${icon('external')}</a>`;
  return detailHead({ key, kind: 'On the Internet Archive', title: item.title, sub: item.creator, art: remoteArt('ia:' + id, item.art, []), extra: link })
    + remoteBlock('ia:' + id, (ids) => trackRows(ids, key), { none: ['Nothing to play here', 'This item has no MP3 files.'] })
    + freeCredit;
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
    if (u?.status === 'error') return `<header class="page-head"><h1 class="display">Artist</h1></header>${empty('Could not load this artist', 'Check your internet connection and try again.', retryBtn('user:' + id))}`;
    return `<header class="artist-head"><span class="artist-avatar sk"></span><div class="artist-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></header>${skeleton('rows')}`;
  }
  const key = 'au:artist:' + id;
  const ids = listIds(key);
  const banner = state.artwork ? artUrl(a.banner, a.bannerMirrors) : '';
  const small = state.artwork && a.bannerSmall ? artUrl(a.bannerSmall, a.bannerMirrors) : '';
  return `
  <header class="artist-head tinted"${tintAttrs(plainCover('artist:' + a.id), a.avatar, a.avatarMirrors)}>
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
  ${audiusCredit}`;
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
    if (m?.status === 'error') return `<header class="page-head"><h1 class="display">Playlist</h1></header>${empty('Could not load this playlist', 'Check your internet connection and try again.', retryBtn('set:' + id))}`;
    return `<header class="detail-head"><span class="detail-art sk"></span><div class="detail-text"><span class="sk sk-line"></span><span class="sk sk-title"></span></div></header>${skeleton('rows')}`;
  }
  const key = 'au:pl:' + id;
  const by = p.ownerId ? `<a href="#/artist/${esc(p.ownerId)}">${esc(p.owner)}</a>` : esc(p.owner);
  return detailHead({
    key, kind: `${setKind(p)} on Audius`, title: p.name, art: setArt(p), tintSrc: p.art, tintMirrors: p.mirrors,
    extra: saveBtn('set', p.id, isSaved('set', p.id)) + audiusLink(p.url),
  }).replace('<p class="muted">', `<p class="detail-by">${p.owner ? `By ${by}` : ''}</p><p class="muted">`)
    + remoteBlock('pl:' + id, (ids) => trackRows(ids, key), { none: ['Nothing to play here', 'The tracks in this playlist are private, removed, or need an Audius account.'] })
    + (p.count > listIds(key).length && peek('pl:' + id)?.status === 'ready' ? `<p class="footnote">${p.count - listIds(key).length} of ${p.count} tracks are not available to stream outside Audius.</p>` : '')
    + audiusCredit;
}

// S09 Settings
const SPEEDS = [0.75, 1, 1.25, 1.5];
const SLEEPS = [[0, 'Off'], [15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], ['end', 'End of this track']];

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
  `<button class="set-row set-action${danger ? ' is-danger' : ''}" data-action="${action}" data-key="set-${action}"${disabled ? ' disabled' : ''}>${setText(label, desc)}${icon('chevron', 'set-chev')}</button>`;
// A group: a small accent title, its rows, then a note under them when it needs one.
const group = (id, body, note = '') => `<section class="set" aria-labelledby="set-${id}-h">
    <h2 class="set-h" id="set-${id}-h">${SET_GROUPS[id]}</h2>
    <div class="set-list">${body}</div>${note ? `<p class="set-note">${note}</p>` : ''}
  </section>`;

export function settings({ email, since }) {
  const opt = (v, label) => `<label class="radio"><input type="radio" name="theme" value="${v}" data-key="theme-${v}"${state.theme === v ? ' checked' : ''}><span>${label}</span></label>`;
  const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;
  const fileBytes = state.imports.reduce((n, f) => n + (f.size || 0), 0);
  const dl = Object.values(state.offline);
  const sleepVal = player.sleepEnd ? 'end' : player.sleepAt ? 'on' : '0';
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
    <div class="set-row set-row-wrap">${setText('Theme')}<fieldset class="radios"><legend class="sr-only">Theme</legend>${opt('system', 'Phone')}${opt('light', 'Light')}${opt('dark', 'Dark')}</fieldset></div>
    ${sw('reduceMotion', 'Reduce motion', 'Also follows your phone setting.')}
    ${sw('haptics', 'Vibrate on taps', 'On like, long-press and moving a track.')}`)}

  ${group('play', `
    ${fieldRow('Playback speed', '', `<select data-setting="speed" data-key="set-speed">${SPEEDS.map((v) => `<option value="${v}"${state.speed === v ? ' selected' : ''}>${v}x</option>`).join('')}</select>`)}
    <label class="set-row">${setText('Sleep timer', `<span data-sleep-text>${sleepText()}</span>`)}<select data-setting="sleep" data-key="set-sleep">${SLEEPS.map(([v, l]) => `<option value="${v}"${String(v) === sleepVal ? ' selected' : ''}>${l}</option>`).join('')}${sleepVal === 'on' ? '<option value="on" selected hidden>Running</option>' : ''}</select></label>
    ${fieldRow('Volume', 'On top of the phone volume.', `<input type="range" min="0" max="1" step="0.05" value="${state.volume}" data-volume data-key="set-volume" aria-label="Volume">`)}
    ${sw('autoRadio', 'Keep playing similar tracks', 'When an Audius list ends.')}`)}

  ${group('net', `
    ${sw('homeAudius', 'Show online music on Home', 'Trending tracks, playlists and live radio.')}
    ${sw('artwork', 'Load online artwork', 'Turn off to save mobile data.')}`,
  'Downloads, your own files and the generated collections play without internet.')}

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
    <div class="set-row">${setText('Version', 'Musikin 0.5.1 for Android')}</div>
    <a class="set-row set-action" href="https://audius.co" target="_blank" rel="noopener">${setText('Music from Audius', 'Artists publish their own music there. Musikin is not affiliated with Audius.')}${icon('external', 'set-chev')}</a>
    ${jamendoOn ? `<a class="set-row set-action" href="https://www.jamendo.com" target="_blank" rel="noopener">${setText('Music from Jamendo', 'Creative Commons music, credited to its artists. Musikin is not affiliated with Jamendo.')}${icon('external', 'set-chev')}</a>` : ''}
    <a class="set-row set-action" href="https://openverse.org" target="_blank" rel="noopener">${setText('Music from Openverse', 'Openly licensed music found across the web. Each track links to its source.')}${icon('external', 'set-chev')}</a>
    <a class="set-row set-action" href="https://archive.org" target="_blank" rel="noopener">${setText('Music from the Internet Archive', 'Netlabel albums, live concerts and old records from its open collections.')}${icon('external', 'set-chev')}</a>
    <a class="set-row set-action" href="https://www.radio-browser.info" target="_blank" rel="noopener">${setText('Radio from Radio Browser', 'A community directory of internet radio stations.')}${icon('external', 'set-chev')}</a>
    <div class="set-row">${setText('Collections', 'Made by a small synthesiser in the app, on this phone.')}</div>
    <div class="set-row">${setText('Type', 'Fraunces and Hanken Grotesk, open licence.')}</div>`)}

  </div>`;
}

export function notFound(msg = 'There is nothing at this address.') {
  return `<header class="page-head"><h1 class="display">Not found</h1></header>${empty(msg, 'Head back to your library or home.', '<a class="btn" href="#/library">Open library</a>')}`;
}

// S05 Now playing body: the player, then what comes next and where it came from.
export function nowPlaying() {
  const t = currentTrack();
  if (!t) return empty('Nothing is playing', 'Pick a track from any list to start.');
  const q = player.queue;
  const liked = isLiked(t.id);
  const artistLink = t.artistId ? `<a href="#/artist/${esc(t.artistId)}" data-action="close-dialog">${esc(t.artist)}</a>` : esc(t.artist);
  const sub = t.collectionId ? `<a href="#/c/${t.collectionId}" data-action="close-dialog">${esc(getCollection(t.collectionId).title)}</a>`
    : isRemote(t) ? `${artistLink}<span aria-hidden="true"> · </span><a href="${esc(t.url)}" target="_blank" rel="noopener">on ${sourceName(t)}</a>`
    : esc(t.artist);
  return `
  <div class="np-main">
    <div class="np-art">${trackArt(t)}</div>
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
  const sleepVal = player.sleepEnd ? 'end' : player.sleepAt ? 'on' : '0';
  const short = { 0: 'Off', 15: '15 min', 30: '30 min', 45: '45 min', 60: '1 hour', end: 'End of track' };
  return `<span class="np-opts">
    <label class="np-opt" title="Playback speed">${icon('speed')}<span class="sr-only">Playback speed</span><select data-setting="speed" data-key="np-speed">${SPEEDS.map((v) => `<option value="${v}"${state.speed === v ? ' selected' : ''}>${v}x</option>`).join('')}</select></label>
    <label class="np-opt${sleepVal !== '0' ? ' is-on' : ''}" title="Sleep timer">${icon('moon')}<span class="sr-only">Sleep timer</span><select data-setting="sleep" data-key="np-sleep">${SLEEPS.map(([v]) => `<option value="${v}"${String(v) === sleepVal ? ' selected' : ''}>${short[v]}</option>`).join('')}${sleepVal === 'on' ? `<option value="on" selected hidden>${esc(sleepText().replace('Stops at ', 'Until '))}</option>` : ''}</select></label>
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
  <div class="queue-head"><h3 class="section-h">Next up</h3>${rest.length ? '<button class="btn btn-quiet" data-action="queue-clear" data-key="q-clear">Clear</button>' : ''}</div>
  ${rest.length ? `<ol class="rows">${rest.map((id, j) => {
    const i = q.pos + 1 + j;
    const r = getTrack(id);
    return `<li class="row">${grip('queue', i, r.title)}<button class="row-main" data-action="queue-jump" data-index="${i}" data-key="q-row-${i}" aria-label="Play ${esc(r.title)} now"><span class="row-num" aria-hidden="true">${j + 1}</span><span class="row-text"><span class="row-title">${esc(r.title)}</span><span class="row-sub">${esc(r.artist)}</span></span><span class="row-dur">${durText(r)}</span></button><button class="icon-btn" data-action="queue-remove" data-index="${i}" data-key="q-rm-${i}" aria-label="Remove ${esc(r.title)} from queue">${icon('close')}</button></li>`;
  }).join('')}</ol>` : empty('Nothing next', q.repeat === 'all' ? 'Repeat is on, so the list starts again.' : 'Playback stops after this track.')}`;
}
