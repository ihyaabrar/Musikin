<p align="center">
  <img src="public/icon.svg" width="88" alt="Musikin logo: three groove arcs around a dot on a cobalt square">
</p>

<h1 align="center">Musikin</h1>

<p align="center">
  A calm music player for the web and Android.<br>
  Real tracks from independent artists on Audius, music made on your device, and your own files, in one quiet place.
</p>

<p align="center">
  <img src="docs/screenshots/home-mobile-dark.png" width="230" alt="Home screen in the dark theme: the week's most played Audius track, recent tracks and trending list">
  <img src="docs/screenshots/player-mobile-dark.png" width="230" alt="Now playing screen with artwork, seek bar, controls, speed and sleep timer">
  <img src="docs/screenshots/search-mobile-light.png" width="230" alt="Search in the light theme with Audius results and Tracks, Artists, Playlists tabs">
</p>

---

## What it does

**Listen**
- Stream trending, genre and search results from [Audius](https://audius.co), an open platform where artists publish their own music.
- Start a radio from any track, and let a list keep going with similar music when it ends.
- Play generated collections, composed by a small synthesiser inside the app. They need no internet at all.
- Import audio files from your device. They stay on the device.

**Keep**
- Like tracks, build playlists, and reorder them by dragging or with the arrow keys.
- Save Audius artists, albums and playlists to your library.
- Download tracks whose artist allows it, with their artwork, and play them offline.
- Save a backup file of your library and restore it on another device.

**Find**
- Search across your own music and Audius, with tabs for tracks, artists and playlists.
- Artist pages with popular tracks, albums and similar artists.
- Recent searches and a sortable library.

**Play anywhere**
- Keeps playing with the screen off, with controls on the lock screen and in notifications on Android.
- Installable as a web app (PWA). Updates wait for the next launch, so a song is never cut off.
- Keyboard shortcuts on desktop: <kbd>Space</kbd>, <kbd>Left</kbd> / <kbd>Right</kbd> to skip 10 seconds, <kbd>Shift</kbd> + arrow for the previous or next track.

<p align="center">
  <img src="docs/screenshots/home-desktop-dark.png" width="820" alt="Desktop layout in the dark theme with the sidebar library and the trending list">
</p>

## Design

Musikin is meant to feel like a quiet listening room: the music brings the colour, the interface stays out of the way.

- Cool paper by day, deep navy at night, and one cobalt accent for anything you can act on.
- Fraunces for titles, Hanken Grotesk for everything else.
- Each artist, album and playlist page takes a soft tint from its artwork, kept light enough that text stays readable on any colour.
- Every generated cover is drawn on the device from concentric "groove" arcs, the same shape as the logo.
- Contrast passes WCAG AA in both themes, every control is at least 44 px, and motion turns off when your device asks for less.

The full design notes are in [DESIGN.md](DESIGN.md).

<p align="center">
  <img src="docs/screenshots/artist-mobile-dark.png" width="230" alt="Artist page with banner, round avatar, verified badge and popular tracks">
  <img src="docs/screenshots/settings-desktop-light.png" width="560" alt="Settings in the light theme, grouped by category with a section list on the left">
</p>

## Run it

You need Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (node:test)
npm run build      # production build in dist/
```

The first time you open the app, make an account with any email and password. Accounts are local: they are stored only in this browser, and the password never leaves the device.

## Build the Android app

You need JDK 21 and the Android SDK (platform 37) with `ANDROID_HOME` set.

```bash
npm run cap:sync                     # build the web app and copy it into android/
cd android
./gradlew assembleDebug              # APK in android/app/build/outputs/apk/debug/
```

Or open the `android/` folder in Android Studio and press Run.

## How it is built

| Part | What |
| --- | --- |
| App | Vanilla JavaScript, no framework. A hash router and template strings. |
| Build | [Vite](https://vite.dev) and [vite-plugin-pwa](https://vite-pwa-org.netlify.app) |
| Native | [Capacitor](https://capacitorjs.com) 9 for Android, with media session and filesystem plugins |
| Music | The public [Audius API](https://docs.audius.org) for streams, artists and playlists |
| Storage | `localStorage` for the library, IndexedDB for imported files and downloads |
| Sign-in | Local accounts, passwords hashed with PBKDF2 through Web Crypto |

```
src/
  main.js      routes, actions and rendering
  views.js     every screen as a template
  player.js    playback, queue and lock-screen controls
  audius.js    Audius API client with mirror fallback
  store.js     the library, backup and restore
  files.js     imported files, downloads and saved artwork
  synth.js     the on-device synthesiser for the collections
tests/         unit tests for the queue, radio, store and auth
```

## Notes

- Musikin is an independent project. It is not affiliated with Audius, and tracks belong to their artists.
- Only tracks whose artist allows downloads can be saved for offline use.
- iOS is not set up yet; it needs a Mac to build.
