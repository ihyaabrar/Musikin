// Builds the app icon sources from the logo mark: public/icon.svg (favicon) and
// assets/*.png for `npx @capacitor/assets generate`. Run: node scripts/icons.mjs
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { markPaths } from '../src/brand.js';

const tile = '<rect width="512" height="512" rx="116" fill="#1c56c9"/>';
const svg = (inner, bg = tile) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}${inner}</svg>`;

writeFileSync('public/icon.svg', svg(markPaths()));

// Android adaptive icons crop to a circle or squircle: the mark sits in the inner safe zone.
const fg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g transform="translate(256 256) scale(0.62) translate(-256 -256)">${markPaths()}</g></svg>`;
const bgOnly = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1c56c9"/></svg>';
const square = svg(markPaths(), '<rect width="512" height="512" fill="#1c56c9"/>');
const splash = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2732 2732"><rect width="2732" height="2732" fill="${bg}"/><g transform="translate(1366 1366) scale(1.1) translate(-256 -256)">${tile}${markPaths()}</g></svg>`;

const png = (s, out, size) => sharp(Buffer.from(s), { density: 300 }).resize(size, size).png().toFile(out);
await png(square, 'assets/icon-only.png', 1024);
await png(fg, 'assets/icon-foreground.png', 1024);
await png(bgOnly, 'assets/icon-background.png', 1024);
await png(splash('#f2f5fa'), 'assets/splash.png', 2732);
await png(splash('#0a1120'), 'assets/splash-dark.png', 2732);
await png(svg(markPaths()), 'public/apple-touch-icon.png', 180);
await png(svg(markPaths()), 'public/pwa-192.png', 192);
await png(svg(markPaths()), 'public/pwa-512.png', 512);
// Maskable: full-bleed blue with the mark inside the safe circle.
await png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#1c56c9"/><g transform="translate(256 256) scale(0.7) translate(-256 -256)">${markPaths()}</g></svg>`, 'public/pwa-maskable-512.png', 512);
console.log('icons written');
