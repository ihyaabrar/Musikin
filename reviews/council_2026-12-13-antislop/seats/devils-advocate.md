SEAT: Devil's advocate
SCORES:
| Part | Score | Main problem (location) | Fix |
| 1 | 5 | Five techniques have no written purpose: the 3D tilt (styles.css:203), the 3-stop gradient on the auth button (551), backdrop blur on the player cards over a smooth gradient (764), the search field lifting on focus with a blue glow (313), and spring overshoot on every press (643). Hard Gate slips: R-25 fails on the player cards, and the font credit is false (views.js:620). | Cut those five. Fix the card contrast and the false copy. |
| 2 | 5 | Swap test fails. A blue gradient, white floating cards, a pill dock and a navy mini player is the default Stitch "music app". Only the groove ring, Wix Madefor Display and the gold logo dot (brand.js:14) are specific to Musikin. | Make the ring mean "yours" and the gradient mean "music from outside". Promote the gold dot. |
| 3 | 6 | No single focal point. 01-home-light shows three filled cobalt shapes at once: hero play, mini play, active tab. | One solid cobalt element per screen. |
| 4 | 6 | Muted text on the player cards measures 3.99:1. Many controls are 44px, below the 48px rule. | See item 5 and other finding 5. |
| 5 | 7 | The hero label wraps to two lines at 375px (01). Large text not checked. | Shorten it to "Top on Audius this week". |
| 6 | 5 | Four near-identical cobalts: #1d4ed8 (styles.css:13), #1c56c9 (brand.js:19), #2558d4 (styles.css:332), #2a5bd7 (covers.js:3). Navy and teal drift the same way. About 20 one-off shadows. | Collapse to the DESIGN.md tokens. Use the shadow tokens only. |
| 7 | 7 | Copy is plain and honest. Three facts are stale or overclaimed, and terms are inconsistent. | See item 4 and other findings 7 and 8. |
| 8 | 6 | 42 box-shadow declarations, most outside the tokens. Some CSS is dead. | Delete the dead rules. Tokenise shadows. |

TOP 5 ISSUES (most severe first):
1. The vinyl contradicts its stated purpose and misleads. DESIGN.md says "record out" means audio is playing, but on Home the record is always out (styles.css:204). While the player cover loads, the placeholder is 15% white, so the whole record shows through and reads as the artwork (10). The record also spins for live radio. With the tilt, the vinyl is what is left of the "3D Spatial Audio" concept, which the app does not have. | styles.css:193, 204, 398-399; 01, 10 | C-2, C-1, R-31 | Tuck the record in on Home, or slide it out only while that hero track plays. Opaque placeholder (var(--navy)) on .np-art and .feature-art. Skip the sheen spin when t.live.
2. Trend-stacking with no written reasons: the tilt (rotateY(-10deg) on a 96px cover reads as skewed), the auth button gradient, blur on player cards over a smooth gradient, the search field jumping 2px on focus, spring overshoot on every row and menu item (fights "calm"). | styles.css:203, 313, 551, 643, 764 | Trend-Stacking, R-01, R-10, R-19, R-31 | Cut all five. Use --ease-out without overshoot; keep the spring only on the like pop and the switch knob.
3. The accent is everywhere: solid cobalt with a blue glow on the active tab, auth mode switch, selected chip, LIVE badge, switches and the mini play button, not only the play button. | 01, 08 | Excessive Accent Color, R-13 | Active tab: cobalt icon and label on a --surface-low pill, no shadow. Mini play: white circle with a navy icon. Keep --shadow-fill only on the page's main play button.
4. False or stale facts: About says "Type: Fraunces and Hanken Grotesk"; "When an Audius list ends" is wrong (auto-radio also runs for Jamendo and Openverse); "Vibrate on taps" overclaims. | views.js:620, 592, 586 | C-5, R-38 | Fix the font names; "When an Audius, Jamendo or Openverse list ends."; rename the switch "Vibration".
5. Text fails contrast on the player cards: 80% white on a 10% white card over the teal end = #d7e4e7 on #367586 = 3.99:1. | styles.css:383, 763; 11 | R-25 | Card background rgb(11 28 48 / 0.3), drop the blur: 6.35:1.

OTHER FINDINGS
1. Settings rows that do nothing look the same as rows that act ("In your library", "Files on this device", "Version", "Type"). | views.js:600-620 | C-2 | Value right-aligned on choice rows; counts into the set-note.
2. The ring motif is misapplied on the Audius Trending header and reads as an empty radio button on Recently played. | views.js:50, 352 | C-1 | Online lists without art get a plain navy square; clock glyph on Recently played.
3. DESIGN.md reasons are not design reasons (shadows say where, not why; every list header gets the same gradient incl. Downloads). | DESIGN.md:67-79 | R-12, R-31 | Gradient on player, sign-in and online artist/album/playlist pages; own lists plain.
4. Pills on inputs and badges as well as buttons (search field, select, LIVE badge). | R-11 | Pills for actions only.
5. 44px targets break the 48px rule: .btn, .chip, .genre, .seg-btn, select, .link, .play-btn-sm. | R-03 | min-height 48px.
6. On sign-in the "cannot be reset" warning sits below the submit button; headline "Make your account" vs button "Create account". | authview.js:15, 36, 39 | R-15 | Warning as the password hint in create mode; headline "Create your account".
7. Terms drift: "Up next" vs "Next up"; "More button" vs "More menu"; "Clear my library" vs "Clear your library?". | Pick one term each.
8. Copy fixes: main.js:780 lists "playlists" twice; main.js:1178 "lost on reload"; main.js:1132 "Something went wrong."; Downloads subtitle and empty state repeat a sentence (views.js:418-419); "Big-label" is jargon (views.js:294); "Audius" three times on the trending header.
9. Dead CSS: .player[open]{animation:rise} and the reduced-motion fade are overridden by animation:none; .sheet-body padding twice; .grid-artists !important; set-chev has no rule.
10. tabular-nums already set; Source Code Pro may be redundant; mono digits mid-line read as code. | R-06 | not checked whether Instrument Sans has tabular figures.

WHAT IS GOOD:
- No em dashes, buzzwords or invented numbers. Nothing claims "spatial" or "3D".
- Source copy is honest: one credit per screen, the search note, backup warnings.
- Error and empty states name the service and the next step.
- The groove-ring logo and its gold dot are the real identity.
- The dock is the one justified use of glass. Reduce motion handled twice.

Not checked: dark-mode contrast beyond the above, large-text layout, running the app.
