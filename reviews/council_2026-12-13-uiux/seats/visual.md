SEAT: Visual designer
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Visual identity | 6 | The shell is specific: Fraunces, cool paper, cobalt. But on Home, third-party art takes up most of the screen, and the groove covers (the motif) sit last, under Fox News Radio (views.js:208, shot 03) | Move Collections above the Audius block, or into the hero when there is no history |
| 2 Layout and hierarchy | 6 | Home shows one track 3 times: as the hero, as Trending #1, and in the mini player and Jump back in (views.js:164, :231, shots 01-02). Shelves lose their 16px gutter (shots 02, 03) | Start Trending at `ids.slice(1,7)` when the hero is shown. Gutter fix in issue 4 |
| 3 Typography | 6 | The full-player title is italic, which DESIGN.md never mentions (styles.css:344). Hangul falls back to a non-serif face inside it (shots 12, 18). The type scale has drifted to 12/14/16/20/26/32/34/40 | Drop `font-style: italic`. Snap `.empty-title` 20 to 17, `.set-h` and `.np-opt` 14 to 13, `.np-title` 26 to 22 when the title is over 40 characters |
| 4 Colour and theming | 5 | The header tint reads grey or wrong. Issue 1 | Issue 1 |
| 5 Components | 6 | Jump back in (`.recent-item`, styles.css:193-199, 663-666) and player sections (`.np-card`, :673) are boxed cards, against "rows, not cards". Two row systems sit side by side on Home (shot 01 against 02) | Make `.recent-item` a hairline row like `.row`: no surface, no border, 48px art. Make `.np-card` an unboxed section with a top hairline |
| 6 Navigation and IA | 7 | Search runs 6 stacked source sections, mostly empty at the bottom (shot 07) | Collapse empty sources (issue 3) |
| 7 Core flows | 7 | Mostly outside my lens. Like and More are reachable on every row | Not checked in depth |
| 8 States and feedback | 5 | Artwork paints over its placeholder with no fade, and the placeholder looks like a user playlist (shot 11) | Issue 2 |
| 9 Copy and microcopy | 8 | Plain and warm. "Most played on Audius this week" is long for a label (views.js:169) | Change it to "Top on Audius this week" |
| 10 Android fit | 7 | An 8px strip of content shows between the mini player and the nav bar (styles.css:317, shots 01, 04). Underlined links look like the web (`.link`, :427) | Issue 5. Use accent-colour text for `.link` "Show all" and keep the underline only in prose |

TOP 5 ISSUES (most severe first):
1. The header tint reads dirty grey or invents a hue. The tint is the average of an 8x8 sample (main.js:233-238). Most real artwork averages to near-grey, so the light theme gets a neutral grey band over blue paper and the dark theme a charcoal band over navy (shots 12, 14, 18). Internet Archive and radio art can't be sampled (views.js:20), so their tint comes from a random generated cover. In shot 17 a teal header sits over a white and blue photo. The player also first tints from the placeholder's fill (main.js:375), then jumps to the sampled colour. Fix: weight each pixel by its saturation when you average, or take the most saturated bucket. When the resulting saturation is under about 12%, or the art can't be sampled, set no tint and use the paper colour. Never use the placeholder's fill as the tint. Effort: S.
2. Remote artwork loading looks broken. The placeholder is `plainCover` (views.js:36), the single-ring "yours" cover from covers.js:26-31, so every loading Audius track looks like a user playlist. The image then paints in from the top over it (shot 11). Fix: use a neutral placeholder for remote art: `var(--border)` and a small note glyph. Set `img{opacity:0;transition:opacity .2s}` and add an `is-loaded` class on load in `decorate()`. Effort: S.
3. Empty-source wall in Search. Each empty source renders `empty()` with a 20px serif title (views.js:93, :292-297, styles.css:295). That is louder than the 17px sans section heading above it, so the hierarchy is inverted (shot 07). Fix: in `moreResults`, drop sources that return none and add one muted 13px line at the end, such as "Nothing on Openverse, the Internet Archive or Radio Browser." Effort: S.
4. Shelves hug the left edge. `.shelf` and `.shelf-x` use `scroll-snap-type: x mandatory` with padding but no `scroll-padding`. The first tile snaps to x=0 and loses the 16px gutter (styles.css:203-206, 594-597, shots 02 and 03: "NWO HITS" and Collections at the edge). Fix: add `scroll-padding-inline: calc(16px + var(--safe-l))` to both. Effort: S.
5. The mini player is crowded and floats over visible content. It reuses `.row-title` with its 2-line clamp (main.js:334), so it shows 3 lines of text. Content also shows through the gap below it (styles.css:317). Fix: `.mini .row-title{-webkit-line-clamp:1}`. Then either set `bottom: var(--tab-h)` with square bottom corners, or add an 8px band in the page colour behind it. Effort: S.

Also:
- Album rows repeat the album cover 12 times (shot 17), against DESIGN.md's "no cover inside a collection". Pass `{art:false}` at views.js:448 and for album-kind sets at :530.
- Library rows are inset 8px from the 16px edge (`.lib-item` padding, styles.css:260, shot 08). Add `margin-inline:-8px`.
- In styles.css, `.btn-solid` (:139 and :464), `.btn.is-on` (:584 and :707) and `button.link` (:685 and :719) are each defined twice, and the later copy wins. Delete the first copies.

WHAT IS GOOD (keep it):
- The palette and type pairing are coherent and unlike Spotify. Fraunces display titles (`.display`, `.title`) over Hanken rows give the "liner notes" voice.
- The mood tiles (shot 04) are the best screen: the cover palette, groove rings in the corner, a serif label, and the sand tile breaking up the blue. Use them as the model for other surfaces.
- The generated groove covers (covers.js:6-24) are distinct and on-brand.
- Rows hold up against messy real titles. The 2-line clamp with `overflow-wrap:anywhere` kept Korean, 【】 brackets and long remix names inside their rows (shots 01, 05, 06). Ragged row heights are a fair price for large-text support.
- The dark theme holds up (shots 16-18): navy, not black, and the pale cobalt play button with a dark icon stays the focal point.
- Settings (shots 09-10) reads as a real Android preference list: accent group titles on one left edge.
- The track sheet (shot 15) is clean, with a grab handle, hairlines and muted icons.
- One round play button per screen as the focal point works.

NOT CHECKED:
- Motion: page fade, sheet slide, view-transition cover growth, heart pop, skeleton pulse. Screenshots can't show it.
- Touch, press states and haptics.
- The dark theme for Search, Library, Settings, the sheets and the mood tiles. No screenshots.
- Tablet and landscape layouts (≥640px and ≥1000px).
- Artist pages, the banner, and the round-versus-square tile rule in practice.
- Large system font sizes. Real contrast of the tint across hues. Long album titles on detail pages beyond shot 17.
- Whether Android's system serif fallback for Hangul differs from the dev browser's.

Not checked: the scroll-snap cause in issue 4 is inferred from the CSS and shots 02-03, not tested on a device.
