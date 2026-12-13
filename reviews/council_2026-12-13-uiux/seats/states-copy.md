SEAT: States, feedback and copy designer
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
