# Musikin accessibility and UI/UX council (2026-12-13): synthesis

Format: council-solo (one model, five role seats, two anonymous cross-reviewers, chairman verification).
The multi-model council could not run: every OpenRouter model returned HTTP 402 (balance too low).
Seats: TalkBack and screen reader; Motor, Switch Access and gestures; Low vision, large text and colour;
Android conventions and WebView; Devil's advocate and cognitive load. Files: `brief.md`, `seat-*.md`,
`cross-review-*.md`, `label-key.md`.

All findings come from reading code. Nothing was tested with TalkBack, Switch Access or fontScale 2.0 on a
device; runtime-dependent claims are marked.

## Verdict

Not yet accessible enough to ship with confidence. The visual base is good: the palette passes AA in both
themes, header tints hold, rows grow with text, reduced motion is respected and real destructive actions are
confirmed. But four things block whole groups of users: messages vanish whenever a dialog is open, focus is
lost on many re-renders, reordering needs a drag, and large text clips the mini player and titles.

## Scores (median of five seats)

| Part | Median | Range | Note |
|---|---|---|---|
| 1. Screen reader (TalkBack) | 6 | 4-7 | Seats split: the TalkBack seat and the devil's advocate scored 4 and 5; the evidence (inert toast, rebuilt live regions, mini focus loss) supports the lower scores. |
| 2. Keyboard / Switch Access and gestures | 6 | 4-7 | Reorder has no non-drag path; the name prompt cancels on Enter. |
| 3. Visual (contrast, colour, text scaling) | 6 | 5-7 | |
| 4. Motor | 7 | 6-8 | |
| 5. Android conventions and WebView | 7 | 6-7 | |
| 6. Cognitive load and copy | 7 | 5-8 | The devil's advocate scored 5 (vocabulary, Clear library copy, short toasts). |

## Seat ranking (anonymous cross-review)

| Seat | Review 1 | Review 2 | Average |
|---|---|---|---|
| TalkBack and screen reader | 1 | 1 | 1.0 |
| Android conventions and WebView | 2 | 2 | 2.0 |
| Devil's advocate and cognitive load | 3 | 3 | 3.0 |
| Low vision, large text and colour | 5 | 4 | 4.5 |
| Motor, Switch Access and gestures | 4 | 5 | 4.5 |

## Corrections (dropped or downgraded)

- "Toast floats 88px too high without a mini player" (Android seat): the excess is 68px (`--mini-h`).
- "Grip blocks scrolling on queue rows" (Motor seat): `touch-action:none` is only on the 44px `.grip`.
- "44px is below Android's 48dp" (Motor seat): not a WCAG failure; kept as LOW, not MEDIUM.
- `#menu` named "Track options" (devil's advocate): acceptable; only `#confirm` is a real naming problem.
- "Text scaling works" (Low vision seat, under good): the missing `fontScale` makes Android recreate the
  Activity, which reloads the WebView. The chairman confirmed `configChanges` lacks `fontScale`.
- Re-renders "restore focus through data-key" (Motor seat, under good): only partly true.
- Brief's "Already done" overstated two things: the toast is announced only when no dialog is open, and focus
  restore does not cover the mini player, tiles, links or index-keyed rows.

## Disagreements worth your attention

- **Font size change.** Two seats say it reloads the app and stops the music; one called it working. Code
  confirms the Activity is recreated; the playback stop is near-certain but not device-tested.
- **Screen reader score** ranged 4 to 7. Seats that read the TalkBack paths closely scored lowest.
- **Undo vs confirm.** Seats agree one-tap removals need protection; they differ on Undo snackbar versus a
  confirm. An Undo snackbar is the Android convention and costs fewer taps.

## Chairman's own checks (against the files)

Confirmed: `ask()` Cancel is the first untyped submit button (main.js); `configChanges` lacks `fontScale`;
`renderMini` writes `innerHTML` with no data-key; `clearAccountData` removes the whole account key;
`.row.has-art .row-num{display:none}` under 480px hides the now-glyph; the manifest declares only INTERNET
while the Filesystem plugin needs `WRITE_EXTERNAL_STORAGE` below API 30; toast fixed at 2600 ms. Contrast:
white thumb on dark accent 2.60:1; accent vs muted 1.07:1 / 1.21:1; accent title vs text 2.67:1 / 2.25:1;
`--border` track vs page 1.18:1 / 1.47:1.

## Prioritised fix list

| # | Sev | Problem | Where | Fix | Effort |
|---|---|---|---|---|---|
| 1 | HIGH | Messages invisible and silent while any dialog is open (WCAG 4.1.3) | index.html `#toast`, main.js `toast()` | Host the toast in the top open dialog; set text next frame; dialog-relative position | S |
| 2 | HIGH | Focus lost after re-renders and on dialog close (2.4.3) | main.js `renderMini`, `refresh`, dialog openers | data-key and restore in `renderMini`; on track change toggle `.is-current` in place; store opener key on open and refocus on close | M |
| 3 | HIGH | Reorder needs a drag or arrow keys (2.5.7, 2.1.1) | views.js `grip()`, main.js reorder | Move up / Move down (and Move to top) in the row menu for playlists and the queue; reword the grip label | S |
| 4 | HIGH | Name prompt: Enter / IME Go and a backdrop tap discard the typed name | main.js `ask()`, backdrop handler | Cancel `type="button"`; no backdrop close for `#prompt`; `enterkeyhint="done"` | S |
| 5 | HIGH | Font size or Bold text change reloads the app and stops music | AndroidManifest.xml `configChanges` | Add `fontScale|fontWeightAdjustment` (makes `onConfigurationChanged` live) | S |
| 6 | HIGH | State shown by colour alone (1.4.1): shuffle/repeat, current row on phones, Settings chip; weak tab pill (1.4.11) | styles.css `.icon-btn.is-on`, `.row-num` media rule, `.set-jump`, `.tab .icon` | Dot or pill for toggles; keep the glyph on the current row; solid chip; stronger tab pill | S |
| 7 | HIGH | Large text clips (1.4.4): mini player, titles, player footer, tab bar | styles.css `.mini`, `.row-title`/`.tile-title`, `.np-foot`, `.tabs` | min-height not height; two-line titles; flex-wrap; measured bar heights | M |
| 8 | HIGH | Data loss without warning (3.3.4): Clear library wipes preferences and more than it says; one-tap removals; 2.6 s toasts | store.js `clearAccountData`, main.js removals, `toast()` | Keep preferences; accurate copy; Undo snackbar; length-based toast time | M |
| 9 | HIGH | Backup fails on Android 8-10 | AndroidManifest.xml, native.js `saveTextFile` | `WRITE_EXTERNAL_STORAGE` with `maxSdkVersion="29"`, or write to Cache and open the share sheet | S |
| 10 | MED | Dialog and field names: `#confirm` says "Confirm"; hidden error text described; password label includes the toggle; row labels drop the artist; like label repeats state | index.html, main.js `confirmAsk`/`ask`, authview.js, views.js | aria-labelledby/describedby; empty hidden errors; move toggle out of label; fuller row labels; fixed like label | S |
| 11 | MED | No announcements for player status, search results, track change, page change | views.js `nowPlaying`, `audiusResults`; main.js hashchange | Persistent status regions; focus the page h1 after navigation | M |
| 12 | MED | Focus hidden under fixed/sticky bars (2.4.11) | styles.css (no scroll-padding), `.set`, `.offline-bar` | html scroll-padding; scroll-margin with --safe-t; static offline bar | S |
| 13 | MED | Back stack: every tab is history, scroll lost, deleted playlist reachable | main.js `onBack`, hashchange, delete-playlist | Top-level tabs go Home on back; location.replace after delete; restore scroll | M |
| 14 | MED | Keyboard open: tab bar and mini player cover results; tall modals overflow | styles.css `.tabs`, `.mini`, `dialog` | Hide bars while typing; modal max-height with scroll | S |
| 15 | MED | Contrast: dark switch thumb 2.60:1; seek and progress tracks 1.18:1; disabled rows at .55 | styles.css `.switch`, `.seek-range`, `.mini-progress`, `.set-action:disabled` | on-accent thumb; --border-input tracks; full-contrast text in disabled rows | S |
| 16 | MED | Index-based keys: a double tap unlikes the next track; the pop lands on the wrong heart | views.js like/menu keys, main.js `like` | Key by track id; fall back to a neighbour | S |
| 17 | MED | Haptics fire on every play/pause and ignore the system setting | native.js `tick()`, main.js toggle | Drop the play tick; add a Vibration switch | S |
| 18 | MED | Queue lost after Android kills the app | player.js, store.js | Persist list, position and time; restore paused | M |
| 19 | MED | Left/right insets ignored in landscape | styles.css | --safe-l/--safe-r on main, bars, player, sheets | S |
| 20 | LOW | Password dialog can close while its action runs; release hardening (debugging on, no minWebViewVersion); player closes on margin tap; sheet header scrolls away; seek 28px; np-opt pickers narrow; copy vocabulary (heart = Save, Save = 3 things); Custom Tab colour; audio focus (device test first) | various | See seat reports | S-M |

## Fixes applied (Musikin 0.5.1)

Items 1 to 19 were fixed. Checked in the browser at 375x812 and with the unit tests (23 pass); the debug APK builds.
Native behaviour (Back, haptics, storage permission prompt, font-size change, TalkBack itself) still needs a device.

| # | What changed |
|---|---|
| 1 | Toast and a new hidden announcer move into the top open dialog, set their text a frame later, and return to the page when the dialog closes. |
| 2 | One `keepFocus` helper for the page, search results, mini player, player and queue: same control by key, or the row now in its place. Mini player buttons have keys. Dialogs remember their opener and refocus it (or its replacement) on close. |
| 3 | Tapping (or Enter on) a reorder handle opens a menu: Move up, Move to top, Move down, Move to bottom. Arrow keys and drag still work. |
| 4 | Cancel is a plain button, so Enter or the keyboard's Done saves. Name and confirm dialogs no longer close on a backdrop tap. |
| 5 | `configChanges` gains `fontScale` and `fontWeightAdjustment`; `onConfigurationChanged` now runs for font changes. |
| 6 | Shuffle and repeat show a dot when on; the playing row keeps its bars on phones and a bolder title; the Settings section chip and the tab pill are filled. |
| 7 | Mini player and tab bar grow with text and are measured into `--mini-h` and `--tab-h`; titles wrap to two lines; the player footer wraps when needed. |
| 8 | Clear my library keeps settings and the copy lists what goes; Undo on queue removal, Clear queue, Remove from playlist, Clear history and removing a saved artist or playlist; toasts last at least 4 s, longer with Undo. |
| 9 | Storage permissions up to API 29 and `requestLegacyExternalStorage`; backup file names include the time; the error says when storage access is missing. |
| 10 | Confirm dialogs are named by their title and described by their text; the name error is described only while shown; the password label no longer includes the eye button; rows say title and artist (and saved for offline); Like buttons keep one label with `aria-pressed`; the mini player reads its status line. |
| 11 | Track changes and search outcomes are announced; the player status keeps one live element; a page change focuses its title (Home's title starts with "Home"). |
| 12 | `scroll-padding` on the page; Settings sections clear the status bar; the offline banner scrolls with the page. |
| 13 | Back from Search, Library or Settings goes Home; deleting a playlist replaces its history entry; Back restores the scroll position; tapping the current tab scrolls to the top. |
| 14 | The tab bar and mini player hide while typing (and return when the keyboard closes); modals scroll inside the screen. |
| 15 | Switch thumb uses the on-accent colour; seek and progress tracks use the input border (3.2:1 / 4.7:1); disabled Settings rows keep full-contrast text. |
| 16 | Row, like and menu keys use the track id; after an unlike, focus lands on the next row's play button. |
| 17 | No haptic on play or pause; a "Vibrate on taps" switch in Appearance. |
| 18 | The queue and position are saved per account and restored, paused, at sign-in. |
| 19 | Left and right safe-area insets on the page, bars, player, sheets, toasts and edge-to-edge shelves. |

Also done in passing (from item 20): the player no longer closes on a tap beside its column; Back waits while a
password check runs; Save on artists and Audius playlists uses a plus or check icon instead of the heart.
