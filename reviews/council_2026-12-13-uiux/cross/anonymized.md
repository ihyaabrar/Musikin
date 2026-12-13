=================== Response A ===================
SEAT: (hidden)
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Visual identity | 7 | Character is real, but the outlined 4px "Shuffle"/"Start radio" buttons next to the round play button read as web-form buttons (`.btn` styles.css:130; screens 01, 14) | Keep the non-pill rule, but make the secondary action a tonal button (soft accent fill, no border) so it reads as a control, not a form input |
| 2 Layout and hierarchy | 6 | There is an 8px gap between the mini player and the nav bar, and page content shows through it (`.mini` bottom +8px, styles.css:317; screens 01, 05, 09) | Attach the mini player flush to the nav bar on a solid `--bg` band, or fill the gap |
| 3 Typography | 7 | When a detail page scrolls, its Fraunces title scrolls away and nothing replaces it (screen 14) | Show the title in a small top app bar on scroll (Top issue 1) |
| 4 Colour and theming | 7 | The status-bar strip is flat `--bg` (`.app::before`, styles.css:63), so on a real inset it cuts across the `.tinted` header gradient (screen 17) | Give the strip the page's `--tint` on tinted pages, or let the top app bar own that area |
| 5 Components | 6 | Web controls appear where Android uses list items, dialogs and sheets: bordered `<select>`s, boxed radios, chevrons, a Cancel row, a horizontal "..." icon | See Top issue 3 |
| 6 Navigation and IA | 5 | Detail pages have no up arrow or top app bar. The system Back is the only way out (main.js:268) | Top issue 1 |
| 7 Core flows | 7 | Play and like are 1 tap and add to playlist is 3, which is fine. Search: the field scrolls away with the results (`.search`, styles.css:265) | Make `.search` `position: sticky; top: var(--safe-t)` on a `--bg` background, with a 48dp clear button |
| 8 States and feedback | 6 | The snackbar's Undo is underlined like a web link (`.toast-btn`, styles.css:405). Some snackbars are just noise ("Playback speed 1.25x", main.js:831) | Show Undo as a text button in inverse-accent colour with no underline. Drop snackbars for changes the user can already see on screen |
| 9 Copy and microcopy | 8 | Small: sheets end in "Cancel", an iOS idiom (main.js:511, 532, 948) | Remove it (Top issue 3) |
| 10 Android fit | 5 | The plumbing is strong, but the surface still behaves like a web page: no ripple, scale-on-press, 44px targets, sheets that fade in | Top issues 2, 4 and 5 |

TOP 5 ISSUES (most severe first):
1. No top app bar or up navigation on detail pages (collection, playlist, Audius list, artist, Internet Archive item, Audius set; views.js detail heads; main.js:268 "system Back is the only way back"; screens 14, 17). After scrolling, the user loses both the title and the way out. With gesture navigation, Back is not discoverable. Fix: add a sticky 64dp small top app bar to those views. It holds the existing `back` icon (icons.js:32) as a 48dp button that calls `goBack()`, plus the title. The title fades in once the `h1` leaves the viewport (IntersectionObserver). The bar is transparent at the top and fills with `--tint` mixed into `--bg` when scrolled, which also fixes the status-strip clash. Effort: M.
2. Press feedback is iOS/web, not Material (styles.css:555-556 `scale(0.96)` on `.btn`, `.icon-btn`, `.menu-item`, `.recent-item`; `--hover` at 5%, styles.css:12; `.recent-item:active` only changes the border, :198). On a row, the pressed area stops before the heart and the more button (`.row-main:active`, :229). Fix: drop the scale on rows and menu items. Use an M3 state layer: pressed at 10% of `--text`. Add a ripple with one delegated `pointerdown` handler that sets `--rx/--ry`, plus a `::after` radial-gradient that expands over 300ms. Highlight the whole row with `.row:has(.row-main:active)`. Effort: M.
3. Web form controls where Android uses lists, dialogs and sheets. Concrete swaps:
   - Settings `<select>` for speed and sleep (views.js:589-590; styles.css:489, 518; screen 09): make each an `actionRow` that shows the current value as its subtitle and opens a radio list in the `#menu` sheet.
   - Theme radios in bordered boxes (views.js:584): use an M3 connected segmented button, or the same row-plus-sheet pattern.
   - Player footer "1x ⌄ / Off ⌄" selects (views.js:680-681; screen 12): use icon buttons with a value label that open a sheet.
   - Trailing chevrons on Settings actions (`.set-chev`, styles.css:499): remove them. Android settings rows do not use chevrons.
   - "More" icon drawn as horizontal dots (icons.js:13): use vertical more_vert.
   - "Cancel" rows in sheets (main.js:511, 532, 948; screen 15): remove them. Make `.sheet-grab` a focusable button labelled "Close" for TalkBack.
   Effort: M.
4. Sheets, the player and the mini player do not move or respond to touch like Android:
   - Sheets and the player rise only 32px and fade (styles.css:532, 535). An M3 sheet slides in from fully off-screen. Fix: `.sheet:not([open])` and its `@starting-style` use `translateY(100%)`.
   - The grab handle sits inside the scrolling dialog, so on a long menu it scrolls away. Fix: wrap the content in `.sheet-scroll { overflow-y: auto }` and keep the handle outside it.
   - No `overscroll-behavior: contain` on dialogs, and no `html:has(dialog[open]) { overflow: hidden }`, so the page behind a sheet may scroll.
   - The mini player cannot be swiped up to open the player or swiped sideways to skip. The swipe code only handles swipe-down-to-close (main.js:1064-1091). Fix: extend the same pointer handler to `.mini-open`.
   Effort: M.
5. Touch targets and bar sizes are below Material 3:
   - `.icon-btn` is 44px (styles.css:146). The heart and more buttons on every row are 44px, side by side. Make them 48px.
   - The nav bar is 64px with `.tab` at a 44px minimum (styles.css:105, 112). Make it 80dp.
   - The seek slider is 28px tall (styles.css:348), which makes it hard to drag. Make the hit area 48px and keep the 4px track.
   - The nav indicator is solid accent (styles.css:117), but DESIGN.md asks for a soft pill. Use a soft accent container with a filled icon on the active tab and outlined icons on the inactive ones.
   - The nav bar is `--bg` with a hairline top border (styles.css:107-108). Material 3 uses a slightly raised surface and no border.
   Effort: S.

Also:
- Predictive back: the Capacitor `backButton` listener (native.js:28) always takes the gesture, so on Home (main.js:1013) the user gets `minimizeApp()` instead of the system back-to-home preview (targetSdk 37). A fix needs native work: disable the callback when JS reports "nothing to pop". Not checked on a device.
- `webContentsDebuggingEnabled: true` (capacitor.config.json:7) should be false in release builds.

WHAT IS GOOD (keep it):
- MainActivity measures the real WebView overlap and passes it to CSS as `--app-inset-*`, with Capacitor and `env()` fallbacks (MainActivity.java:54-76; styles.css:21-24). The WebView follows the system font scale (:38-49). This is better than most Capacitor apps.
- Back order is right: top dialog first, then edit mode, then a main tab goes to Home, and Home sends the app to the background so music keeps playing (main.js:1004-1017). Scroll position is restored on Back (:287). Tapping the current tab scrolls to the top (:1020).
- Long-press on a row opens its menu with a haptic tick. Text selection and the WebView's own long-press menu are suppressed (styles.css:59, main.js:1049).
- The full player closes with the down chevron, Back or swipe-down. The sheets have grab handles.
- Snackbars sit above the mini player, carry Undo, and move into the top dialog when one is open (main.js:47-67).
- The tab bar and mini player hide while the keyboard is up (main.js:1027-1036).
- Android integration: system share sheet, Custom Tabs for links, system bar icons follow the app theme (native.js:13), media session controls, night splash drawables.

NOT CHECKED:
- All motion, ripple feel, swipe thresholds, long-press timing and haptics. Screenshots cannot show these.
- Real inset values. The screenshots have zero insets, so the status strip and the nav-bar padding are not visible in them.
- How the WebView renders the native `<select>` dialogs on a device.
- Predictive back behaviour, and whether a white flash appears between the splash and the WebView in dark theme.
- Landscape and tablet layouts, and TalkBack.
- Whether the scrollbar seen in screen 12 also appears in the WebView on a device. It is probably a desktop dev-build artifact.

=================== Response B ===================
SEAT: (hidden)
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Visual identity | 7 | Serif empty-state titles add a lot of type noise once several stack up (07) | Keep serif for real titles only. Make empty states sans and muted |
| 2 Layout and hierarchy | 6 | Search results stack five empty blocks with 28px padding plus 32px gaps (07; styles.css:294, 426) | Collapse sources that return nothing into one line (see issue 1) |
| 3 Typography | 6 | `.empty-title` is 20px serif (styles.css:295), louder than its own 17px `.section-h` (styles.css:91). "No stations found" outranks "Radio stations" | Inline empty states: 14px sans, `--muted`. Keep 20px serif only for full-page empties |
| 4 Colour and theming | 7 | Player error is 13px muted grey (styles.css:357) | Use text colour plus an icon for the error state |
| 5 Components | 6 | Menu notes sit between action rows (15; main.js:508, 520) | Show a disabled "Save for offline" row with a "Streaming only" subline |
| 6 Navigation / IA | 6 | "Covers and versions" repeats the Audius track hits (05 vs 06: same violin cover first) | Remove ids already shown in `search:` from `covers:` (views.js:292) |
| 7 Core flows | 7 | First line after typing is a failure message (05; views.js:320) | Drop that line when remote results exist |
| 8 States and feedback | 6 | Errors for multiple sources stack, and each blames the user's connection (views.js:118-120) | Write errors per cause and offer one retry for all (issue 2) |
| 9 Copy and microcopy | 7 | Credit footnotes are repeated, sometimes inaccurate, and wordy (views.js:148-150, 216-219) | Use one source-aware credit line (issue 3) |
| 10 Android fit | 7 | Not my lens. Toast placement above the mini player and sheet looks right in code (styles.css:400-401) | n/a |

TOP 5 ISSUES (most severe first):
1. Search results with empty sources read as a wall of failure: 07; `moreResults` views.js:288-298; `remoteBlock` views.js:123. Each source draws a full `empty()` block. Every block repeats the source name its heading already gives ("From Openverse" / "No tracks found on Openverse") and adds a hint. Fix: in `moreResults`, pass `none: null` so empty sources render nothing. Hide the heading of any section that comes back `ready` and empty. When all have settled, add one muted line at the end: "Nothing on Openverse, the Internet Archive or radio for "x"." Also rename "Albums and concerts on the Internet Archive" to "From the Internet Archive", because it wraps to two lines in 07. Effort: S.
2. Error copy is wrong when only one service fails: views.js:119, 442, 465, 521. "Check your internet connection" shows while the phone is online and Audius loaded fine. Offline, the search page can show up to six "Could not reach X" blocks, each with its own "Try again", under an offline bar that already explains (index.html:12). Fix: if `navigator.onLine`, say "{host} is not answering right now." If offline, show nothing per source except one line: "Online sources come back when you reconnect." On search, show a single "Try again" that retries every failed key. Effort: M.
3. Credit footnotes for five sources are piled up and partly wrong: views.js:148-150, 216-219, 434, 495, 532. Home can stack four footnotes. Each has `margin-top: 48px` (styles.css:125), so they drift apart. "Musikin is not affiliated" appears three times on one screen. `audiusCredit` says "Trending and genre tracks" on artist and playlist pages, where that is false. The Live radio list (views.js:434) credits Openverse and the Internet Archive, which play no part there. Fix: one `credit(sources)` helper builds a single sentence for the sources actually on screen: "Music from Audius and Radio Browser. Musikin is not affiliated with them." Fold the collections note into the same paragraph. Add `.footnote + .footnote { margin-top: 8px }` for any that remain. Effort: S.
4. Live-radio rows repeat themselves and show raw data: 03; freemusic.js:128. Five rows under the "Live radio" heading each begin "Live radio, US, ...". Then come raw lowercase tags ("1930, 1940", "choral, christian"). On the player the sub line becomes "Live radio, US, news · on Radio Browser". Fix: put country and up to two tags in the subline, with the country name from `Intl.DisplayNames`. Mark "live" with a small LIVE badge in `.row-sub`, because `.row-dur` is hidden on art rows (styles.css:240). Leave the word out under a "Live radio" heading. Effort: S.
5. Track menu notes break the list and are inconsistent: 15; main.js:508, 520. A grey sentence sits mid-list between "Go to artist" and "Share". It blames the artist ("has not allowed downloads"). Openverse, Archive and radio tracks get no note at all. Downloads repeats the same sentence twice on one screen: the header subline (views.js:420) and the empty body (views.js:421). Fix: for every remote source that cannot download, show a disabled "Save for offline" row with the subline "Streaming only". Cut the Downloads empty body to "On an Audius track, choose Save for offline." Effort: S.

Smaller points:
- `statusText` (views.js:720) offers only "Press play to try again". Add a "Skip" link for dead streams.
- Toasts quote titles inconsistently: main.js:643 uses quotes, main.js:618 does not. Pick quotes.
- `notFound` (views.js:627) says "library or home" but offers only a Library button.
- Radio start fires two toasts back to back (main.js:738, 742). Drop "Starting radio".

WHAT IS GOOD (keep it):
- Skeletons are shaped like the content and named by host for screen readers (views.js:106-111). Animation stops under reduce motion (styles.css:697-698).
- Undo on destructive toasts (main.js:618, 623, 675, 751, 785). Toast timing scales with message length (main.js:66).
- Confirm dialogs have specific titles, honest consequences and verb buttons ("Delete playlist", "Remove downloads"), with Cancel focused (main.js:483-488).
- Storage and permission errors say what to do next (main.js:649-651, 729-731, 904-906).
- The tone is calm and plain throughout, with no exclamation marks or cute filler. Empty states usually point to the next action (views.js:401, 407, 414).
- The offline bar names exactly what still works (index.html:12). Settings repeats that rule as a group note (views.js:597).
- Settings About lists each source with one honest line (views.js:615-621). The footnotes should copy that model.

NOT CHECKED:
- Motion: toast entry, skeleton pulse, sheet transitions.
- Real offline and partial-failure rendering. I judged it from code only, with no screenshot of the error state.
- Dark-theme versions of empty, error and toast states.
- How toasts look over the player and sheets on a real device.
- Copy at larger system font sizes, and in non-English locales (RADIO_TOP country detection).
- How liked radio stations read inside "Liked songs".

=================== Response C ===================
SEAT: (hidden)
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Visual identity | 5 | The groove motif only appears on synth collections, mood tiles and fallback covers. The screens people use most (Home, search, player: 01, 05, 12, 16) look like a generic navy-and-blue player with a serif H1 | Put the motif into the chrome: groove rings behind the Home hero, a groove-ring progress indicator on `.mini`, rings in the player header tint |
| 2 Layout and hierarchy | 6 | Home order puts global content (hero, Trending) above personal content; "Because you liked" sits under Trending (views.js:229-236) | Order: resume, Jump back in, Because you liked, then Trending |
| 3 Typography | 7 | `.empty-title` 20px Fraunces (styles.css:295) is bigger than the section headings it sits under, so "nothing found" outranks real content (07). The italic `.np-title` (styles.css:344) is outside DESIGN.md | Use 15px muted sans for inline empties. Make `.np-title` roman, as DESIGN.md specifies |
| 4 Colour and theming | 7 | When artwork loads late, the high-contrast generated cover switches abruptly to the real art (11) | Fade the `img` in on load (opacity 0, then 1). Use `plainCover` tones under remote art |
| 5 Components | 6 | Two row languages on one screen: boxed `.recent-item` (styles.css:193-198) next to hairline `.rows`, plus boxed `.np-card` (styles.css:673). Both break "no boxed cards" | Render Jump back in with `trackRows` or as a tile shelf. Drop the `.np-card` border and background |
| 6 Navigation and IA | 5 | Five sources plus synth plus files, with no source model. A search stacks 6 sections (views.js:288-298). Mood tiles run a keyword search for "Calm" (main.js:768-773) | Use one ranked results list with source badges. Moods open a curated list |
| 7 Core flows | 6 | You must create an account before hearing a note (main.js:1097, authview.js:14) | Open straight to Home. Make the profile optional |
| 8 States and feedback | 5 | Three stacked empty states fill a full screen with "nothing" (07) | Hide sources that return nothing. Add one summary line |
| 9 Copy and microcopy | 7 | The search placeholder "Track, collection or mood" (views.js:258) hides the main sources and promises a catalogue that is not there | "Artists, songs, albums, radio". Add an expectation line (Issue 2) |
| 10 Android fit | 6 | Sheets end in a "Cancel" row (main.js:511, 532). The player foot uses bare native `<select>`s, "1x ⌄ / ☾ Off ⌄" (views.js:680-681, screen 12) | Remove Cancel (scrim, swipe and back already close the sheet). Make speed and sleep chips that open a sheet |

TOP 5 ISSUES (most severe first):
1. **First run is a sign-up wall with no recovery.** On a new install, the first screen is "Make your account" with email and password (authview.js:14-33, main.js:1097). The account is local only, and "a forgotten password cannot be reset" (authview.js:35). A one-person phone app now has a way to lock people out of their own library. Many will uninstall here. Fix: skip auth entirely and open Home with a default local profile. Offer an optional PIN later in Settings. Effort: M.
2. **The design promises music the catalogue cannot deliver.** History is BTS and Weeknd remixes (01). Searching "perfect ed sheeran" returns only covers (05, 06). Nothing tells the user that big-label originals are absent, so it reads as broken search. Fix: one honest line above the search results and on first Home: "Musikin plays independent and openly licensed music. Big-label originals are not here, but covers and remixes are." Keep and feature "Covers and versions", which is the honest answer. Effort: S.
3. **The synth collections are padding, and the design pushes them.** They are 6 collections of 5 tracks, each 40-64 s long (catalog.js:42). Yet they get a Home shelf (views.js:208-211), the offline hero "Today's pick" (views.js:186-197), the whole mood grid (04), and the empty-playlist button "Browse collections" (views.js:401). A user who taps one hears a minute-long loop and decides the app is a toy. Fix: demote them to one "Offline sounds" row in Library, labelled "About a minute each, made on your phone". Point the empty-playlist button to Search. Make mood tiles open Audius mood or genre lists. Effort: M.
4. **Home is not worth opening twice.** The hero is the global trending #1 (views.js:164), and the same track repeats as row 1 of Trending (02; views.js:231 uses `slice(0, 6)`). The live radio list includes Fox News Radio (03) in a "calm listening room". Up to four legal footnotes close the screen (views.js:216-219), and they repeat Settings > About (views.js:615-619). Fix: when history exists, the hero resumes the last track at its position. Use `ids.slice(1, 7)` for Trending. Filter news and talk tags from `RADIO_TOP` on Home. Remove the Home footnotes. Effort: S.
5. **Search results are cluttered and repetitive.** "Covers and versions" repeats rows already shown under From Audius (Claudia, AlexXx57 and Muro Sla appear in both lists, 05/06). Each source with no results renders a full Fraunces empty state (07; views.js:292-297). The results open with a negative line (views.js:320). Tapping a mood tile focuses the input (main.js:773), which raises the keyboard over the results. Fix: dedupe covers against `search:` ids. Pass `none: null` for the other sources and add one line, "Nothing on Openverse, Internet Archive or radio". Drop the opening negative line when remote results exist. Remove `$('#q').focus()` from `mood`. Effort: S.

WHAT IS GOOD (keep it):
- The palette is calm and disciplined, one cobalt action colour in both themes. The dark Internet Archive page with its teal header tint (17) looks good and shows the tint idea working.
- "Covers and versions" is a clever, honest answer to the catalogue gap. Make it the headline, not a duplicate.
- The bottom nav with its pill indicator, the floating mini player with a progress edge, and the track sheet with a grab handle (15) are clean and close to Material.
- The Settings grouping and its copy are clear ("Adds to this library. Nothing is removed.").
- Microcopy is plain and short throughout. Empty states say what to do next.
- Hairline track rows with like and More at 44px are consistent wherever `trackRows` is used.

NOT CHECKED:
- Motion, View Transitions, haptics, swipe-to-close, the back gesture and press states (screenshots only).
- How the synth collections actually sound. I judged them on length and count, not quality.
- The sign-in screen visually (there is no screenshot; reviewed from code).
- The tablet and landscape player, offline mode, the error and retry states, and live radio playback.
- Library alignment: in 08 the `.lib-item` art looks inset about 8px from the page edge (`padding: 8px`, styles.css:260). I did not confirm this against the computed layout.

=================== Response D ===================
SEAT: (hidden)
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

=================== Response E ===================
SEAT: (hidden)
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Visual identity | 7 | "Jump back in" items are bordered cards with full-bleed art, which breaks DESIGN.md's "rows not cards" (`.recent-item` styles.css:193,664; screen 01) | Render them with `trackRows` or as flat rows |
| 2 Layout and hierarchy | 6 | The user's own playlists and the offline Collections sit under five online sections on Home (views.js:207-215; screen 03) | Order: hero, Jump back in, Your playlists, then the online shelves |
| 3 Typography | 7 | Each empty source shows a Fraunces 22px title, so "nothing" is the loudest text on screen (`.empty-title`, views.js:93; screen 07) | Use one muted line for empty sources inside search results |
| 4 Colour and theming | 7 | Not my lens. The tint and dark theme read well (screens 17, 18) | — |
| 5 Components | 6 | `.recent-item` has no heart and no More button, and long-press only works on `.row` (views.js:203; main.js:1052) | Give "Jump back in" the standard row with like and More |
| 6 Navigation and IA | 5 | The bottom nav highlights by page type, not by the tab the user came from (main.js:143-145) | Detail pages take the section of the page that opened them |
| 7 Core flows | 6 | You cannot find a liked or played remote song again through Search, and there is no history page (views.js:313) | Search liked, downloaded, playlist and recent tracks locally. Add a "Recently played" page |
| 8 States and feedback | 6 | Three empty-source blocks stack up (screen 07). "Nothing in your collections…" sits above real results (screen 05; views.js:320) | Merge empty sources into one footer line. Drop the local no-match line when remote results exist |
| 9 Copy | 7 | The placeholder "Track, collection or mood" leaves out artists, albums and radio (views.js:258) | "Songs, artists, albums or radio" |
| 10 Android fit | 6 | Detail pages have no top app bar or Up arrow, and no title once the header scrolls away (`detailHead`, views.js:365) | Add a sticky bar with a back arrow and a title that appears on scroll |

Tap counts (from the code):
- **Find and play a song:** 3 taps plus typing (Search tab, field, row). The field is not focused on arrival because focus goes to the h1 (main.js:292).
- **Like:** 1 tap, from any row or the player. From "Jump back in" it is impossible without playing the song first: play, open player, heart (3).
- **Add to playlist:** 3 taps (More, Add to playlist, pick). With no playlists: 4 taps plus typing.
- **Find it again:** liked songs take 3 taps (Library, Liked songs, row). A song played but not liked is only reachable while it is in Home's last 6. After that it is gone.
- **Start radio:** 1 tap from the Home hero, 2 from a row menu. In the player it sits below the fold. The option is silently missing for Internet Archive and radio tracks.
- **Open an album:**
  - Audius: 4 taps plus typing (Search, field, Playlists chip, tile). There is no "Go to album" in the track menu. Through the artist: More, Go to artist, scroll, tile.
  - Internet Archive: the shelf sits below up to 30 Audius rows, up to 50 cover rows and Openverse, roughly 5000px down.
- **Queue:** 2 taps (mini player, then Queue). The mini player's queue button is hidden under 600px (styles.css:327).
- **Back:** system Back only. The logic is sound (main.js:1004-1016).

TOP 5 ISSUES (most severe first):
1. **Search results from five sources are one long, unranked scroll.** Location: views.js:269-299, 311.
   - The chips (Tracks, Artists, Playlists) look like a global filter but only switch the Audius block.
   - Covers, Openverse, the Internet Archive and radio always follow below it.
   - Radio stations come last, after about 100 rows.
   - Fix: one filter chip row at the top: All / Songs / Covers / Artists / Albums / Radio. "All" shows the top 3-4 of each section, each with "See all", which applies that chip. Effort: M.
2. **The nav highlight is wrong for many paths.** Location: main.js:143-145.
   - A saved artist or saved Audius playlist opened from Library highlights Search.
   - Home's "Playlists on Audius" tiles, the "Live radio" Show all link and the hero's artist link highlight Search.
   - A collection opened from Search highlights Home.
   - Back still returns to the right tab, so the highlight contradicts Back.
   - Fix: keep a `section` variable that is set only on tab roots. On a push, record it per hash. Detail routes inherit it. Effort: S.
3. **"Come back to it" has dead ends.**
   - Search's local part only matches generated tracks and imports (views.js:313), so a liked Audius song is reported as matching nothing.
   - There is no history page beyond the 6 items on Home (views.js:182).
   - Internet Archive albums have no Save button (views.js:446-447), unlike Audius sets (views.js:528).
   - Fix:
     - Include `listIds('liked')`, `listIds('downloads')`, playlist tracks and `state.recent` in the local match, under a "In your library" heading.
     - Add a "Recently played" row to Library, plus a "Show all" link on "Jump back in".
     - Add `saveBtn` to `archiveItem` and list saved items in Library.
   - Effort: M.
4. **Duplicated content makes Home and Search longer for nothing.**
   - Search: the "Covers and versions" list repeats rows already in the Audius Tracks list (screens 05 and 06: Claudia The Violinist, AlexXx57, Muro Sla).
   - Home: the hero is `trending[0]`, and the Trending section opens with the same track (views.js:164, 231).
   - Fix: filter covers ids out of `search:`+q, or the reverse, in `moreResults`. Use `ids.slice(1, 7)` on Home Trending while the hero is shown. Effort: S.
5. **The "Jump back in" item is a dead end, and detail pages lack an Up affordance.**
   - The item only plays: no heart, no More, no long-press (views.js:203; main.js:1052 looks for `.row`).
   - Detail pages (screens 14, 17) depend on the back gesture alone and lose their title once the header scrolls away.
   - Fix: reuse `trackRows(recent, 'recent')`. Add a sticky top bar in `detailHead`, `artist`, `audiusSet` and `archiveItem` with a back button that calls `goBack()` and a title revealed on scroll. Effort: M.

Matters of taste, not broken:
- Settings takes one of four primary tabs for a rarely used page. It could move to the Library header, with "Liked" or "Radio" taking the tab.
- Library has sort but no type filter (Playlists / Artists / Albums).
- "Import files" takes equal prime space with "New playlist" (views.js:351-352).
- Liked radio stations land in "Liked songs" next to songs. A separate "Saved stations" list would be clearer.

WHAT IS GOOD (keep it):
- **Back stack:** sheets close first, then edit mode ends, then the page goes back. Tab roots go to Home, and Home goes to the background so the music keeps playing (main.js:1004-1016). Scroll position is restored on back (main.js:287).
- The search query survives detail trips and tab switches (module state). Tapping a result records a recent search.
- One-tap like on every row. Play next and Add to queue in the menu. The queue has undo toasts.
- Deleting a playlist uses `replaceRoute`, so Back never lands on a deleted page (main.js:717).
- Tapping the current tab scrolls to the top (main.js:1020).
- Speed and sleep timer sit in the player as well as in Settings, which is a sensible deliberate duplicate.
- Track menu order (screen 15) is clear. It explains why downloads are unavailable instead of hiding the option.
- Empty states say what to do next.

NOT CHECKED:
- Motion, view transitions, swipe-to-close, long-press timing and haptics. These cannot be seen in screenshots.
- Real Android back-gesture behaviour and the predictive back animation.
- Scroll-restore accuracy when results load asynchronously after a Back.
- Tablet two-column player layout.
- Search behaviour with Jamendo on.
- Audius result relevance and ranking.
- Colour and contrast beyond a glance.

Not done: I did not run the app, so the tap counts come from the code. The pixel distances in issue 1 are estimates from row height times result limits (audius.js:172-173).

