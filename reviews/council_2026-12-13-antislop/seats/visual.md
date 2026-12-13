SEAT: Visual and interaction designer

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
