# Council synthesis: UI/UX design of Musikin

Date: 2026-12-13.

This was a single-model council (council-solo):
- Five role seats: the visual designer, the UX flow and IA designer, the Android platform specialist, the states and copy designer, and the devil's advocate.
- One anonymous cross-reviewer.
- The chairman, who checked the decisive claims against the code.

All seats are the same model with different briefs. Agreement between them is role separation, not independent confirmation, so every claim below that drives a fix was checked in the files.

Files in this folder:
- `brief.md`: the brief.
- `screens/`: 18 screenshots at 375x812.
- `seats/`: the five reports.
- `cross/`: the anonymized bundle and the cross-review.

## Verdict

**About 6.4/10: between "major work" and "minor work".**

The identity is real and coherent:
- a Fraunces and Hanken pairing, a cool blue palette, groove-ring covers, and a dark theme in navy rather than black;
- the mood tiles are the strongest screen;
- the plumbing underneath is better than most Capacitor apps: native insets, the back stack, font scale, and haptics.

What holds it back is three things:

1. **Search and Home show too much, and repeat themselves.** Empty sources stack up as large serif "nothing found" blocks. Covers repeat the Audius results. The Home hero repeats as Trending #1.
2. **Several surfaces still behave like a web page:**
   - no top app bar or Up arrow on detail pages;
   - native `<select>`s;
   - "Cancel" rows in sheets;
   - a horizontal "more" icon;
   - scale-on-press instead of a state layer;
   - sheets that fade in instead of sliding up;
   - 44px targets.
3. **Coming back to music is weak.** Local search does not find liked online tracks. There is no history beyond 6 items. The nav highlight often shows the wrong tab.

## Scores (median of 5 seats)

| Part | Median | Range | A (Android) | B (States) | C (Devil) | D (Visual) | E (UX) |
|---|---|---|---|---|---|---|---|
| 1 Visual identity | 7 | 5-7 | 7 | 7 | 5 | 6 | 7 |
| 2 Layout and hierarchy | 6 | 6 | 6 | 6 | 6 | 6 | 6 |
| 3 Typography | 7 | 6-7 | 7 | 6 | 7 | 6 | 7 |
| 4 Colour and theming | 7 | 5-7 | 7 | 7 | 7 | 5 | 7 |
| 5 Components | 6 | 6 | 6 | 6 | 6 | 6 | 6 |
| 6 Navigation and IA | 5 | 5-7 | 5 | 6 | 5 | 7 | 5 |
| 7 Core flows | 7 | 6-7 | 7 | 7 | 6 | 7 | 6 |
| 8 States and feedback | 6 | 5-6 | 6 | 6 | 5 | 5 | 6 |
| 9 Copy and microcopy | 7 | 7-8 | 8 | 7 | 7 | 8 | 7 |
| 10 Android fit | 6 | 5-7 | 5 | 7 | 6 | 7 | 6 |

No part had a range of 3 points or more.

Cross-review ranking of the reports, by accuracy and usefulness:

1. Visual designer
2. UX flow
3. Devil's advocate
4. Android
5. States and copy

## Claims dropped or corrected

- Android seat: "`.recent-item:active` only changes the border". Wrong: it also scales (styles.css:556).
- Android seat: "make the nav pill a soft container". The solid pill is deliberate. It was an accessibility fix for 3:1 contrast (styles.css:117). Changing it needs a new contrast check, or DESIGN.md should be updated to match the solid pill.
- Devil's advocate: "make `.np-title` roman, as DESIGN.md specifies". DESIGN.md says nothing about italic. The italic is simply undocumented, so this is a taste call.
- Visual designer: "one track 3 times on Home". It is twice (hero and Trending #1).
- States seat: "five empty blocks" and "six Could not reach". With Jamendo off, the maximums are four and five.
- UX seat: "`.empty-title` 22px". It is 20px (styles.css:295).

Chairman checks against the code confirmed the following:

| Claim | Location |
|---|---|
| `.empty-title` is 20px serif | styles.css:295 |
| `.np-title` is italic | styles.css:344 |
| `.mini` sits 8px above the nav bar | styles.css:317 |
| `.icon-btn` is 44px | styles.css:146 |
| Sheets use `translateY(32px)` | styles.css:532 |
| The "more" icon is horizontal | icons.js:13 |
| The auth note says passwords "cannot be reset" | authview.js:35 |
| The mood action focuses `#q` | main.js:773 |
| The hero is `trending[0]`, and Trending uses `slice(0, 6)` | views.js:164, 231 |
| The local search only matches generated tracks and imports | views.js:313 |
| The nav section is decided by route type | main.js:143 |

## Disagreements (for you to decide)

1. **Synth collections: promote or demote?**
   - The visual designer wants them higher: they carry the groove motif.
   - The devil's advocate wants them demoted to one Library row: 6 collections of 5 tracks, 40-64 s each, feel like padding.
   - The facts support demoting the content and keeping the motif in the chrome.
2. **The account wall on first run.** The devil's advocate says a local-only account whose password "cannot be reset" makes people uninstall, and that the app should open straight to Home. That changes how the app is built, so it is your call.
3. **Covers that repeat the Audius results.** Three seats call it duplication. The chairman removed the deduplication on purpose in the last change, so the covers list is complete. The middle ground is to keep "Covers and versions" complete and take those covers out of the Audius Tracks list instead.
4. **The header tint.** The visual designer finds the 8x8 average greyish or wrong. Two seats like it in the dark Archive page. The average is what DESIGN.md specifies, so changing it is a spec change.
5. **The nav pill: solid or soft.** See "Claims dropped or corrected" above. The chairman recommends keeping the solid pill and updating DESIGN.md.

## Prioritized fix list

Effort: S = under an hour, M = a few hours.

| # | Severity | Fix | Location | Effort | Seats |
|---|---|---|---|---|---|
| 1 | High | Search: hide sources that return nothing. Add one muted line at the end ("Nothing on Openverse, the Internet Archive or radio"). Inline empty states become small sans, not 20px serif | views.js `moreResults`, `remoteBlock`; styles.css:295 | S | B C D E |
| 2 | High | Drop "Nothing in your collections or files matches…" when online results exist | views.js:320 | S | B C E |
| 3 | High | Covers: keep "Covers and versions" complete and remove those covers from the Audius Tracks list (see disagreement 3) | views.js `audiusResults`, `moreResults` | S | B C E |
| 4 | High | Detail pages: a sticky top app bar with a back arrow (`goBack()`) and a title that appears on scroll | views.js `detailHead`, `artist`, `audiusSet`, `archiveItem`; styles.css | M | A E |
| 5 | High | Nav highlight follows the tab the page was opened from, not the route type | main.js:143-145 | S | E |
| 6 | High | Local search also finds liked, downloaded, playlist and recent tracks, under "In your library" | views.js:313 | S | E |
| 7 | Medium | Home: Trending starts at `ids.slice(1, 7)` while the hero shows #1. Put personal content (Jump back in, Because you liked, Your playlists) before global shelves | views.js:164, 229-236 | S | C D E |
| 8 | Medium | "Jump back in" uses the standard track row (like, More, long-press) instead of boxed cards | views.js:203; styles.css:193-199 | S | C D E |
| 9 | Medium | Mini player: 1-line title. Close the 8px gap above the nav bar (fill it, or sit flush) | main.js:334; styles.css:315-317 | S | A D |
| 10 | Medium | Shelves keep their 16px gutter when snapping (`scroll-padding-inline`) | styles.css:203-206, 594-597 | S | D |
| 11 | Medium | Remote artwork: a neutral placeholder (not the "yours" ring cover) and a fade-in on load | views.js:36; main.js `decorate` | S | C D |
| 12 | Medium | Credits: one source-aware credit sentence per screen. Fix the wrong credits on artist, set and radio pages. Remove the Home footnote stack (Settings > About has them) | views.js:148-150, 216-219, 434, 495, 532 | S | B C |
| 13 | Medium | Errors: "{source} is not answering right now" when online. Offline, one line and one Try again for all sources | views.js:119 | M | B |
| 14 | Medium | Android controls: remove the Cancel rows in sheets. Use the vertical "more" icon. Speed, sleep and theme become rows or chips that open a sheet. Remove the chevrons in Settings | main.js:511, 532, 948; icons.js:13; views.js:584-590, 680-681; styles.css:499 | M | A C |
| 15 | Medium | Sheets slide up from off-screen. The grab handle stays outside the scroll. The page behind does not scroll | styles.css:532-535 | S | A |
| 16 | Medium | Touch: 48px icon buttons, a 48px seek hit area, an 80dp nav bar. A pressed state layer instead of scale on rows and menu items | styles.css:105-117, 146, 348, 555-556 | M | A |
| 17 | Low | Radio rows: drop the "Live radio" prefix. Show the country name and up to two tags. Add a small LIVE badge | freemusic.js:128; views.js `trackRows` | S | B |
| 18 | Low | Track menu: one disabled "Save for offline" row with "Streaming only" for every source that cannot download, instead of a note between rows | main.js:507-508 | S | B E |
| 19 | Low | Mood tiles do not focus the search field (the keyboard covers the results) | main.js:773 | S | C |
| 20 | Low | Album pages (Archive, Audius albums) do not repeat the cover on every row | views.js archiveItem, audiusSet | S | D |
| 21 | Low | Search placeholder: "Songs, artists, albums or radio". One honest line that big-label originals are not here, but covers are | views.js:258 | S | C E |
| 22 | Low | Save button on Internet Archive albums, listed in Library | views.js:446-447 | M | E |
| 23 | Low | "Recently played" page from Library and from Jump back in | views.js, main.js | M | E |
| 24 | Low | Small copy: one radio toast, not two. `notFound` offers Home too. No snackbar for speed changes. Undo is a text button, not underlined | main.js:738-742, 831; views.js:627; styles.css:405 | S | A B |
| 25 | Low | Clean up the CSS rules defined twice | styles.css:139/464, 584/707, 685/719 | S | D |
| 26 | Low | `webContentsDebuggingEnabled` false for release builds | capacitor.config.json:7 | S | A |
| 27 | Decision | Open straight to Home without an account (disagreement 2) | main.js, authview.js | M | C |
| 28 | Decision | Demote the synth collections, and move the groove motif into the chrome (disagreement 1) | views.js home, search | M | C D |
| 29 | Decision | Header tint weighted by saturation, with no tint for grey or unreadable art (disagreement 4) | main.js:229-238, 375 | S | D |
| 30 | Decision | Drop the italic from the full-player title | styles.css:344 | S | C D |

## What to keep

- The palette, the type pairing and the groove covers. The mood tiles are the model for other surfaces.
- Rows that hold up against messy real titles (Korean, brackets, long remix names).
- The dark theme in navy.
- The back stack:
  - sheets close first, then edit mode ends, then the page goes back;
  - Home goes to the background so the music keeps playing;
  - scroll position is restored on back.
- Undo on destructive toasts. Confirm dialogs that name the consequence.
- Calm, plain copy, and empty states that say what to do next.
- Native insets, font scale, Custom Tabs, the share sheet and media session.
- "Covers and versions" as an honest answer to the catalogue gap.

## Not checked by anyone

- All motion, haptics and swipe feel. Screenshots cannot show them.
- Real device insets, and predictive back.
- Tablet and landscape layouts.
- The sign-in screen visually, and offline or error states rendered on screen.
