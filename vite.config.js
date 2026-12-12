import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base so the build also loads from the Capacitor WebView.
export default defineConfig({
  base: './',
  plugins: [
    VitePWA({
      registerType: 'prompt', // never reload mid-song; the new worker takes over on the next launch
      injectRegister: false, // registered in main.js, and only outside the native app
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Musikin',
        short_name: 'Musikin',
        description: 'A calm music player: Audius streams, generated collections and your own files.',
        theme_color: '#1c56c9',
        background_color: '#f2f5fa',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        runtimeCaching: [{
          // Audius artwork: keep what was seen so covers still show offline.
          urlPattern: ({ request, url }) => request.destination === 'image' && url.pathname.includes('/content/'),
          handler: 'CacheFirst',
          options: { cacheName: 'audius-art', expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 30 } },
        }],
      },
    }),
  ],
});
