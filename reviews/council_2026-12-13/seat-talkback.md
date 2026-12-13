SEAT: TalkBack and screen reader
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Screen reader | 4 | Whole-node `innerHTML` re-renders (`renderMini`, `renderView` via `refresh()`, `renderPlayer`, `renderQueue` in main.js) remove the node TalkBack is focused on. `#toast` is inert and covered while any modal `<dialog>` is open. Live regions are re-created on every render, so they never announce. | Update nodes in place (mini, current row, transport). Move the toast into the top open dialog. Keep one page-level status region that persists. |
| 2 Keyboard / Switch / gestures | 6 | Reorder works only by drag or ArrowUp/Down on `.grip`. TalkBack and Switch Access touch users can send neither. WCAG 2.5.7. | Add Move up and Move down to the row menu in queue and Edit order mode. |
| 3 Visual / text scaling | 7 | Not checked in depth. `.row-title`/`.tile-title` use nowrap + ellipsis, so at textZoom 200% titles are cut. `fontScale` is missing from `configChanges` in AndroidManifest.xml, so a font-size change recreates the activity, probably reloading the WebView and stopping playback (runtime, not verified). | Let titles wrap to 2 lines. Add `fontScale` to `configChanges`. |
| 4 Motor | 7 | Swipe-to-close and long-press have button equivalents (good). Drag-only reorder. | Same as part 2. |
| 5 Android / WebView | 7 | `.toast` (z-index 30, in body) is drawn under top-layer dialogs. The `contextmenu` preventDefault does not block TalkBack (More is an equivalent). | Put the toast in the open dialog, or make it a popover shown after the dialog. |
| 6 Cognitive / copy | 8 | Like and password-toggle labels flip text while `aria-pressed` also flips, so state is said twice. The `#confirm` dialog is named "Confirm", not the question. | Fixed labels with `aria-pressed`. Name dialogs from their headings. |

FINDINGS:
- [HIGH] Mini player controls lose focus on every press. Where: main.js `renderMini()`; mini buttons have no `data-key`, and `mini.innerHTML` is rebuilt on every non-time player event (two or more per press). WCAG 2.4.3, 4.1.2. Fix: update in place (aria-label, icon, textContent), or at least data-key plus focus restore as in `renderPlayer`.
- [HIGH] Background re-renders throw away TalkBack's place. Where: main.js `refresh()` from `onRemote`, `subscribe`, track changes and `onNetwork` replaces `view.innerHTML`. Restore follows only DOM focus, not accessibility focus, and may yank focus back to an earlier button. Runtime-dependent mapping; the replacement itself is certain. WCAG 2.4.3, 3.2.1. Fix: on 'track' toggle `.is-current` only; replace only the remote block that changed; do not re-render for state the page does not show.
- [HIGH] Toasts are silent and invisible while any dialog is open. Where: index.html `#toast` is a body child; callers fire with `#queue`, `#np` or the menu open (reorder "Moved to position", speed/sleep, radio from the player, menu actions from np-more). showModal makes outside content inert, so the live region does not speak, and the top layer hides it. WCAG 4.1.3. Fix: move the toast into the top open dialog, or keep a status span inside each dialog.
- [HIGH] Reorder cannot be done with TalkBack. Where: views.js `grip()` ("Drag, or use the up and down arrow keys"); main.js drag and ArrowUp/Down handler. WCAG 2.5.7, 2.1.1. Fix: Move up / Move down in `openRowMenu` or per-row buttons; grip label with position.
- [MEDIUM] Player status ("Preparing track", errors) is never announced. Where: views.js `nowPlaying()` `.np-status role=status` rebuilt by `renderPlayer()`; the mini player's `aria-label` hides the error text. WCAG 4.1.3. Fix: static status node in index.html, set textContent; route errors to the global status.
- [MEDIUM] Search results, loading and count are never announced. Where: views.js `audiusResults()` `#audius-panel aria-live` and `skeleton()` role=status, both inside `#results`, which is replaced on every keystroke. WCAG 4.1.3. Fix: one persistent sr-only status outside `#results` with a count; drop aria-live from the panel.
- [MEDIUM] Track row names drop the artist, offline state and now playing. Where: views.js `trackRows()` `aria-label="Play ${title}"`, `upNext()`, `queueView()`, mini `aria-label`. WCAG 1.3.1, 2.5.3. Fix: label with title, artist, saved, now playing, or drop aria-label.
- [MEDIUM] Hidden error text is read as a description. Where: main.js `ask()` `#prompt-error` hidden but referenced by aria-describedby; auth and passwordDialog keep old error text when hiding. WCAG 3.3.1, 1.3.1. Fix: empty the text when hidden.
- [MEDIUM] Confirm dialog announces "Confirm", not the question. Where: index.html `<dialog id="confirm" aria-label="Confirm">`; `confirmAsk()` heading has no id. WCAG 4.1.2. Fix: aria-labelledby and aria-describedby; name #menu/#pick from their heads.
- [MEDIUM] Focus return on dialog close points at a detached opener (mini-open, np-queue, row-menu rebuilt while the dialog is open). WCAG 2.4.3. Fix: store the opener's data-key on open; refocus by key on close.
- [MEDIUM] Route change is not announced. Where: hashchange handler focuses unnamed `#view`; Home's h1 is the greeting. WCAG 2.4.2, 2.4.3. Fix: focus the page h1 after render; sr-only "Home." on Home.
- [MEDIUM] Track change and transport results are not announced. Where: actions next/prev/toggle, `P.onPlayer('track')`. WCAG 4.1.3. Fix: sr-only "Playing X by Y" on user-initiated changes.
- [LOW] Like and show-password buttons state their state twice (label flips plus aria-pressed). WCAG 4.1.2. Fix: fixed labels.
- [LOW] The password field's name includes the toggle button (button inside the label). WCAG 1.3.1, 2.5.3. Fix: move the button out of the label; link passwordDialog's hint.
- [LOW] Seek value may repeat every second; volume has no value text. Where: main.js `renderTime()`; settings volume range. WCAG 4.1.2. Fix: skip valuetext updates while focused; volume in percent.

WHAT IS GOOD:
- Icons and generated covers are decorative; remote images alt=""; icon buttons have specific names.
- Settings semantics: role=switch checkboxes in labels, theme fieldset with legend, labelled selects, set-jump focuses the section heading.
- Sign-in errors set aria-invalid, show the error and focus the field; describedby wired.
- Native showModal dialogs trap focus; #np/#queue/#prompt named by headings; destructive confirms autofocus Cancel; back closes the top dialog.
- Long-press and swipe have visible button equivalents; user-select:none does not affect TalkBack reading.
- Landmarks and headings mostly sound; search has role=search and a label; Audius tabs follow the ARIA tabs pattern.

Not checked: real TalkBack behaviour on a device (focus sync, inert pruning, live-region timing, long-click to contextmenu).
