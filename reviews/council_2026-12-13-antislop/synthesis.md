# Council synthesis: antislop and UI/UX audit after the Stitch restyle (2026-12-14)

Method: council-solo. Five role seats (visual design, antislop auditor, accessibility, mobile layout and CSS, devil's advocate) read the code and 15 screenshots; one anonymous cross-reviewer fact-checked them; the chairman verified the decisive claims in the code and in the browser at 375x812, light and dark.

Note: the seats judged the old build with two floating bars. During the council the owner asked for one solid bottom panel, and Home gained a Daily Discovery card and an "Audius online" pill. Findings about the floating bars are moot.

## Scores (median of five seats, 1-10)

| Part | Median | Range |
| --- | --- | --- |
| 1 Antislop gates | 6 | 5-7 |
| 2 Identity and liveliness | 6 | 5-7 |
| 3 Hierarchy | 7 | 6-7 |
| 4 Accessibility | 6 | 6-7 |
| 5 Mobile and resilience | 7 | 6-7 |
| 6 Consistency | 6 | 5-6 |
| 7 Copy | 8 | 7-8 |
| 8 CSS code quality | 6 | 6 |

No part had a range of 3 or more. Verdict before fixes: major work on accessibility and consistency, minor work on copy.

Cross-review ranking: 1 accessibility, 2 mobile and CSS, 3 devil's advocate, 4 antislop auditor, 5 visual.

## Dropped or corrected claims

- ".chev is dead CSS": wrong, views.js uses `icon('back','chev')`.
- "the vinyl contradicts its stated purpose on Home": overstated. DESIGN.md says the record peeks out on Home by design; the playing signal applies to the player.
- "--tab-h goes negative while typing": with the solid panel it went to 0, not negative. The jump was real and is fixed.
- ".dock emitted with no CSS": moot, the panel has its rules now.

## Fixed (verified in code and browser)

1. Toast unreadable inside the open player in light theme (1.05:1). `.player` now sets `--bg: #0b1c30`.
2. Player Up next and More like this cards: muted text 3.96:1. Card muted is now 90% white (4.54 / 4.76); the blur that had no visible effect is gone.
3. Record showing through the player and hero cover while artwork loads. Both now have an opaque navy placeholder.
4. Controls at 44px against the 48px rule: buttons, chips, genres, segmented control, select, links, snackbar action, mini play button, Play mix. All 48px.
5. Chips and genres had a 1.6:1 edge. They use `--border-input` again (3:1+ in both themes).
6. Dark theme: selected tab, chip, segmented button and switch rested on cobalt under 3:1. They now get a 2px cyan inset ring; the off switch knob uses the page colour (6.1:1).
7. Dark theme: the record vanished on navy cards (1.21:1). Lighter grooves and a rim.
8. Focus rings clipped inside the settings card and horizontal shelves. Drawn inside there.
9. Skeleton headers now carry the gradient, so detail, artist and playlist pages no longer jump when they load.
10. Bar measurement: no stale padding subtraction, and no update while the panel is hidden for typing, so the page no longer jumps.
11. Copy: About font credit now names Wix Madefor Display, Instrument Sans and Source Code Pro; auto-radio covers Audius, Jamendo and Openverse; "Up next" in both places; "Create your account"; "saved artists and albums" in the clear-library warning.
12. Pinch zoom is no longer disabled. `minimum-scale=1` stays, so a too-wide row can never zoom the page out; the `.rows` grid and the sign-in grid now use `minmax(0, 1fr)`, so a long radio row no longer widens the page.
13. Dead CSS removed: `.measure`, `.loading`, `.loading-dot`, `pulse`, `rise`, `fade`, the dead `.set-row select`; the two `.sheet-body` rules merged; `.set-chev` given a rule.

## Owner decisions (taste, not defects)

14. The 3D tilt on the Home cover (`rotateY(-10deg)`): two seats call it trend-stacking with no written reason. Keep or remove.
15. The sign-in button's own gradient under the gradient header: make it solid cobalt, or keep.
16. Spring overshoot on every press: keep it only on the like pop and the switch knob, or keep it everywhere.
17. Shadows on about 20 component types, where DESIGN.md names four elevated things: trim to the four, or keep the soft Stitch look.
18. Accent dose: three solid cobalt shapes at the foot (hero play, mini play, active tab). Option: active tab as a light pill with cobalt icon, mini play button white.
19. Home rhythm: five sections of identical row cards. Option: show Live radio or Jamendo as a shelf of tiles.
20. Mood rings: remove, shrink, or keep until every mood has artwork (four Stitch images need a Google login; the owner can export them).
21. Settings: right-align the chosen value on choice rows, and move the counts into the group note.

## Not checked

Real device, TalkBack, 200% text on screen, status-bar icon colour over the gradients, the 352px library breakpoint.
