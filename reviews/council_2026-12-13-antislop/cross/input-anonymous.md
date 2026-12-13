## Response A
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

## Response B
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

## Response C

Note: styles.css changed while I was reviewing it. Lines 115-126 and 356-367 now have one solid bottom `.dock` panel instead of a floating dock with the mini player stacked above it. The screenshots show the old floating version. Line numbers below are from the current file.

SCORES:
| Part | Score | Main problem (location) | Fix |
| 1 | 6 | Undocumented 4th gradient on the sign-in CTA (styles.css:549); blur on 3 player cards (styles.css:759-762); a hand-made shadow on almost every element | Use the solid button; blur only Up next; shadows only on hero, mini player and sheets |
| 2 | 6 | Home fails the swap-the-logo test: ~30 identical white row cards and a blue pill dock. The vinyl hero is the only Musikin moment and it is 96px (01, 02) | Make the hero cover and record the largest thing on Home; vary one shelf |
| 3 | 6 | Weak or wrong focal points: an empty placeholder cover leads the detail page (08); hero title is the same size as section headings (01); the foot of the screen has 3 cobalt fills (01) | See top 5 |
| 4 | 7 | Dark: mini player #364466 against surface #1b2a4a is 1.47:1, so the mini barely separates from the panel (13). Spot text pairs pass: 80% white on #1d4ed8 is 4.89:1, 82% white on #206678 is 4.96:1. Focus not checked | Dark mini `#1d4ed8`-tinted navy or a lighter rim |
| 5 | 7 | Hero text column is ~165px wide at 375, so a short title wraps to 3 lines (01, styles.css:199-205). Large text not checked | Stack the hero on phones |
| 6 | 6 | 10 type sizes (11/12/13/14/15/17/20/26/30/40); ~15 one-off rgb shadows next to 4 tokens; 3+ gradient recipes; two row anatomies in the player; dark parity gaps | Collapse to the Stitch scale; tokenise shadows; one row component |
| 7 | 7 | About row says "Type: Fraunces and Hanken Grotesk" (views.js:620), which is stale; sleep reads only "Off" (09); "Create account" appears 3 times (12) | "Wix Madefor Display, Instrument Sans and Source Code Pro, open licence."; "Sleep off"; heading "Create your account" stays, card seg can stay |
| 8 | 6 | Duplicate rules: `.sheet-body` (428 and 432), `.tile-art...` group (192 and 487). `rise` keyframes (388) are cancelled by line 623. Reduced-motion is spread over 4 blocks. `!important` in `.grid-artists`. `.set-chev` has no rule | Merge the rules; delete the dead animation; one reduced-motion block |

TOP 5 ISSUES (most severe first):
1. Home hero is not the focal point. Cover is 96px (2x a row thumbnail). Title is 20px, the same as "Jump back in". `padding-left: 22px` leaves a 165px text column, so the title wraps to 3 lines and empty space opens under the cover | 01, 13; styles.css:198-210, views.js:160-171 | Levers "one focal point", R-20 | On <640px, stack the hero: cover 160px with the record peeking, then title at 26/30 Wix, artist, then Play and Start radio in one row. Drop the 12px label override at line 206.
2. Track rows are dense and repetitive. Each row is its own card with 2 icon buttons (96px). Titles get ~165px and clamp. Home stacks ~30 hearts and ~30 borders in 5 sections that look the same; only one tile shelf breaks the rhythm | 02; views.js:71-78, styles.css:251-258 | R-05, R-14 | Group each section's rows into one white card with hairlines between rows. Remove the per-row Like on browse lists; keep it in the More menu, on long-press and in the player. Render "Trending on Audius" as a horizontal cover shelf so Home has a second break.
3. Detail header: the biggest object is an empty 200px navy square with one ring. Four text lines of the same weight follow it | 08; styles.css:283, views.js:47-50, 367-373 | "one focal point" | When a list has no own artwork, use a 2x2 mosaic of its first four track covers. Otherwise shrink the placeholder to 96px so the title leads. Drop the sub line where it repeats the kind label.
4. Player: the loading cover is a translucent box with the record visible through it (`.np-art` background var(--border) = 15% white in the player). `margin-top:auto` on `.np-foot` leaves a ~90px dead band between transport and the Queue/speed/sleep row; Queue is a 600-weight btn-quiet, speed and sleep are muted np-opt | 10, 09; styles.css:192-193, 382, 421, 797 | C-4, R-31 | Opaque navy fill on `.np-art` in the player. Remove margin-top:auto. Render Queue as an np-opt too. Show "Sleep off".
5. Dark parity breaks the identity motif. Hero vinyl disappears on the #1b2a4a card (13). Chill tile #1b2a4a vs bg #0b1c30 is 1.21:1 and matches the card surface (15). Accent turns cyan while fills stay cobalt | 13, 15; styles.css:218-222, 331 | R-21, R-34 | In dark, rim the vinyl and lift the groove tone; dark .mood-0 becomes #364466. Cyan only for links and focus.

OTHER FINDINGS:
1. Three solid cobalt shapes at the foot (mini play, active tab pill with glow, hero play) | 01, 02; styles.css:134 | R-13 | Active tab: surface-low fill, accent icon, no glow. The new solid panel fixes the peek-through.
2. Library: 4 identical cards with empty right halves; "Recently played" has a bare ring and no glyph; the empty-playlists card has no heading | 05; views.js:349-355 | R-14 | Clock glyph; "Your playlists" heading; flat empty state with a New playlist button.
3. Settings choice rows put the value where a description goes ("Theme / Light") | 06; views.js:559 | Right-align the value in accent.
4. Player has two row anatomies (Up next vs More like this) | 11; views.js:690 vs 701 | One row component, duration inline.
5. Sign-in hero is a generic centred stack; CTA uses a gradient DESIGN.md does not list | 12; styles.css:549 | R-01 | Logo tile 56px; CTA `.btn-solid`.
6. One-off sizes 17px and 12px | styles.css:764, 206 | R-06 | Use 20 and 13.
7. On 08 the Settings tab is lit on a list opened from Home | 08 | not checked.

WHAT IS GOOD:
- The groove-ring motif is real and repeated. Search is the most Musikin-specific screen.
- The record peeking from the player cover and sliding out only while audio plays is a motif with a job.
- The current-row treatment does not rely on colour alone.
- Settings groups have a clean rhythm.
- The gradient is fixed and documented; text on it passes AA at every stop checked.

Not run: app, large text, focus order, tab-lighting issue.

## Response D

Note: styles.css, index.html and DESIGN.md changed while reading (the floating dock became a solid .dock panel). Judged the build in the screenshots.

SCORES:
| Part | Score | Main problem (location) | Fix |
| 1 | 5 | Hard Gate fails: R-25 (player cards), R-38 (font credit). Purpose-Gate fails: R-06, R-12, the 3D tilt, the sign-in button gradient, the mood rings | See Top 5 |
| 2 | 6 | Cool blue, white cards, pill dock and gradient player is the stock Stitch/Material look; the vinyl disappears in dark (13) | Record visible in dark; ring only on own covers |
| 3 | 7 | Library has no focal point (05); Home is a long run of identical row cards (02) | Give an online section a different shape (shelf) |
| 4 | 6 | Muted text on player cards 3.96:1 | .np-card --muted white .9 |
| 5 | 7 | ~150px of floating bars at 812px; player cover see-through while loading (10) | Solid dock (under way); solid .np-art background |
| 6 | 5 | Near-copy hues, ~20 hand-written shadows, select ignores radius rules, four muted levels | See other findings |
| 7 | 8 | Stale font credit (views.js:620) | Correct it |
| 8 | 6 | .sheet-body twice, four reduced-motion blocks, cover selector list twice, !important x5, .set-chev has no rule, unused PALETTE values | Merge and delete |

TOP 5 ISSUES:
1. Player Up next / More like this cards: muted text 3.96:1 over teal, 4.09:1 over cobalt. | styles.css:381, 759; 11 | R-25 | .np-card --muted white .9 (4.55 / 4.75).
2. About shows "Type: Fraunces and Hanken Grotesk". | views.js:620 | R-38, C-5 | Correct font names.
3. Shadows are the default, not elevation markers (tile-art, lib-art, search input, mood, avatar, tinted, auth-hero, logo tile, detail-art, artist-avatar, --shadow-sm on btn/chip/genre/set-list/empty). | styles.css | R-12, R-31 | Remove from these; keep three tokens (card, fill, overlay).
4. Three techniques with no written purpose: hero cover rotateY(-10deg) (record not tilted with it), sign-in button gradient repeating the hero gradient, mood-tile rings (DESIGN.md reserves the ring for own lists; also on the online Trending placeholder). | styles.css:203, 549; views.js:240 | R-01, R-31, C-1 | Remove the tilt; solid sign-in button; write a reason for mood rings or remove.
5. Dark mode loses the motif: grooves vs dark card 1.21:1; own-list covers #1b2b4b on #1b2a4a ~1.0:1. | styles.css:218-221, covers.js:3 | R-34, R-20 | Lighter grooves and a rim on .vinyl in dark; 1px edge on dark cover art.

OTHER FINDINGS:
1. Wix Madefor and Instrument Sans have no character reason in DESIGN.md. | R-06
2. Backdrop blur on .np-card blurs a smooth gradient: no visible effect. | R-10 | Remove.
3. Cobalt accent everywhere incl. every .set-h heading and the search icon. | Excessive Accent | .set-h and .search-icon to muted.
4. Near-copy colours: navy #1b2a4a/#1b2b4b, cobalt #1d4ed8/#2558d4/#2a5bd7, teal #206678/#22687a/#23707e. | R-29 | One token per hue.
5. Settings select is a full pill; DESIGN.md says fields 16px. | R-11
6. Record shows through the player cover while artwork loads. | C-4 | .player .np-art background navy.
7. Four muted whites on deep surfaces (.8, .82, .85, .75). | One token.
8. DESIGN.md says "frosted" for see-through fills without blur. | R-31 | "translucent".
9. RHYTHM 2 declared but Home stacks five sections of identical row cards. | R-05 | Turn Live radio or Jamendo into a shelf.

Slop-pattern scan: 7 patterns co-occur (blue-cyan family gradient, glass, full pills on 11 component types, soft shadows nearly everywhere, coloured glow under blue fills, accent on almost every control, identical tiles). Cluster on sign-in and Home.
Not found: grids, eyebrow pills, arrows, emoji in own text, monospace headings, Lucide-style icons, invented stats, testimonials, em dashes.

Purpose check: gradient yes (sign-in button no); glass yes for dock (player cards no effect); pills partly; shadows written for four things, used ~20; vinyl yes in light, fails in dark; 3D tilt no; mood rings contradict DESIGN.md; coloured shadows mostly; floating dock at the cap, being replaced.

Delivery Gate: Hard Gate fail R-25, R-38, R-34 partly; Purpose fail R-01 (sign-in button), R-06, R-12, R-10 partly; Liveliness fails on accent dose and RHYTHM; C-1, C-4, C-5, R-29, R-31 fail. C-2 pass: every data-action maps to a handler.

WHAT IS GOOD: own solid icon set; uppercase only on LIVE; mood text AA; the record slides out only while playing; real loading/error/offline states; reduce motion twice; no invented numbers, buzzwords or em dashes; every control wired.

## Response E
SCORES:
| Part | Score | Main problem (location) | Fix |
| 1 | 7 | Ring decoration says "text sits on the flat part", but the rings reach "Focus" (styles.css:739, 15) | Shrink .mood-rings to 88px or opacity 0.14 |
| 2 | 7 | Not my lens | - |
| 3 | 7 | Not my lens. Dark mini player #364466 blends into the cards (13) | - |
| 4 | 6 | Light theme: toast invisible inside the player. Several dark state cues under 3:1. Player card text under 4.5:1 | See Top 5 |
| 5 | 7 | Seven control types still 44px vs DESIGN.md "48px targets". Dock labels may break mid-word at 200% text (not checked visually) | min-height 48px; overflow-wrap: normal on .tab |
| 6 | 6 | Dark keeps light --solid #1d4ed8, so selected states lose contrast. Select arrow hard-coded #747686 | Dark --solid/--on-solid; arrow colour as token |
| 7 | 8 | Not checked in depth | - |
| 8 | 6 | Dead reduced-motion code (.player[open]{animation:rise}, the fade block) overridden by animation:none; .sheet-body twice; five !important on .grid-artists | Delete and merge |

TOP 5 ISSUES (most severe first):
1. Light theme: the toast cannot be seen inside the player. main.js:46-51 moves the toast into the open dialog; .player sets --text:#fff but not --bg, so .toast draws #f8f9ff on #ffffff = 1.05:1, Undo included. | styles.css:383, 465 | R-25 | Add --bg:#0b1c30 to .player (toast becomes 17:1).
2. Dark theme: selected and active states rest on a cobalt fill under 3:1: active tab #1d4ed8 vs dock 2.16; selected chip vs page 2.56, vs unselected chip 2.12; .seg-btn pressed 1.97; switch on-track 2.12. | styles.css:44-62, 134, 539, 601, 732; 13, 15 | R-25, C-4 | A: dark --solid:#a9e9fe, --on-solid:#001f27 (10.68 / 12.87). B: keep cobalt, add inset 2px accent ring on current/selected/pressed in dark (5.03).
3. Player cards fail AA: muted (white .8) on a 10% white card over the gradient: 4.09 over #1d4ed8, 3.96 over #206678. | styles.css:761, 383; 11 | R-25 | .np-card{--muted:rgb(255 255 255/0.9)} gives 4.75 / 4.55.
4. Non-text contrast of chips, pills and buttons went down: --border-strong #c4c5d7 is 1.62 on the page, 1.71 on cards; dark #364466 1.78 / 1.47; white fill on #f8f9ff 1.05. Header button borders 1.87-2.61. | styles.css:9, 508, 729, 151, 694 | R-25 non-text | --border-input back on .chip and .genre; --border-strong only on cards and hairlines.
5. Focus rings clipped: .set-list overflow:hidden cuts the outline on full-width rows; .shelf-x cuts the top 4px of the tile ring. | styles.css:568, 682-686 | R-32, R-34 | outline-offset:-3px inside those, or padding-top:4px on shelves.

OTHER FINDINGS:
1. Dark switch off: white knob on #8a9bbd track is 2.80. | Knob var(--bg) when off in dark (6.14).
2. 44px, not 48px: .btn, .chip, .genre, .seg-btn, .link, select, .toast-btn, mini .play-btn-sm. | R-03 | min-height 48px.
3. Screen readers lose the duration in rows (aria-label replaces content, views.js:72); up-next and queue rows drop the artist (views.js:690, 735). | Put artist and spoken duration in the label.
4. Mood text over the rings: white on #2558d4 with ring 3.92, on #22687a 3.89; pass only as large text. | Same fix as part 1.
5. Seek track white .35 on #1d4ed8 = 2.08; thumb carries position, acceptable. | Raise alpha to .5.
6. user-scalable=no, maximum-scale=1 turns off pinch zoom; text scaling still works via setTextZoom. | index.html:5 | R-35 | Remove both.
7. Dark mini player #364466 vs dark page 1.78. | Raise its edge contrast.

WHAT IS GOOD:
- Body text contrast strong in both themes; white on every gradient stop 6.50+; header muted 4.96+ at worst stop.
- Input and switch borders reach 3:1 in both themes.
- Reduced motion covers every new animation, both the setting and the system preference.
- State does not rest on colour alone in light theme (bars, dots, aria-pressed, badges).
- Semantics good: hidden duplicate cover link out of tab order, vinyl aria-hidden, tablist pattern, role=switch.
- Large text honoured through textZoom; dock and mini heights measured.

Not checked: TalkBack on a device, 200% text on screen, forced colours.

