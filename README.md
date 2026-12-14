<p align="center">
  <img src="public/icon.svg" width="88" alt="Musikin logo: three groove arcs around a dot on a cobalt square">
</p>

<h1 align="center">Musikin</h1>

<p align="center">
  A calm music player for Android.<br>
  Real music from independent artists, free libraries and live radio, and your own files, in one quiet place.
</p>

<p align="center">
  <img src="docs/screenshots/home-mobile-dark.png" width="230" alt="Home screen in the dark theme: the week's most played Audius track, the Daily Discovery mix and the mini player">
  <img src="docs/screenshots/player-mobile-dark.png" width="230" alt="Now playing screen with artwork, seek bar, controls, speed and sleep timer">
  <img src="docs/screenshots/search-mobile-light.png" width="230" alt="Search in the light theme with the search field and illustrated mood tiles: Chill, Focus, Night, Happy and Workout">
</p>

---

## What it does

**Listen**
- Stream trending, genre and search results from [Audius](https://audius.co), an open platform where artists publish their own music.
- More free music in search, no key needed: openly licensed tracks from [Openverse](https://openverse.org), netlabel albums, live concerts and old records from the [Internet Archive](https://archive.org), and live radio stations from [Radio Browser](https://www.radio-browser.info), with the most played stations in your region on Home.
- Optionally, Creative Commons music from [Jamendo](https://www.jamendo.com) in search and on Home (stream only, see Build it).
- Start a radio from any track, and let a list keep going with similar music when it ends.
- Daily Discovery on Home: a radio mix seeded by one of your own tracks, a different one each day.
- Top songs in Indonesia and the US from the Apple Music chart. The originals do not stream on Musikin, so a song opens a search for covers, remixes, nightcore, sped up and lo-fi versions by independent artists.
- Hit radio: pop stations in Indonesia (Prambors, Jak FM and others) and Top 40 stations in the US play the original hits live.
- Mood lists in Search (Chill, Focus, Night, Happy, Workout): the most played Audius tracks whose artists tagged them with a matching mood and genre, so a mood is not just a title search.
- Import audio files from your phone. They stay on the phone.

**Keep**
- Like tracks, build playlists, and reorder them by dragging the handle. Near the top or bottom edge a long list scrolls while you drag.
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

- Cool blue-white by day, deep navy at night, white cards for tracks and settings, and a navy to cobalt to teal gradient for the player, sign-in and each artist, album and playlist header. The look follows a Stitch redesign.
- Poppins everywhere, with tabular figures for durations.
- Your playlists get a cover drawn on the device with a single "groove" ring, the same shape as the logo. Liked songs, files, downloads and recently played each have their own colour and icon.
- A track whose artwork is missing or will not load gets a coloured note cover instead of an empty box.
- Illustrated mood tiles in Search, and a vinyl record that slides out of the cover while music plays.
- One solid panel at the foot of the screen holding the dark mini player and the tabs, bottom sheets with a grab handle, and snackbars above the player.
- Contrast passes WCAG AA in both themes, every control is at least 48 px, and motion turns off when the phone asks for less.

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
| Music | The public [Audius API](https://docs.audius.org) for streams, artists and playlists; the [Jamendo API](https://developer.jamendo.com/v3.0) (optional) for Creative Commons tracks; the [Openverse](https://api.openverse.org/v1/), [Internet Archive](https://archive.org/developers/) and [Radio Browser](https://api.radio-browser.info) APIs; the [Apple Music chart feed](https://rss.marketingtools.apple.com) for song names only, read through Capacitor's native HTTP because the feed sends no CORS header |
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
  covers.js    covers drawn on the device (playlists, note covers)
  icons.js     Musikin's own icon set
  assets/      mood and Daily Discovery artwork
  store.js     the library, backup and restore
  files.js     imported files, downloads and saved artwork
  native.js    back button, system bars, haptics, share, Custom Tabs, files
tests/         unit tests for the queue, radio, artwork fallback, store, auth and the free-music clients
```

## Notes

- Musikin is an independent project. It is not affiliated with Audius, Jamendo, Openverse, the Internet Archive, Radio Browser or Apple, and tracks belong to their artists.
- Only tracks whose artist allows downloads can be saved for offline use.
- Android only. There is no web or iOS version.
