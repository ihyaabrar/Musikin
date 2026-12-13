SEAT: Mobile layout and front-end engineer
SCORES:
| Part | Score | Main problem (location) | Fix |
| 1 | 7 | 24 one-off box-shadows, most with no stated elevation reason | Keep 4 shadow tokens, map or delete the one-offs (R-12) |
| 2 | 7 | Not my lens. Vinyl almost vanishes on a dark card (13) | Lighter dark groove |
| 3 | 7 | Hero text column ~108px at 320px, actions stack and wrap (styles.css 199-209, 01) | Stack the hero below ~380px |
| 4 | 6 | Toast inside the player is #f8f9ff on #ffffff, 1.05:1 | See issue 1 |
| 5 | 6 | --tab-h measured 6px short; skeleton headers do not match loaded headers; library goes to one column below 352px | See top 5 |
| 6 | 6 | 13 font sizes; 13px written 20 times; 999px 11 times; hero gradient written 3 times | --fs-sm, --r-pill, one --hero |
| 7 | 8 | Not checked in depth | n/a |
| 8 | 6 | Dead rules, duplicate blocks, 5 !important on .grid-artists, rules filed by version history | See issue 5 |

TOP 5 ISSUES:
1. Toast unreadable over the player in light theme: main.js:47-52 moves #toast into the dialog; .player sets --text #fff but not --bg; .toast paints #f8f9ff on #ffffff = 1.05:1. | styles.css:465, 383 | R-25, R-34 | .toast { background: var(--navy); color: #fff } or --bg:#0b1c30 on .player.
2. Bar measurement: main.js:1036 subtracts paddingBottom, a leftover. While typing .tabs is display:none, so --tab-h goes negative and --mini-h 0; main padding drops and the page jumps. | main.js:1033-1038 | R-03 | Use offsetHeight; skip the update when offsetHeight is 0 (same for mini); real fallbacks.
3. Loading state does not match the loaded page: detail, artist and playlist skeleton headers have no .tinted (views.js:440, 465, 521), so the page jumps and the gradient pops in; artist skeleton is a strip but loaded grid wraps; .sk-tiles 168px vs .shelf 180px. | R-27, C-4 | tinted on skeleton headers with white-alpha .sk; grid skeleton; one shelf column token.
4. Reflow gaps: (a) .lib minmax(150px) drops to one column below 352px; (b) hero leaves ~108px for text at 320px; (c) mood grid at 640-787px leaves an orphan Workout; (d) above 600px .hide-sm adds Previous and Queue but the mini is capped. | styles.css:293, 199-209, 316-321, 376 | R-03 | (a) minmax(min(136px,100%),1fr); (b) stack below 380px; (c) repeat(5,1fr) from 640px; (d) widen the mini or keep .hide-sm hidden.
5. Dead and fighting CSS: .loading, .loading-dot, @keyframes pulse, .measure, .chev, .set-row select; rise and fade keyframes overridden by animation:none; .grid-artists needs !important because it also carries .shelf (views.js:248); .sheet-body twice; .mood split; cover block repeated. | C-1 | Delete, drop the shelf class from the artist grid, merge.

OTHER FINDINGS:
1. Large text: dock plus mini ~200px at 200% on a 320px screen (estimate). | Hide .mini .row-sub at large text.
2. Tab labels break mid-word ("Settin/gs") at ~150% on 320px (overflow-wrap:anywhere). | overflow-wrap:normal.
3. Fixed boxes clip with large text: .repeat-one 14px circle, .badge-live 16px line-height, a mood word in a 102px tile. | em units; overflow-wrap on .mood > span.
4. Pinch zoom disabled (maximum-scale=1, user-scalable=no). | index.html:5 | Remove.
5. Status strip uses var(--bg), so a light seam over the navy gradient head on a device (not checked). | styles.css:82
6. Naming: --fill (seek percentage) vs --shadow-fill; .tinted now means gradient head; .dock and .sheet-sm emitted with no CSS (written before the dock panel landed); is-offline toggled with no CSS. | Rename or drop.
7. Magic numbers: topbar 56, gutter 20/24 in 8 negative margins, shelf column in three places. | Tokens.
8. Redundant: .tab .icon, .mini .icon-btn restate defaults; four reduced-motion blocks the global rule covers.
9. In the player, toasts sit over .np-foot for 4s. | Show at the top inside a dialog.
10. Select chevron hard-coded #747686. | Mask with currentColor.

WHAT IS GOOD:
- Safe-area chain and ResizeObserver measuring are the right design; only the formula is wrong.
- z-order holds; hiding the dock while typing handles the keyboard-up state.
- Skeleton rows match real rows (66px); offline lists collapse to one quiet line.
- Touch targets respected on icon buttons and the seek bar.
- :has(), color-mix(), dvh, @starting-style safe on Chrome 105+.

Not checked: real-device font scale, status-bar icon colour, copy.
