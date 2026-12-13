SEAT: Accessibility specialist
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
