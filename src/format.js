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

