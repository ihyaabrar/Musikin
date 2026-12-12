import { rng, pick } from './random.js';

// Identity motif: a "groove" cover, concentric arcs under a sun disc, seeded per id.
const PALETTE = ['#1b2b4b', '#2a5bd7', '#23707e', '#9dbcff', '#d9e5ff', '#e4c78f'];

export function cover(seed, { label = '' } = {}) {
  const r = rng(seed);
  const colors = PALETTE.slice();
  const bg = colors.splice(Math.floor(r() * colors.length), 1)[0];
  const sun = colors.splice(Math.floor(r() * colors.length), 1)[0];
  const ring = pick(r, colors);
  const cx = 30 + r() * 40;
  const cy = 62 + r() * 18;
  const sunY = 22 + r() * 20;
  const sunX = 20 + r() * 60;
  const rings = 3 + Math.floor(r() * 4);
  let arcs = '';
  for (let i = rings; i > 0; i--) {
    const rad = 12 + i * (46 / rings);
    arcs += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="none" stroke="${ring}" stroke-width="${(2 + r() * 4).toFixed(1)}" opacity="${(0.55 + (i % 2) * 0.35).toFixed(2)}"/>`;
  }
  const a11y = label ? `role="img" aria-label="${label.replace(/"/g, '')}"` : 'aria-hidden="true"';
  return `<svg class="cover-art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" ${a11y}><rect width="100" height="100" fill="${bg}"/><circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${(9 + r() * 7).toFixed(1)}" fill="${sun}"/>${arcs}</svg>`;
}

// Covers for user playlists and imports: one flat tone and a single ring, so they read as "yours".
// Only the dark tones, so the white ring and glyph stay visible.
export function plainCover(seed, glyph = '') {
  const r = rng(seed);
  const bg = pick(r, PALETTE.slice(0, 3));
  return `<svg class="cover-art" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/><circle cx="50" cy="50" r="30" fill="none" stroke="#ffffff" stroke-width="3" opacity=".7"/>${glyph}</svg>`;
}
