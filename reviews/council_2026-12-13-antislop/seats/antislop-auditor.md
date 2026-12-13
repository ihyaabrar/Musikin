SEAT: Antislop auditor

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
