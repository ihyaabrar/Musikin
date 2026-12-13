SEAT: Low vision, large text and colour
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Screen reader | 7 | Lightly checked. views.js `trackRows` aria-label "Play ${title}" replaces content; artist and "Saved for offline" never read. | Full label or drop aria-label. |
| 2 Keyboard / Switch | 7 | No scroll-padding; focused rows can sit under fixed/sticky bars (2.4.11). `.mini { overflow:hidden }` clips the mini-open focus ring. | html scroll-padding; outline-offset:-2px. |
| 3 Visual | 5 | Mini player clips text at 200%. Shuffle, repeat and the current row (on phones) show state by colour alone. Titles cut everywhere, including the menu header. Player footer overflows. | Findings 1-5. |
| 4 Motor | 8 | Lightly checked. 44px targets; Like and More 2px apart, meets 2.5.8 by size. | Not checked in depth. |
| 5 Android / WebView | 7 | Linear text zoom (fontScale*100) doubles headings, unlike Android 14 non-linear scaling. `.offline-bar` and `.set-nav` both stick at top: var(--safe-t) and overlap. Pinch zoom blocked. | Findings 9 and 15. |
| 6 Cognitive / copy | 8 | Lightly checked. `.set-action:disabled { opacity:.55 }` drops the reason text to 2.42:1. | Keep text at full contrast; hide the chevron instead. |

FINDINGS:
- [HIGH] Mini player cuts off title and artist at large text (`.mini` height 68px, overflow hidden; ~84px of text at 200%). WCAG 1.4.4. Fix: height:auto; min-height; measure real height into --mini-h with a ResizeObserver (same for --tab-h).
- [HIGH] Shuffle and repeat show state by colour alone (accent vs muted: 1.07:1 light, 1.21:1 dark). WCAG 1.4.1. Fix: dot under the icon or filled/outline icons.
- [HIGH] On phones the current track is shown by colour alone: `@media (max-width:479px) .row.has-art .row-num { display:none }` hides the now-glyph; accent title vs text is 2.67:1 / 2.25:1. WCAG 1.4.1. Fix: keep the glyph for is-current, or overlay it on the art; bold title.
- [HIGH] Titles are cut off with no way to read them in full (`.row-title`, `.row-sub`, `.tile-title` nowrap ellipsis, also menu header, library names, recent items; title= does nothing on touch). WCAG 1.4.4. Fix: two-line clamp; full text in the menu header.
- [MEDIUM] Player footer pushes the sleep timer off screen at 200% (`.np-foot`, `.np-opts` do not wrap). WCAG 1.4.10. Fix: flex-wrap.
- [MEDIUM] Active tab hard to see: pill is 1.27:1 against the page; icon colour change 1.07:1 / 1.21:1. WCAG 1.4.11, 1.4.1. Fix: solid accent pill with on-accent icon, or filled vs outline icons.
- [MEDIUM] Current Settings chip shown by colour alone (`.set-jump[aria-current]`). WCAG 1.4.1. Fix: reuse the selected chip style (text background).
- [MEDIUM] Dark theme switch on state: white thumb on #6f9fff is 2.60:1. WCAG 1.4.11. Fix: `.switch:checked::after { background: var(--on-accent) }`.
- [MEDIUM] Offline banner grows to ~4 lines at 200% and sticks at the top; overlaps `.set-nav` at the same sticky top. WCAG 1.4.10, 2.4.11. Fix: position static, or shorter text.
- [MEDIUM] Focus can land under fixed and sticky bars (no scroll-padding). WCAG 2.4.11. Fix: html scroll-padding top and bottom.
- [LOW] Fixed tab bar height does not fit large labels (30px icon + 36px label in 64px). WCAG 1.4.4. Fix: height:auto, min-height, measure --tab-h.
- [LOW] Focus ring clipped in the mini player and shelf tiles; on .play-btn the ring is the same colour as the button. WCAG 2.4.7. Fix: outline-offset:-2px; text-coloured ring on solid accent buttons.
- [LOW] Fixed px boxes around text: .row-num 20px, .repeat-one 14px circle, tiny .saved/.verified icons. WCAG 1.4.4. Fix: em sizes.
- [LOW] Seek track and mini progress use --border (1.18:1 / 1.47:1); disabled settings rows at opacity .55. WCAG 1.4.11. Fix: --border-input for tracks; full-opacity text for disabled rows.
- [LOW] Linear text zoom and blocked pinch zoom (MainActivity setTextZoom; viewport meta). Following the system font size meets 1.4.4 on its own. Fix: base zoom on a 15sp body size for Android 14 non-linear scaling; overflow-wrap:break-word on .display; optionally enable WebView zoom (option not verified in Capacitor 9).

WHAT IS GOOD:
- Base palette passes AA in both themes (computed): muted 6.40/6.99 light, 8.78/7.92 dark; accent 5.96/7.25; text on accent 6.51/7.25; danger 6.02/8.55; toast 15.94/16.32; offline bar 14.06; input borders 3.20+.
- Header tint holds: tinted headers never below 5.08/6.07 for muted text; player gradient worst 4.91/5.66.
- Like and Save do not rely on colour (outline vs filled heart; label changes).
- Rows use min-height, so most controls grow with large text; .np-title, .display and bio wrap.
- The app follows the system font size (activity recreated on change; works even though fontScale is not in configChanges).
- Sleep timer state is in the select text; errors pair colour with text.

Caveat: code reading only; widths assume a 360dp phone.
