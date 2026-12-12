export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function clock(sec) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function minutes(sec) {
  const m = Math.round(sec / 60);
  return m < 1 ? 'under a minute' : `${m} min`;
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'Late night listening'; // 00:00 to 04:59, when "Good evening" would be odd
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

// Header tint from any colour: keep its hue, cap saturation, and let the theme set the
// lightness (--tint-l), so text on the tint keeps AA contrast in light and dark.
export function tintHsl(r, g, b) {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  if (d) h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return `hsl(${Math.round(((h * 60) + 360) % 360)} ${Math.round(Math.min(sat, 0.6) * 100)}% var(--tint-l))`;
}
export const hexTint = (hex) => (/^#[0-9a-f]{6}$/i.test(hex) ? tintHsl(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))) : '');
