// Free sources that need no key:
// - Openverse: Creative Commons music gathered from Jamendo, Freesound, Wikimedia Commons and others.
// - Internet Archive: only curated collections whose music may be shared (netlabels, the Live Music
//   Archive, the Great 78 Project). Open uploads are left out because many are not the uploader's to share.
// - Radio Browser: a community directory of internet radio stations (live streams, https only).
// Everything streams. Musikin credits the creator and links each track to its source page.
// - Apple Music charts: only the names of the most played songs in a country. Nothing of Apple's
//   plays in Musikin; a chart song opens a search for covers and versions.

import { CapacitorHttp } from '@capacitor/core';

const enc = encodeURIComponent;
async function json(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
// Android blocks plain http, so only https links are kept.
const https = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : '');
const first = (x) => (Array.isArray(x) ? x[0] : x) || '';

// ---------- Openverse ----------
const OV = 'https://api.openverse.org/v1/audio';
const PROVIDERS = { jamendo: 'Jamendo', freesound: 'Freesound', wikimedia_audio: 'Wikimedia Commons', ccmixter: 'ccMixter' };

export function normOpenverse(a) {
  const art = https(a.thumbnail);
  return {
    id: `o:${a.id}`,
    title: a.title || 'Untitled',
    artist: a.creator || 'Unknown artist',
    artistId: '',
    duration: Math.round((a.duration || 0) / 1000), // Openverse gives milliseconds
    source: 'openverse',
    via: PROVIDERS[a.source] || 'Openverse',
    genre: '',
    art,
    artSmall: art,
    mirrors: [],
    stream: https(a.url),
    url: https(a.foreign_landing_url) || https(a.detail_url),
    license: https(a.license_url),
    downloadable: false,
  };
}
const music = (d) => (d.results || []).filter((a) => !a.category || a.category === 'music').map(normOpenverse).filter((t) => t.stream);
export const openverseSearch = (q) => json(`${OV}/?q=${enc(q)}&category=music&page_size=20`).then(music);
export const openverseRelated = (id) => json(`${OV}/${enc(id)}/related/`).then(music);

// ---------- Internet Archive ----------
const IA = 'https://archive.org';
const IA_SCOPE = 'mediatype:audio AND collection:(netlabels OR etree OR georgeblood)';
export const iaItems = new Map(); // identifier -> album-like item, for the item page header

function normItem(identifier, title, creator) {
  return {
    id: identifier,
    title: first(title) || identifier,
    creator: first(creator),
    art: `${IA}/services/img/${enc(identifier)}`,
    url: `${IA}/details/${enc(identifier)}`,
  };
}

// Items (albums, concerts, records), most downloaded first. Search words are reduced to letters and digits,
// so they cannot change the query.
export async function archiveSearch(q, { rows = 18, sort = 'downloads desc' } = {}) {
  const words = (q || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim();
  const query = words ? `(${words}) AND ${IA_SCOPE}` : IA_SCOPE;
  const d = await json(`${IA}/advancedsearch.php?q=${enc(query)}&fl[]=identifier&fl[]=title&fl[]=creator&rows=${rows}&output=json&sort[]=${enc(sort)}`);
  return (d.response?.docs || []).map((x) => {
    const item = normItem(x.identifier, x.title, x.creator);
    iaItems.set(item.id, item);
    return item;
  });
}

// "245.3" (seconds) or "4:05" / "1:02:03".
export function parseLength(s) {
  if (!s) return 0;
  const parts = String(s).split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return Math.round(parts.reduce((total, n) => total * 60 + n, 0));
}

// The MP3 files of one item, as tracks. Items often hold the same tracks twice (VBR and 64 kbps): VBR wins.
export async function archiveTracks(identifier) {
  const m = await json(`${IA}/metadata/${enc(identifier)}`);
  const meta = m.metadata || {};
  const item = normItem(identifier, meta.title, meta.creator);
  iaItems.set(identifier, item);
  const mp3 = (m.files || []).filter((f) => /mp3/i.test(f.format || '') && /\.mp3$/i.test(f.name || ''));
  const vbr = mp3.filter((f) => /vbr/i.test(f.format));
  const files = (vbr.length ? vbr : mp3)
    .sort((a, b) => (parseInt(a.track, 10) || 0) - (parseInt(b.track, 10) || 0) || a.name.localeCompare(b.name))
    .slice(0, 200);
  return files.map((f, n) => ({
    id: `i:${identifier}~${n}`,
    title: first(f.title) || f.name.replace(/^.*\//, '').replace(/\.mp3$/i, ''),
    artist: first(f.creator) || item.creator || 'Internet Archive',
    artistId: '',
    duration: parseLength(f.length),
    source: 'archive',
    via: 'Internet Archive',
    genre: '',
    art: item.art,
    artSmall: item.art,
    mirrors: [],
    stream: `${IA}/download/${enc(identifier)}/${f.name.split('/').map(enc).join('/')}`,
    url: item.url,
    downloadable: false,
  }));
}

// ---------- Radio Browser ----------
// Several mirrors run the same directory; the next one is tried when one is down.
const RB = ['https://de1.api.radio-browser.info', 'https://nl1.api.radio-browser.info', 'https://at1.api.radio-browser.info'];
async function rb(path) {
  let last;
  for (const host of RB) {
    try { return await json(host + path); } catch (err) { last = err; }
  }
  throw last;
}

// "ID" -> "Indonesia"; an unknown code stays as it is.
const regionName = (cc) => { try { return cc ? new Intl.DisplayNames(['en'], { type: 'region' }).of(cc.toUpperCase()) : ''; } catch { return cc; } };

export function normStation(s) {
  const tags = (s.tags || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 2).join(', ');
  const art = https(s.favicon);
  return {
    id: `r:${s.stationuuid}`,
    title: (s.name || 'Radio station').trim(),
    artist: [regionName(s.countrycode), tags].filter(Boolean).join(', ') || 'Radio station',
    artistId: '',
    duration: 0,
    live: true,
    source: 'radio',
    via: 'Radio Browser',
    genre: '',
    art,
    artSmall: art,
    mirrors: [],
    stream: s.url_resolved,
    url: `https://www.radio-browser.info/history/${enc(s.stationuuid)}`, // the directory page links on to the station
    downloadable: false,
  };
}
// Playable here: https, not HLS (the WebView's audio element cannot play it), and passing the directory's check.
const playableStation = (s) => https(s.url_resolved) && !s.hls && s.lastcheckok !== 0 && /mp3|aac|ogg/i.test(s.codec || 'mp3');
const stations = (list, n) => list.filter(playableStation).slice(0, n).map(normStation);
const RB_QUERY = 'is_https=true&hidebroken=true&order=clickcount&reverse=true';

// Stations that play the hits themselves, original recordings, live: pop radio in Indonesia
// (Prambors, Jak FM and the like), Top 40 stations elsewhere. Worldwide "top 40" is mostly keyword spam.
export const radioHits = (country) => rb(`/json/stations/search?countrycode=${enc(country)}&tag=${country === 'ID' ? 'pop' : 'top%2040'}&${RB_QUERY}&limit=40`).then((l) => stations(l, 20));

export const radioSearch = (q) => rb(`/json/stations/search?name=${enc(q)}&${RB_QUERY}&limit=40`).then((l) => stations(l, 20));
// The most played stations in a country (two-letter code), or worldwide when the country has none.
export async function radioTop(country = '') {
  const list = stations(await rb(`/json/stations/search?${country ? `countrycode=${enc(country)}&` : ''}${RB_QUERY}&limit=60`), 30);
  return list.length || !country ? list : radioTop('');
}

// ---------- Apple Music charts ----------
// A chart song as a search: its title without "(feat. ...)" or "(Single Version)". Pure, tested.
export const chartQuery = (title = '') => title.replace(/\s*[([][^)\]]*[)\]]/g, '').trim() || title.trim();
export const normChart = (d) => (d?.feed?.results || []).filter((s) => s?.name).map((s) => ({ title: s.name, artist: s.artistName || '', query: chartQuery(s.name) }));

// The feed sends no CORS header, so it goes through Capacitor's native HTTP on Android.
// shortcut: a desktop browser falls back to fetch and is blocked, so the chart only shows in the app.
export async function topSongs(country) {
  const url = `https://rss.marketingtools.apple.com/api/v2/${enc(country)}/music/most-played/25/songs.json`;
  let last;
  for (let i = 0; i < 2; i++) { // the feed answers 502 now and then
    try {
      const res = await CapacitorHttp.get({ url });
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      return normChart(typeof res.data === 'string' ? JSON.parse(res.data) : res.data);
    } catch (err) { last = err; }
  }
  throw last;
}
