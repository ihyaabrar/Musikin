import { rng, pick } from './random.js';
import { iconShape } from './icons.js';

const PALETTE = ['#1b2b4b', '#2a5bd7', '#23707e', '#9dbcff', '#d9e5ff', '#e4c78f'];

// Covers for user playlists and imports: one flat tone and a single ring, so they read as "yours".
// Only the dark tones, so the white ring and glyph stay visible.
export function plainCover(seed, glyph = '') {
  const r = rng(seed);
  const bg = pick(r, PALETTE.slice(0, 3));
  return `<svg class="cover-art" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/><circle cx="50" cy="50" r="30" fill="none" stroke="#ffffff" stroke-width="3" opacity=".7"/>${glyph}</svg>`;
}

// Stand-in cover for music from outside whose artwork is missing or will not load: a two-tone
// brand tile with a note, so the row still looks finished. No ring: the ring means "yours".
const NOTE_TONES = [['#1d4ed8', '#5b83f5'], ['#206678', '#3c9cb1'], ['#2c3b5e', '#5a6b96'], ['#8a5d12', '#c48a2c'], ['#0037b0', '#2558d4'], ['#22687a', '#4f9fb0']];
export function noteCover(seed) {
  const [from, to] = pick(rng(seed), NOTE_TONES);
  return `<svg class="cover-art" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${from}"/><circle cx="18" cy="12" r="70" fill="${to}"/><circle cx="20" cy="14" r="34" fill="#ffffff" opacity=".12"/><g transform="translate(30 30) scale(1.67)" fill="#ffffff">${iconShape('note')}</g></svg>`;
}
