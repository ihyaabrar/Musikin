# Musikin DESIGN.md

Direction source: the owner's Google Stitch redesign, "Musikin 3D Spatial
Audio" (2026-12-13). It replaces the earlier warm-paper direction. Values,
fonts and components below follow that redesign, adapted where Musikin has no
matching feature or where accessibility needs more (48px targets, AA text).

Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

## Identity

A calm listening room with depth. Cool blue surfaces, white cards that lift
off the page, and a navy to cobalt to teal gradient for the moments that
belong to the music: the player, a playlist or artist header, sign-in.

## Palette

| role | light | dark | why |
| --- | --- | --- | --- |
| bg | `#f8f9ff` | `#0b1c30` | cool blue-white by day, deep navy at night |
| surface (cards) | `#ffffff` | `#1b2a4a` | track rows, library cards, settings groups |
| surface-low | `#eff4ff` | `#213145` | press states, the sign-in switch |
| text | `#0b1c30` | `#f3f6ff` | blue-black ink, never pure black |
| text-muted | `#434655` | `#cbdbf5` | metadata; AA on bg and cards |
| border | `#e3e5ef` | `#2c3b5e` | hairlines around cards |
| border-strong | `#c4c5d7` | `#364466` | cards and hairlines; chips and genres use border-input for a 3:1 edge |
| border-input | `#747686` | `#8a9bbd` | fields and switches, 3:1 against the page |
| accent | `#0037b0` | `#a9e9fe` | links, active icons, focus ring |
| solid | `#1d4ed8` | `#1d4ed8` | play button, active tab, solid buttons, white text on it |
| navy | `#1b2a4a` | `#364466` (mini) | the mini player and the profile avatar |

Brand gradient: `#1b2a4a` to `#1d4ed8` to `#206678`, white text on it
(muted text at 82% white stays AA on every stop).

Mood tiles: chill `#1b2a4a`, focus `#2558d4`, night `#22687a` (white text),
happy `#9db4f8` (text `#001848`), workout `#dfc086` (text `#261900`).
A tile shows artwork from `src/assets/mood-<name>.webp` when that file exists,
faded into the tile's own colour at the label corner so the label keeps the
checked contrast; a tile without artwork keeps the groove rings.

Daily Discovery on Home: a brand-gradient card that starts a radio mix seeded by
one of your own liked or recent tracks (a different one each day), or by a
trending track before you have any. It shows only online, with the headphones
artwork from the Stitch design. A small "Audius online" pill beside the greeting
appears once Audius has answered this session.

## Logo

Mark: three concentric groove arcs open to the upper right around a solid
dot, on a cobalt rounded square. Wordmark: "Musikin" in Poppins
700. On sign-in the mark sits on a translucent tile over the brand gradient.

## Typography

One family, **Poppins** (open licence, bundled with the app: no font CDN on
Android). Owner's choice: one geometric face for the whole app, so every
screen reads the same. Only the Latin subset ships, in 400, 500, 600 and 700.

- Screen titles 700, 30/36; section headings and the player's track title
  600, 20/26; mood tiles 600, 20px.
- UI, rows, buttons and body text 400 to 600, 15px, metadata 13px.
- Durations, seek times and row numbers use tabular figures, so numbers line up.
- Sentence case everywhere. No uppercase labels except the small LIVE badge.

## Identity motif

The groove ring of the logo: covers drawn on the device for the user's own
playlists are one flat tone with a single ring. The four built-in lists
(Liked songs, On this device, Downloads, Recently played) each have their own
hue and icon on a two-tone tile (heart, phone, download, clock), so they are
told apart at a glance in Library.
Music from outside whose artwork is missing, or will not load from any Audius
host, gets a note cover: the same two-tone tile with a white note, in one of six
brand hues picked from the track, so a row never shows an empty box.
The record returns on Home and in the player: a vinyl disc that peeks out of
the cover's sleeve. Musikin plays only real music; it makes none of its own.

## Shape and depth

- Radius: 8px on small covers, 12px on tiles, 16px on track rows and fields,
  24px on cards, the hero, mood tiles, sheets and the player cover. Buttons,
  chips, the search field and the active tab are full pills. Artist pictures are
  round, so a round picture always means a person.
- Shadow: soft and blue-tinted on cards that float (hero, library cards),
  a coloured shadow under solid buttons, a soft upward one on the bottom panel. Rows have only a hairline.
- No blur anywhere. Where something sits over a gradient (the player's Up next card, the Back button over a gradient header) it uses a translucent white tint; the player cards keep muted text at 90% white so it stays AA over the teal end.

## Gradient headers

Artist, playlist, album and list pages open with the brand gradient, white
type and a rounded foot, with the cover or avatar on it. The player uses the
same three colours top to bottom. Purpose: the music's own pages feel like a
different room from the lists that lead to them. The gradient is fixed, so
contrast is checked once instead of per artwork.

## Layout

- Android only, phones first, tablets get the same layout with a content
  column max 1080px. Page margin 20px, 28px between sections.
- One solid panel at the foot of the screen, rounded at the top, holds the
  mini player and the tabs (Home, Search, Library, Settings; the current one a
  filled cobalt pill). Owner feedback: two separate floating bubbles with the
  page showing between them felt busy, so nothing scrolls into view around
  them. The tab a page was opened from stays lit. The mini player is a dark
  navy card at the top of the panel, one line of title, with a thin progress line.
- Pages under a tab have a top app bar: Back (a translucent circle over a
  gradient header) and the page title fading in once the heading scrolls away.
- Home: a hero card for the week's most played track (a flat 112px cover with
  the record peeking out and the title beside it; Play and Start radio on one
  line across the foot of the card on phones; no tilt), then Daily Discovery,
  then the user's own things
  (Jump back in, Because you liked, Your playlists), then online shelves:
  Top songs in Indonesia (a numbered chart; a tap opens a search for covers),
  Hit radio Indonesia, Top songs in the US, Top 40 radio in the US, then
  Audius, Jamendo and live radio. No footnotes on Home, with one exception:
  each chart says in one line that it comes from Apple Music and what a tap
  does, because nothing in it plays directly. Each other screen has at most
  one credit. A chart that fails to load is left out, not shown as an error.
- Track lists are white rounded cards with a hairline, 8px apart: 48px cover,
  title, then "Artist · 3:24" with the length in mono. Inside an album the
  cover is left out. Radio rows show a LIVE badge, the country and tags.
- Search: a pill field with a soft shadow, recent searches as chips, mood
  tiles in two columns (the last one full width), genres as chips. Sources that
  found nothing are named in one muted line at the end.
- Library: New playlist and Import files as pill buttons, then cards in two
  columns, each a cover tile, the name and its count.
- Settings: groups as white cards under a small accent title, hairlines
  between rows, the control on the right, no chevrons. Theme, speed and sleep
  timer show their value and open a bottom sheet of choices.
- Empty states are a centred card with what to do next.
- Edge to edge: the page runs under the status bar, with a strip in the page
  colour so text never scrolls under the clock.
- Full player on tablets in landscape (>= 1000px): the player on the left, Up
  next, More like this and About the artist on the right.
- Loading: skeleton cards in the shape of the rows or tiles that are coming.
- Touch: 48px targets. Press states instead of hover. Long-press a row for its
  menu; the More icon is vertical. Sheets have a grab handle, no Cancel row,
  and close with a swipe down, a tap outside or Back. Snackbars sit above the
  mini player.
- Haptics: a light tick on like, a firmer one on long-press and drop. None on
  play, and a Settings switch turns them off.

## Motion

MOTION 2, every animation has a job:
- Page change: a 380ms fade with a 14px rise, so the new screen reads as new.
- State changes (tabs, buttons, chips, cards, switches) use a light spring,
  `cubic-bezier(0.34, 1.56, 0.64, 1)` at 180ms, as touch feedback.
- The player's record slides out from behind the cover while audio plays and
  its sheen turns; it slides back when paused. It is the playing signal there,
  as the bars are on the current row.
- Sheets slide up from below, the player rises from 32px.
- Like: the heart pops once.
- Opening a cover: it grows into the header of the page it opens.
- Skeletons pulse slowly while a source loads.
- `prefers-reduced-motion` or the Reduce motion setting turns all of this into
  plain fades or nothing.

## Voice

Plain, warm, short. "Play", "Shuffle", "Add to playlist". Empty states say
what to do next. No buzzwords, no em dashes.
