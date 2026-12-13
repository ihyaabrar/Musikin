SEAT: Devil's advocate and cognitive load
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1. Screen reader | 5 | `#toast` sits outside every dialog, so it goes inert under showModal(). `.np-status role=status` and the skeleton role=status are rebuilt by innerHTML; the `#confirm` name is always "Confirm". | Toast inside the topmost open dialog; one live region; aria-labelledby/describedby on confirm. |
| 2. Keyboard / Switch / gestures | 5 | `renderMini` replaces innerHTML and never restores focus. Reorder needs a drag or arrow keys. | data-key and focus restore on mini; Move up / Move down in the row menu. |
| 3. Visual | 6 | Shuffle and repeat show on/off by colour alone; --muted #4c5a70 and --accent #1c56c9 are about 1.1:1 apart in luminance (`.icon-btn.is-on`). `.mini` fixed 68px with overflow hidden clips at textZoom 200%. | Non-colour on marker (pill or dot); `.mini` min-height. |
| 4. Motor | 6 | Focus restored by row index: unliking in Liked songs moves focus to the next track's heart. "Jump back in" reorders right after a tap. | Key by track id; freeze recent order while Home is open. |
| 5. Android / WebView | 6 | Back walks through every tab switch and loses scroll position (hashchange scrollTo(0,0)). A deleted playlist stays in history and Back leads to "Not found". | location.replace for tab switches and after deletes; store scrollY per entry. |
| 6. Cognitive load and copy | 5 | Heart means Like and also Save; "Save" means library, offline and backup. Clear library confirm text is wrong. Errors and the backup path vanish after 2600 ms. Some actions do nothing or delete data with no feedback. | See findings. |

FINDINGS:
- [HIGH] Toasts are invisible and silent whenever a dialog is open (player speed/sleep, radio from the player, menu actions from np-more, queue reorder). WCAG 4.1.3. Fix: append the toast to the top open dialog.
- [HIGH] Focus is not restored after every re-render; the brief overstates this. renderMini has no focusKey logic; closing #np returns focus to a replaced .mini-open; tiles, lib-items, genres, "Show all", the Audius link and bio summary have no data-key and lose focus on every onRemote refresh; every track change rebuilds the page. WCAG 2.4.3. Fix: data-keys, close listener on #np focusing the mini, toggle .is-current in place.
- [HIGH] Reorder has no single-pointer alternative; its label promises keys TalkBack cannot send (views.js grip()). WCAG 2.5.7. Fix: Move up / Move down in openRowMenu.
- [HIGH] Shuffle and repeat states are shown by colour alone (`.icon-btn.is-on`). WCAG 1.4.1, 1.4.11. Fix: accent pill background or a dot.
- [HIGH] Confirmation dialogs do not tell screen reader users what they confirm (`#confirm aria-label="Confirm"`; `#menu aria-label="Track options"`). WCAG 4.1.2, 1.3.1. Fix: aria-labelledby/describedby.
- [HIGH] Player errors and loading states are not announced (np-status, skeleton, #audius-panel rebuilt by innerHTML). Runtime-dependent. WCAG 4.1.3. Fix: one persistent status region per context.
- [MEDIUM] Focus restored by index turns one press into a change to a different track (like-key by index; recent list reorders after a tap). WCAG 2.4.3, 3.3.4. Fix: key by track id; freeze recent order.
- [MEDIUM] Toasts last a fixed 2600 ms, including errors and the only place the backup path appears; stale text stays in the DOM. WCAG 2.2.1. Fix: length-based duration, errors 8 s or until tapped, clear text after hiding, last-backup row in Settings.
- [MEDIUM] "Clear my library" deletes more than it says: downloads, saved artists and playlists, recent searches, and every preference including Reduce motion (store.js clearAccountData removes the whole key). No feedback after reload. WCAG 3.3.4. Fix: keep preferences; accurate copy; toast after reload.
- [MEDIUM] Data-changing actions have no confirm and no undo (menu-remove, menu-unsave, clear-history, queue-clear, unlike in Liked songs, radio replacing the queue). WCAG 3.3.4. Fix: undo snackbar; confirm for clear-history and remove download; keep hand-queued items on radio.
- [MEDIUM] One concept, several names, and the reverse: heart for Like and for Save (saveBtn); Save for library/offline/backup; "Delete from this device" for a harmless action; radio/similar naming; "Up next" vs "Next up"; search label vs placeholder. WCAG 3.2.4. Fix: unify vocabulary.
- [MEDIUM] Back and the tab bar behave unpredictably: scroll lost on back, every tab switch is a history entry, back after delete opens "Not found", saved artist from Library highlights Search, tapping the current tab does nothing. Fix: scroll restore, location.replace, remember section, tap current tab scrolls to top.
- [MEDIUM] Some actions do nothing or happen with no feedback: Next at the end of a collection, auto-radio streams unpicked tracks on mobile data, sleep timer stops silently (setTimeout while screen off, not verified). Fix: "End of the queue" toast and aria-disabled; auto-radio toast; timeupdate backup check; message after timed stop.
- [MEDIUM] A password for a server-less app adds a memory test with no recovery; the warning sits after the submit button. Fix: note above submit; optional no-account profile; delete account without password from sign-in.
- [LOW] Copy details: "Check your internet connection" when online; "Browse collections" goes to #/; "the More button" has no visible label; volume reads 0.9; three sleep phrasings; "my" vs "your"; jargon explained only in footnotes. Fix: per item.

WHAT IS GOOD:
- Reduced motion holds in code (motionOk gates, [data-motion='reduce'] blanket rule).
- Confirm dialogs autofocus Cancel, use btn-danger; danger rows grouped with a backup hint.
- Auth and password errors are specific, tied to the field, and say what to do.
- Offline bar and Audius errors say what still works; Up next says what happens after the track.
- Back order is sensible and minimizes with music playing.
- Copy is mostly short and plain; settings descriptions state consequences.

Not checked: real TalkBack, WebView focus restore and live regions on a device; tinted header contrast; IME.
