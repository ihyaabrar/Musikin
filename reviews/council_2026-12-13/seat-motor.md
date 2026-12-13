SEAT: Motor, Switch Access and gestures
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1. Screen reader | 7 | renderMini() in main.js replaces `mini.innerHTML` on every player event, so TalkBack focus on the mini Play button is lost. Grip rows offer no reorder action for TalkBack (only arrow keys). | Add data-key to the mini buttons and restore focus as renderPlayer() does; add Move up / Move down to openRowMenu(). |
| 2. Keyboard / Switch Access and gestures | 4 | Reorder works only by drag or ArrowUp/Down; Switch Access sends neither. Enter in ask() submits through Cancel. Mini player drops focus. Focus scrolls under the fixed bars. | Non-drag move controls, `type="button"` on Cancel, focus restore in renderMini, scroll-padding on html. |
| 3. Visual | 6 | `.mini` has a fixed `height: var(--mini-h)` with `overflow: hidden`, so at textZoom 200% the title and sub lines are clipped; the mini-open focus ring is clipped too. | `min-height` on .mini; `.mini-open:focus-visible{outline-offset:-2px}`. |
| 4. Motor | 6 | No undo or confirm on single-tap data deletion. Seek slider is 28px tall. The grip starts a drag on first touch. 44px targets are below Android's 48dp. | Snackbar with Undo; 44px seek track plus skip ±10s buttons; hold-to-arm grip; `--target: 48px`. |
| 5. Android conventions / WebView | 7 | Sheet header and grab handle scroll away inside `.sheet`. `.shelf-x` runs edge to edge and competes with the system back edge-swipe. | `.sheet-grab,.sheet-top{position:sticky;top:0}`; keep shelves off the outer ~24px. |
| 6. Cognitive load and copy | 7 | The name prompt throws away typed text on Enter or IME Go. Destructive actions have no Undo. The grip label promises arrow keys to users who have none. | Fix ask(); add Undo; reword the grip label. |

FINDINGS:
- [HIGH] Reordering has no single-pointer, non-drag path for touch, Switch Access or TalkBack (views.js grip(); main.js reorder handlers). WCAG 2.5.7, 2.1.1. Fix: Move up / Move down buttons in Edit order and queue, or menu items in openRowMenu().
- [HIGH] The mini player loses focus on every playback state change (main.js renderMini rewrites innerHTML). WCAG 2.4.3. Fix: data-key on mini buttons and restore focus.
- [HIGH] Enter or IME Go in the name prompt submits through Cancel and discards the name (main.js ask(): Cancel is the first submit button). Fix: Cancel as type="button" data-action="close-dialog".
- [HIGH] Focused items scroll under the fixed mini player, tab bar and sticky settings nav (no scroll-padding). WCAG 2.4.11. Fix: html scroll-padding top and bottom.
- [HIGH] One-tap deletion with no undo: menu-remove, menu-unsave, clear-history, queue-clear, queue-remove. WCAG 3.3.4. Fix: snackbar with an Undo button, at least 6s.
- [MEDIUM] Index-based data-keys move focus onto the next item after a removal, so a double tap removes two (like-/menu-/q-rm- keys). Fix: key by track id; fall back to a neighbour, never body.
- [MEDIUM] Drag grip arms on first touch and blocks scrolling on queue rows (always shown in the queue). Fix: hold-to-arm, or gate queue grips behind Edit.
- [MEDIUM] Seek slider 28px tall with a 16px thumb; volume slider default height. Fix: 44px tracks, 24px thumb, skip ±10s buttons.
- [MEDIUM] Adjacent 44px controls with 2-4px gaps, below Android's 48dp (.icon-btn, .row gap, .mini gap). Fix: --target: 48px, larger gaps.
- [MEDIUM] Speed and sleep pickers: narrow selects, icon area does not open the picker, no gap (.np-opt). Fix: select covers the whole control, gap 8px.
- [LOW] Full-screen player closes on a tap in its side margins on tablets (backdrop click handler applies to #np). Fix: skip the player.
- [LOW] Focus ring clipped in the mini player and on shelf tiles (overflow hidden/auto). Fix: outline-offset:-2px.
- [LOW] Small adjacent inline links in the player (artist · on Audius). Fix: drop "on Audius" there; 44px artist link.
- [LOW] Swipe on .np-art likely pointercancels (touch-action auto); swipe has no slop; handle and close scroll away in a long queue. Fix: drop .np-art, 10px slop, sticky header, handle as a button.
- [LOW] One-handed reach: Done in reorder mode and Close player at the top; edge-to-edge shelves fight the back gesture. Fix: sticky bottom Done bar; inset shelves.

WHAT IS GOOD:
- Every gesture except reorder has a visible tap alternative (More button, Close/Cancel, backdrop, Back).
- Swipe and long-press are guarded; pointercancel resets.
- Real destructive actions are confirmed with Cancel autofocused; Delete account needs the password.
- Re-renders restore focus through data-key; route changes focus #view.
- Rows are 56px or taller; navigation and mini player sit in the thumb zone.
- Back follows a predictable order and minimizes on Home.

Not checked: runtime Switch Access and TalkBack behaviour, exact rendered widths, contrast.
