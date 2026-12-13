<p align="center">
  <img src="public/icon.svg" width="88" alt="Musikin logo: three groove arcs around a dot on a cobalt square">
</p>

<h1 align="center">Musikin</h1>

<p align="center">
  A calm music player for Android.<br>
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
- More free music in search, no key needed: openly licensed tracks from [Openverse](https://openverse.org), netlabel albums, live concerts and old records from the [Internet Archive](https://archive.org), and live radio stations from [Radio Browser](https://www.radio-browser.info), with the most played stations in your region on Home.
- Optionally, Creative Commons music from [Jamendo](https://www.jamendo.com) in search and on Home (stream only, see Build it).
- Start a radio from any track, and let a list keep going with similar music when it ends.
- Play generated collections, composed by a small synthesiser inside the app. They need no internet at all.
- Import audio files from your phone. They stay on the phone.

**Keep**
- Like tracks, build playlists, and reorder them by dragging the handle.
- Save Audius artists, albums and playlists to your library.
- Download tracks whose artist allows it, with their artwork, and play them offline.
- Save a backup file to `Documents/Musikin` and restore it on another phone.

**Find**
- Search across your own music and Audius, with tabs for tracks, artists and playlists.
- Artist pages with popular tracks, albums and similar artists.
- Recent searches and a sortable library.

**Feels like Android**
- Keeps playing with the screen off, with controls on the lock screen and in the notification.
- The back button closes the open sheet first, then goes back a page; on Home it sends Musikin to the background and the music keeps playing.
- Long-press any track for its menu. Swipe the player or a sheet down to close it.
- Haptic ticks on like, long-press and drop (Settings can turn them off), the system share sheet, and Audius pages in a Custom Tab.
- Edge to edge under the status bar, with bar icons that follow the app theme, and text that follows the system font size.

## Design

Musikin is meant to feel like a quiet listening room: the music brings the colour, the interface stays out of the way.

- Cool paper by day, deep navy at night, and one cobalt accent for anything you can act on.
- Fraunces for titles, Hanken Grotesk for everything else.
- Each artist, album and playlist page takes a soft tint from its artwork, kept light enough that text stays readable on any colour.
- Every generated cover is drawn on the device from concentric "groove" arcs, the same shape as the logo.
- A Material-style navigation bar with an indicator behind the current tab, bottom sheets with a grab handle, and snackbars above the player.
- Contrast passes WCAG AA in both themes, every control is at least 44 px, and motion turns off when the phone asks for less.

The full design notes are in [DESIGN.md](DESIGN.md).

<p align="center">
  <img src="docs/screenshots/artist-mobile-dark.png" width="230" alt="Artist page with banner, round avatar, verified badge and popular tracks">
</p>

## Build it

You need Node.js 20.19+ or 22.12+, JDK 21, and the Android SDK (platform 37) with `ANDROID_HOME` set.

```bash
npm install
npm test               # unit tests (node:test)
npm run android        # bundle the app and copy it into android/
cd android
./gradlew assembleDebug    # APK in android/app/build/outputs/apk/debug/
```

Or open the `android/` folder in Android Studio and press Run.

Jamendo is optional. To turn it on, register a free app at [devportal.jamendo.com](https://devportal.jamendo.com), copy `.env.example` to `.env.local` and set `VITE_JAMENDO_CLIENT_ID`, then build again. Jamendo's API is for non-commercial use, and its terms allow streaming only, so Jamendo tracks are never saved for offline.

The first time you open the app, make an account with any email and password. Accounts are local: they live only on the phone, and the password never leaves it.

## How it is built

| Part | What |
| --- | --- |
| UI | Vanilla JavaScript in the Android WebView, no framework. A hash router and template strings. |
| Bundler | [Vite](https://vite.dev) |
| Native | [Capacitor](https://capacitorjs.com) 9: app (back button), system bars, haptics, share, browser (Custom Tabs), filesystem and media session |
| Music | The public [Audius API](https://docs.audius.org) for streams, artists and playlists; the [Jamendo API](https://developer.jamendo.com/v3.0) (optional) for Creative Commons tracks; the [Openverse](https://api.openverse.org/v1/), [Internet Archive](https://archive.org/developers/) and [Radio Browser](https://api.radio-browser.info) APIs |
| Storage | `localStorage` for the library, IndexedDB for imported files and downloads |
| Sign-in | Local accounts, passwords hashed with PBKDF2 through Web Crypto |

```
src/
  main.js      routes, actions and rendering
  views.js     every screen as a template
  player.js    playback, queue and lock-screen controls
  audius.js    Audius API client with mirror fallback, and the shared remote-list cache
  jamendo.js   Jamendo API client (optional, needs a client id)
  freemusic.js Openverse, Internet Archive and Radio Browser clients (no key)
  store.js     the library, backup and restore
  files.js     imported files, downloads and saved artwork
  native.js    back button, system bars, haptics, share, Custom Tabs, files
  synth.js     the on-device synthesiser for the collections
tests/         unit tests for the queue, radio, store and auth
```

## Notes

- Musikin is an independent project. It is not affiliated with Audius, Jamendo, Openverse, the Internet Archive or Radio Browser, and tracks belong to their artists.
- Only tracks whose artist allows downloads can be saved for offline use.
- Android only. There is no web or iOS version.
