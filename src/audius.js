// Audius open API: full tracks from independent artists, no key needed.
// Docs: https://docs.audius.org/developers/api
import { jamendoTracks } from './jamendo.js';
import { openverseSearch, openverseRelated, archiveSearch, archiveTracks, radioSearch, radioTop, radioHits, topSongs } from './freemusic.js';

const API = 'https://api.audius.co/v1';
const APP = 'musikin';

export const GENRES = ['Electronic', 'Lo-Fi', 'Hip-Hop/Rap', 'Ambient', 'Pop', 'R&B/Soul', 'Rock', 'Jazz', 'Acoustic', 'House'];

// Every Audius track seen this visit. store.js persists the ones the user keeps.
export const remoteTracks = new Map();

// ---------- artwork hosts ----------
// Audius serves images from many independent nodes; some are down at any time.
// A host that failed once is skipped for the rest of the visit in favour of a mirror.
// Hosts that just failed, with the time they failed. A host is skipped for a minute, then tried again:
// Audius nodes come back, and a busy phone network makes healthy ones look dead for a while.
const deadHosts = new Map();
const DEAD_MS = 60000;
const isDead = (origin) => Date.now() - (deadHosts.get(origin) ?? -DEAD_MS) < DEAD_MS;
export const markDead = (host) => deadHosts.set(host, Date.now());

export function artUrl(src, mirrors = []) {
  if (!src) return '';
  try {
    const u = new URL(src);
    if (!isDead(u.origin)) return src;
    const alt = mirrors.find((m) => !isDead(m));
    return alt ? alt + u.pathname : '';
  } catch {
    return '';
  }
}

const pics = (a) => a || {};

function normalize(t) {
  const art = pics(t.artwork);
  return {
    id: `a:${t.id}`,
    title: t.title,
    artist: t.user?.name || 'Unknown artist',
    artistId: t.user?.id || '',
    duration: t.duration || 0,
    source: 'audius',
    genre: t.genre || '',
    art: art['480x480'] || art['150x150'] || '',
    artSmall: art['150x150'] || art['480x480'] || '',
    mirrors: art.mirrors || [],
    url: t.permalink ? `https://audius.co${t.permalink}` : 'https://audius.co',
    // Only tracks whose artist allows downloads may be saved for offline.
    downloadable: !!t.is_downloadable && !t.is_download_gated,
  };
}

function normArtist(u) {
  const p = pics(u.profile_picture);
  const c = pics(u.cover_photo);
  return {
    id: u.id,
    name: u.name || u.handle || 'Unknown artist',
    handle: u.handle || '',
    verified: !!u.is_verified,
    followers: u.follower_count || 0,
    tracks: u.track_count || 0,
    bio: (u.bio || '').trim(),
    avatar: p['480x480'] || p['150x150'] || '',
    avatarMirrors: p.mirrors || [],
    banner: c['2000x'] || c['640x'] || '',
    bannerSmall: c['640x'] || '', // phones: a 110px-tall strip does not need the 2000px image
    bannerMirrors: c.mirrors || [],
    url: u.handle ? `https://audius.co/${u.handle}` : 'https://audius.co',
  };
}

function normSet(p) {
  const art = pics(p.artwork);
  return {
    id: p.id,
    name: p.playlist_name || 'Untitled',
    owner: p.user?.name || '',
    ownerId: p.user?.id || '',
    isAlbum: !!p.is_album,
    count: p.track_count || 0,
    art: art['480x480'] || art['150x150'] || '',
    mirrors: art.mirrors || [],
    description: (p.description || '').trim(),
    url: p.permalink ? `https://audius.co${p.permalink}` : 'https://audius.co',
  };
}

export const streamUrl = (id) => `${API}/tracks/${encodeURIComponent(id.slice(2))}/stream?app_name=${APP}`;

async function get(path) {
  const res = await fetch(`${API}${path}${path.includes('?') ? '&' : '?'}app_name=${APP}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).data ?? [];
}

// A mood is the moods and genres artists tag their tracks with on Audius, most played first,
// not titles that happen to contain the word.
export const MOODS = {
  chill: 'mood=Easygoing&mood=Peaceful&mood=Tender&genre=Acoustic&genre=Downtempo&genre=Jazz&genre=Lo-Fi',
  focus: 'mood=Peaceful&mood=Sophisticated&mood=Serious&genre=Ambient&genre=Lo-Fi&genre=Soundtrack',
  night: 'mood=Brooding&mood=Sensual&mood=Cool&mood=Melancholy&genre=R%26B%2FSoul&genre=Deep%20House&genre=Downtempo&genre=Electronic',
  happy: 'mood=Upbeat&mood=Excited&genre=Pop&genre=Funk&genre=Disco&genre=Dancehall',
  workout: 'mood=Energizing&mood=Aggressive&mood=Fiery&mood=Empowering&genre=Electronic&genre=Hip-Hop%2FRap&genre=Drum%20%26%20Bass&genre=Trap&genre=House',
};

const playable = (t) => t && t.is_streamable !== false && !t.is_stream_gated && !t.is_delete;

async function tracks(path) {
  const data = await get(path);
  return data.filter(playable).map((t) => {
    const n = normalize(t);
    remoteTracks.set(n.id, n);
    return n.id;
  });
}

const enc = encodeURIComponent;

// Audius has no "related tracks" endpoint, so radio mixes recommendations in the
// seed's genre with more from the same artist.
async function radio(trackId, seed) {
  const raw = trackId.slice(2);
  const [byGenre, byArtist] = await Promise.all([
    seed?.genre ? tracks(`/tracks/recommended?limit=25&genre=${enc(seed.genre)}&exclusion_list=${enc(raw)}`).catch(() => []) : [],
    seed?.artistId ? tracks(`/users/${enc(seed.artistId)}/tracks?sort=plays&limit=10`).catch(() => []) : [],
  ]);
  return mixRadio(trackId, byGenre, byArtist);
}

// Two from the genre for every one from the artist, so the radio drifts outward. Pure, tested.
export function mixRadio(seedId, byGenre, byArtist, max = 30) {
  const out = [];
  const seen = new Set([seedId]);
  const push = (id) => { if (id && !seen.has(id) && out.length < max) { seen.add(id); out.push(id); } };
  const g = [...byGenre];
  const a = [...byArtist];
  while ((g.length || a.length) && out.length < max) {
    push(g.shift());
    push(g.shift());
    push(a.shift());
  }
  return out;
}

// The free sources share this cache. Their tracks live in remoteTracks too: j: Jamendo, o: Openverse,
// i: Internet Archive, r: radio stations.
const keep = (job) => job.then((list) => list.map((n) => {
  remoteTracks.set(n.id, n);
  return n.id;
}));
const jm = (path, query) => keep(jamendoTracks(path, query));
function similar(id) {
  if (id.startsWith('j:')) return jm('/tracks/similar', `id=${enc(id.slice(2))}&limit=25`);
  if (id.startsWith('o:')) return keep(openverseRelated(id.slice(2)));
  return radio(id, seedOf(id));
}

// Seed lookup lives with the caller (store.js knows saved tracks too).
let seedOf = (id) => remoteTracks.get(id);
export const setSeedLookup = (fn) => { seedOf = fn; };

// Full-length covers and other versions of a song, by what their uploaders call them. Pure, tested.
export const isCover = (title = '') => /\b(cover|covered|versi|version|acoustic|akustik|piano|unplugged)\b/i.test(title);
// Audius search is loose, so a cover must also name every main word of the search (title or artist).
export function coverOf(query, t) {
  if (!t || !isCover(t.title)) return false;
  const words = (x) => x.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  const have = new Set(words(`${t.title} ${t.artist}`)); // whole words: "jalanien" does not count as "jalan"
  return words(query).filter((w) => w.length > 2).every((w) => have.has(w));
}

// Each cache key maps to one request. Track lists resolve to ids, the rest to objects.
function loader(key) {
  const i = key.indexOf(':');
  const kind = i < 0 ? key : key.slice(0, i);
  const arg = i < 0 ? '' : key.slice(i + 1);
  switch (kind) {
    case 'trending': return tracks('/tracks/trending?time=week&limit=30');
    case 'underground': return tracks('/tracks/trending/underground?limit=30');
    case 'genre': return tracks(`/tracks/trending?time=month&limit=40&genre=${enc(arg)}`);
    case 'mood': return Object.hasOwn(MOODS, arg) ? tracks(`/tracks/search?query=&sort_method=popular&limit=40&${MOODS[arg]}`) : Promise.resolve([]);
    case 'search': return tracks(`/tracks/search?limit=30&query=${enc(arg)}`);
    case 'covers': return tracks(`/tracks/search?limit=50&query=${enc(arg + ' cover')}`).then((ids) => ids.filter((id) => coverOf(arg, remoteTracks.get(id))));
    case 'foryou': return tracks(`/tracks/recommended?limit=20&genre=${enc(arg)}`);
    case 'artist': return tracks(`/users/${enc(arg)}/tracks?sort=plays&limit=20`);
    case 'pl': return tracks(`/playlists/${enc(arg)}/tracks`);
    case 'radio': return similar(arg);
    case 'jm-popular': return jm('/tracks/', 'order=popularity_week&limit=30');
    case 'jm-search': return jm('/tracks/', `search=${enc(arg)}&limit=30`);
    case 'ov-search': return keep(openverseSearch(arg));
    case 'ia-search': return archiveSearch(arg);
    case 'ia': return keep(archiveTracks(arg));
    case 'rb-search': return keep(radioSearch(arg));
    case 'rb-top': return keep(radioTop(arg));
    case 'rb-hits': return keep(radioHits(arg));
    case 'chart': return topSongs(arg);
    case 'user': return get(`/users/${enc(arg)}`).then(normArtist);
    case 'related': return get(`/users/${enc(arg)}/related?limit=12`).then((d) => d.filter((u) => !u.is_deactivated).map(normArtist));
    case 'sets': return Promise.all([
      get(`/users/${enc(arg)}/albums?limit=20`).catch(() => []),
      get(`/users/${enc(arg)}/playlists?limit=20`).catch(() => []),
    ]).then(([a, p]) => [...a, ...p].filter((x) => !x.is_private && !x.is_delete).map(normSet));
    case 'set': return get(`/playlists/${enc(arg)}`).then((d) => normSet(Array.isArray(d) ? d[0] : d));
    case 'sets-trending': return get('/playlists/trending?limit=12').then((d) => d.filter((x) => !x.is_private).map(normSet));
    case 'find-artists': return get(`/users/search?limit=18&query=${enc(arg)}`).then((d) => d.filter((u) => !u.is_deactivated).map(normArtist));
    case 'find-sets': return get(`/playlists/search?limit=18&query=${enc(arg)}`).then((d) => d.filter((x) => !x.is_private).map(normSet));
    default: return Promise.reject(new Error(`unknown list ${key}`));
  }
}

// key -> { status: 'loading' | 'ready' | 'error', ids, value }
const cache = new Map();
const subs = new Set();
export const onRemote = (fn) => subs.add(fn);
const notify = () => subs.forEach((fn) => fn());

export const peek = (key) => cache.get(key) || null;

// Fetches once; call again after an error to retry.
export async function load(key) {
  const cur = cache.get(key);
  if (cur?.status === 'ready') return cur;
  if (cur?.status === 'loading') return cur.job;
  const job = (async () => {
    try {
      const value = await loader(key);
      const isIds = Array.isArray(value) && value.every((v) => typeof v === 'string');
      cache.set(key, { status: 'ready', value, ids: isIds ? value : [] });
    } catch (err) {
      console.warn('Musikin: Audius request failed', key, err);
      cache.set(key, { status: 'error', value: null, ids: [] });
    }
    notify();
    return cache.get(key);
  })();
  cache.set(key, { status: 'loading', value: null, ids: [], job });
  notify();
  return job;
}
