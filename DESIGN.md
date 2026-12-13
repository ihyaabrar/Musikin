# Musikin DESIGN.md

Direction source: adapted from the "warm paper" wellness analysis in
VoltAgent/awesome-design-md (`design-md/oura`), chosen by the owner's brief:
clean, modern, minimal. Only the approach is borrowed (cream canvas, editorial
serif against a quiet grotesque, earth tones, one decisive action colour).
Values, fonts and components are Musikin's own. It must not read as the
music app it rebuilds (no dark-and-green, no pill-heavy chrome).

Dial: ENERGY 1 / RHYTHM 2 / MOTION 2

Owner update (2026-12-13): the brand colour is blue. The warm-paper accent and
cover palette were replaced; layout, type and the groove motif stay.

## Identity

A calm night-sky listening room. Clean, cool, unhurried. The music is the
colour; the interface stays quiet around it.

## Palette (2 core + 1 accent)

| role | light | dark | why |
| --- | --- | --- | --- |
| bg | `#f2f5fa` | `#0a1120` | cool paper by day, deep navy at night |
| surface | `#ffffff` | `#121c30` | one step up for sheets and the player |
| text (ink) | `#0e1a2e` | `#e9eff9` | blue-black ink, never pure black |
| text-muted | `#4c5a70` | `#a3b2ca` | metadata; passes AA on both surfaces |
| border | `#dbe3ef` | `#24324b` | hairlines only, no boxed cards |
| accent (cobalt) | `#1c56c9` | `#6f9fff` | the single action colour: play, active, focus |

Cover palette (generated art, logo and mood tiles only, never UI chrome):
navy `#1b2b4b`, cobalt `#2a5bd7`, teal `#23707e`, sky `#9dbcff`,
ice `#d9e5ff`, sand `#e4c78f` (the one warm note, so covers do not all read
as one blue block).

Contrast verified with `replica/design/tokens.json` and `tokens.dark.json`.

## Logo

Mark: three concentric groove arcs open to the upper right around a solid
dot, on a cobalt rounded square. It is the cover motif reduced to one shape:
a record groove and a sound wave at once. Wordmark: "Musikin" in Fraunces.
Used as the launcher icon, splash screen and sign-in screen.

## Typography

- **Fraunces** (variable serif, open licence): screen titles, track title in
  the full player. A soft editorial serif gives a "liner notes" voice that the
  rebuilt app does not have.
- **Hanken Grotesk** (variable sans, open licence): all UI, lists, buttons.
  Quiet, humanist, legible at 13px.
- Scale: 13 / 15 / 17 / 22 / 30 / 44. Titles in Fraunces weight 400, never bold.
- No uppercase tracked labels. Section labels are sentence case, 15px, muted.

## Identity motif

Generated "groove" covers: concentric arcs and a sun disc drawn from the
cover palette, seeded per collection or track. Every cover is unique, made
on the device, and doubles as the visual for the full player. No stock art.

## Shape and depth

- Radius: 4px on rows and inputs, 10px on covers and sheets, full circle on
  the main play button (the focal point) and on artist pictures, so a round
  card always means a person and a square one a collection. Search tabs are
  pill chips so they read as a switch, not as buttons that act.
- Shadow: only on floating layers (mini player, sheets, menus) to mark
  elevation. Lists and shelves are flat on paper.
- No glass, no glow. One gradient only: the header tint (below).

## Header tint

Detail pages (artist, playlist, album, collection) and the full player take
a tint from their artwork: the hue of its average colour, saturation capped
at 60%, lightness set by the theme (88% light, 16% dark). It fades from the
top of the header into the page. Purpose: each page gets its own colour, so
the user knows where they are. The fixed lightness keeps muted and accent
text AA on any hue (checked across the hue circle at full strength). With
artwork off or unreadable, the generated cover's colour is used.

## Layout

- Android only, phones first, tablets get the same layout with a content
  column max 1080px.
- Bottom navigation bar (Home, Search, Library, Settings) in the Material
  pattern: a soft accent pill behind the current tab's icon. Mini player above it.
- Edge to edge: the page runs under the status bar, with a strip in the page
  colour so text never scrolls under the clock. Bar icons follow the app theme.
- Shelves of our own collections wrap on wide screens; Audius shelves
  (playlists, albums, similar artists) always scroll sideways.
- Track lists are rows with hairline separators, not cards. Rows show a 40px
  cover except inside a collection, where every cover would be the same.
- Full player on tablets in landscape (>= 1000px): the player on the left, and on the
  right Up next, More like this and About the artist. One column on phones.
- Loading: skeletons in the shape of the rows or tiles that are coming.
- Settings: an Android-style list grouped by category (Account, Appearance,
  Playback, Audius and data, Library and backup, Delete data, About). Each group
  is a small accent title over hairline rows on one left edge: what it is on the
  left, the control on the right, every control the same width. Short
  descriptions; a note under a group only when it needs one. No section list.
  Destructive rows are in the danger colour, together in their own group.
- Reordering: a grip handle on queue rows, and on playlist rows in Edit order
  mode (like and More hide there). Drag it; arrow keys still work for hardware
  keyboards and switch access.
- Touch: press states instead of hover (hover sticks after a tap). Long-press
  a track row for its menu. Bottom sheets have a grab handle; the player and
  sheets close with a swipe down or the back button. Messages are snackbars
  above the mini player.
- Haptics: a light tick on like, a firmer one on long-press and drop. None on play, and a Settings switch turns them off.

## Motion

MOTION 2, every animation has a job:
- Page change: a short cross-fade with a 8px rise (180ms) so the new screen
  reads as new without a jump.
- Full player and sheets slide up from where they open (220ms ease-out);
  Escape sends them back down.
- Now-playing bars move only while audio plays: they are the playing signal.
- Like: the heart pops once (scale 1 to 1.25 to 1) to confirm the tap.
- Play/pause and press states: 120ms scale on press for touch feedback.
- Mini player rises in the first time something plays.
- Opening a cover: the tapped cover grows into the header of the page it
  opens (View Transitions, 300ms), so the user sees where they came from.
- Skeletons pulse slowly while Audius loads: the only sign the request runs.
- `prefers-reduced-motion` or the Reduce motion setting turns all of this into
  plain fades or nothing.

## Voice

Plain, warm, short. "Play", "Shuffle", "Add to playlist". Empty states say
what to do next. No buzzwords, no em dashes.
