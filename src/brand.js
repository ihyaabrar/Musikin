// Musikin mark: three groove arcs open to the upper right around a dot (DESIGN.md, Logo).
// Coordinates are in a 512 box; the same paths build the app icon in scripts/icons.mjs.
export const ARCS = [
  { r: 150, color: '#9dbcff' },
  { r: 100, color: '#d9e5ff' },
  { r: 50, color: '#ffffff' },
];
const CX = 236;
const CY = 276;

export function markPaths() {
  const arcs = ARCS.map(({ r, color }) =>
    `<path d="M${CX} ${CY - r}A${r} ${r} 0 1 0 ${CX + r} ${CY}" fill="none" stroke="${color}" stroke-width="30" stroke-linecap="round"/>`).join('');
  return `${arcs}<circle cx="${CX}" cy="${CY}" r="28" fill="#e4c78f"/>`;
}

export function logoSvg({ size = 32, bg = true, label = '' } = {}) {
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 512 512" ${a11y}>${bg ? '<rect width="512" height="512" rx="116" fill="#1c56c9"/>' : ''}${markPaths()}</svg>`;
}
