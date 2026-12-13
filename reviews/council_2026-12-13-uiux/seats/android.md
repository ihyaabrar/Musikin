SEAT: Android platform specialist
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
