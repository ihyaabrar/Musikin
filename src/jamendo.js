// Jamendo API: Creative Commons music from independent artists. Docs: https://developer.jamendo.com/v3.0
// It needs a free client id from https://devportal.jamendo.com, set as VITE_JAMENDO_CLIENT_ID in .env.local.
// Without one, everything Jamendo stays hidden.
// Terms: non-commercial use only; credit the artist and Jamendo; link each track to its Jamendo page;
// no offline copies (so Jamendo tracks are never offered for download).
const API = 'https://api.jamendo.com/v3.0';
const CLIENT = import.meta.env?.VITE_JAMENDO_CLIENT_ID || '';
export const jamendoOn = !!CLIENT;

export function normJamendo(t) {
  return {
    id: `j:${t.id}`,
    title: t.name || 'Untitled',
    artist: t.artist_name || 'Unknown artist',
    artistId: '', // artist pages are Audius-only
    duration: Number(t.duration) || 0,
    source: 'jamendo',
    genre: '',
    art: t.image || t.album_image || '',
    artSmall: t.image || t.album_image || '',
    mirrors: [],
    stream: t.audio,
    url: t.shareurl || `https://www.jamendo.com/track/${t.id}`,
    license: t.license_ccurl || '',
    downloadable: false,
  };
}

// Resolves to normalized tracks. Jamendo reports errors as HTTP 200 with headers.status "failed".
export async function jamendoTracks(path, query) {
  const res = await fetch(`${API}${path}?client_id=${encodeURIComponent(CLIENT)}&format=json&audioformat=mp32&imagesize=300&${query}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  if (body?.headers?.status !== 'success') throw new Error(body?.headers?.error_message || 'Jamendo request failed');
  return (body.results || []).filter((t) => t.id && t.audio).map(normJamendo);
}
