# Recon: music streaming player (clean-room)

## Scope

- **App**: a music streaming app of the kind with a home feed, search, library,
  playlists and a persistent player.
- **Platform**: web first (Vite), packaged for Android/iOS with Capacitor.
- **Slice**: the core loop. Find a track, play it, keep it (like / playlist),
  control playback (queue, shuffle, repeat).
- **For**: the user's own product, named Musikin. Own name, own visual identity.

## Sources

General, public knowledge of how music streaming players behave (store
listings and help-center style feature descriptions). No login, no code, no
private APIs, no screenshots kept. Nothing of the original's assets, copy or
look is used.

## Screens

| ID | screen | route | purpose | key components | states |
| --- | --- | --- | --- | --- | --- |
| S01 | Home | `#/` | jump back in, start something | greeting, recent row, collection shelves, playlist shelf | empty (first run), filled |
| S02 | Search | `#/search` | find tracks and playlists | search input, mood tiles, results list | idle, no results, filled |
| S03 | Library | `#/library` | everything you kept | filter chips, liked songs, playlists, imported files | empty, filled |
| S04 | Collection / playlist detail | `#/c/:id`, `#/p/:id`, `#/liked`, `#/imports` | play a set of tracks | header, play all, shuffle, track rows, row menu | empty, loading (track render), filled, not found |
| S05 | Now playing | overlay | full player | cover, seek bar, transport, like, queue button | playing, paused, rendering, error |
| S06 | Queue | overlay | see and edit what plays next | now playing row, next up list, remove, clear | empty, filled |
| S07 | Playlist editor | dialog | create / rename playlist | text input, save, cancel | empty name, valid |
| S08 | Add to playlist | sheet | put a track in a playlist | playlist list, new playlist | no playlists, filled |
| S09 | Settings | `#/settings` | theme, data | theme toggle, clear data | default |
| S10 | Mini player | persistent bar | control playback anywhere | cover, title, play/pause, progress | hidden (nothing loaded), playing, paused |

## Flows

```
F01 Play a track
    S01 or S02 -> tap row -> S10 mini player plays
    clicks: 1
    edge: track still rendering, audio error, autoplay blocked

F02 Like a track
    S10/S05 heart -> appears in S03 Liked songs
    clicks: 1

F03 Make a playlist and add a track
    S04 row menu -> S08 add to playlist -> new playlist -> S07 name -> saved
    clicks: 4
    edge: empty name, duplicate track

F04 Control the queue
    row menu -> Play next / Add to queue -> S06 queue -> remove
    edge: queue empty, removing current track

F05 Search
    S02 type -> results update as you type
    edge: no results, whitespace query

F06 Play my own files
    S03 Import -> pick audio files -> S04 imports list -> play
    edge: unsupported file, storage full

F07 Full player
    S10 tap -> S05 -> seek, shuffle, repeat, next/prev -> close (Esc / down)
```

## Components

button (primary, quiet, icon), icon set (custom), track row (playing, hover,
focus), cover art (generated), shelf (horizontal scroll), chip (filter),
seek bar (range), dialog, sheet, toast, row menu, tab bar (mobile), side nav
(desktop), mini player, empty state block.

## Inferred data model

```
Track     id, title, artist, durationSec, source (gen | file), seed / blobKey,
          collectionId                         confidence: high
Playlist  id, name, trackIds[], createdAt       confidence: high
Library   likedIds[], recent[] (trackId, at)    confidence: high
Queue     order[] trackIds, index, shuffle, repeat (off | all | one)  confidence: high
```

## Cannot be cloned (skip)

- The music catalogue: licensed content. Musikin plays tracks generated on the
  device and the user's own audio files.
- Accounts, social, follower graph: the network is not a feature.
- Lyrics: licensed.
- Podcasts and audiobooks: separate content business.
- Personalised recommendations: needs listening data at scale.
- Cross-device remote control.

## Size

10 screens, 7 flows, 4 entities. Hard parts: audio that can seek (rendered
offline to WAV), queue + shuffle + repeat logic, storing imported files
(IndexedDB). Size: **S** for the core loop.
