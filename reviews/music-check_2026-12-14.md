# Music check before release 0.7.0 (2026-12-14)

What was checked: every list Musikin shows, loaded through `src/audius.js` the way the app loads it. For each list: the
number of tracks, duplicates, tracks over 20 minutes, non-music titles, and whether the first 4 streams answer with
audio (a ranged GET for files, the headers of a live stream for radio). The top 15 songs of the Apple Music chart for
Indonesia and the US were each searched through `covers:` and the results read by hand.

Not checked: playback on a phone, Jamendo (no client id on this machine), the Internet Archive search (it returns albums,
which the probe did not count), and sound quality.

## What works

| Lists | Tracks | Streams that answered with audio |
| --- | --- | --- |
| Trending, Underground | 30 each | 8/8 |
| 10 genres | 38 to 40 each | 40/40 |
| 5 moods | 40 each | 20/20 |
| Hit radio Indonesia, Top 40 radio in the US | 20 each | 8/8 |
| Live radio Indonesia | 30 | 3/4 |
| Openverse search, radio from a track | 20, 30 | 8/8 |

No list failed to load. No podcast, spoken word or audiobook genre showed up. Radio stations without a logo get the note
cover.

## Findings

| # | Priority | Finding | Evidence | Fix |
| --- | --- | --- | --- | --- |
| 1 | High | Covers and remixes match other songs when the title is short. Every word of the search only has to appear somewhere in the title. | "Stuck" finds "Stuck on you"; "About You" finds "Thinkin' About You"; "VOGUE" finds "En Vogue - My Lovin'"; "Hong Kong" finds "Hong Kong Filth"; "the cure" finds "The Cure_Grinding Halt"; "Like It's Christmas" finds "It's Beginning to Look a Lot Like Christmas". | Searches of 1 or 2 words: one part of the title (split at " - ", brackets) must be the song itself, ignoring version words and fillers such as "song", "new", a year. Longer searches: the words must appear in order. |
| 2 | High | One stream that fails stops the music. The player shows "Could not play this track" and waits, also with the screen off. | `src/player.js` `loadCurrent` sets `status = 'error'` and stops. 1 of 4 Indonesian radio streams failed in the probe. | Skip to the next track after a short pause, at most 3 times in a row, and say so. |
| 3 | Medium | Song lists include DJ sets and long mixes. | House: "House of Giving 2026" (226 min), Acoustic: "Slow Morning Acoustic" (122 min), Workout: a B2B live set (88 min), Trending: a year mix (72 min), Ambient: 4 tracks of 31 to 32 min. | Leave out tracks over 20 minutes in moods, genres, covers and radio. Search, artists and playlists keep them. |
| 4 | Medium | The same track appears twice in a list. | Jazz: 4 doubles; Hip-Hop and R&B: 1 each; "All I Want for Christmas Is You LOFI" twice in its versions. | Drop repeats of the same title and artist in the browse lists. Playlists keep theirs. |
| 5 | Medium | Most Indonesian chart songs have no version on Audius. | 9 of 15 Indonesian chart songs found nothing ("Teh Hijau", "Negoro Angin", "Titik Nadir", "Dunia Yang Nanti" and others). After fix 1 some of the 6 hits drop too. US: 13 of 15, but many were other songs (finding 1). | When a search finds no version, point to Hit radio Indonesia in the "nothing found" line, since it plays the originals. |
| 6 | Low | Some cover matches lose real covers after fix 1. | "The Weeknd Blinding Lights - [COVER]" puts the artist in the same part as the title. | Accept: a wrong song is worse than a missing cover. |

## Copyright note

Musikin stores none of these tracks. Covers, remixes and nightcore edits stream from Audius, where uploaders accept its
terms and rights holders can have a track removed; a removed track disappears from Musikin too.

## Fixes and second probe (same day)

- **1.** `coverOf` in `src/audius.js`: a search of 1 or 2 words must be a whole part of the title (split at " - ",
  bracketed credits left out, version words and fillers ignored); a longer search must appear whole and in order.
  Second probe: the Indonesian chart finds versions for 4 of 15 songs, all of the right song except "the cure", where
  The Cure (the band) also matches; the US chart finds 11 of 15, all of the right song.
- **2.** `src/player.js`: a track that will not play skips to the next after 1.5 seconds, at most 3 times in a row,
  with a toast naming it. Checked in the browser with a dead stream first in a queue.
- **3 and 4.** `songs()` drops tracks over 20 minutes and repeats of a title by the same artist from trending, genres,
  moods, versions and radio. Second probe: 0 long tracks and 0 repeats in those lists (Ambient went from 39 to 26).
- **5.** When a search finds no version, the "nothing found" line links Hit radio Indonesia and Top 40 radio.
- Tests: 37 pass, including new ones for the matcher and `songs()`.
