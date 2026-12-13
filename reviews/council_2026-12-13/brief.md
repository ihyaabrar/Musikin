# Council brief: accessibility and UI/UX audit of Musikin

You sit on a review council. Other seats review the same app through other lenses; you will not see them. Be concrete and evidence-based.

## What the app is
- Android-only app. The UI is vanilla JavaScript (template-literal views, hash router, event delegation via data-action attributes) running inside the Android WebView through Capacitor 9. There is no web/PWA version and no desktop layout any more.
- Music streams from the public Audius API; there are also on-device synthesised "collections" and imported audio files. Local email/password accounts.
- Native glue (src/native.js): Android back button handler (closes top <dialog>, leaves reorder mode, history.back, minimizes on Home), SystemBars style per theme, haptics, system share sheet, Custom Tabs for external links, Filesystem for backup files. MainActivity sets WebView textZoom to the system fontScale.
- Dialogs are native <dialog> elements opened with showModal(): full-screen Now Playing player (#np), bottom sheets (#queue, #menu, #pick) with a grab handle and swipe-down-to-close via pointer events, and modals (#prompt, #confirm).
- Touch patterns: long-press a track row (contextmenu event) opens its menu; drag handle (pointer events) or ArrowUp/Down on the handle reorders playlist/queue rows; :active press states replace :hover; body has user-select: none; the viewport meta has maximum-scale=1, user-scalable=no.
- Design direction is in DESIGN.md (cool paper / deep navy, one cobalt accent, Fraunces serif titles, Hanken Grotesk body, hairline rows not cards, 44px minimum targets, AA contrast in both themes, reduced motion respected).

## Already done (do not re-suggest unless you find it is broken)
- 44px tap targets, AA contrast checked for the base palette, prefers-reduced-motion plus an in-app Reduce motion switch, focus restored after re-render via data-key, ARIA tabs pattern with arrow keys on the Audius result tabs, aria-current on nav, live region toast (#toast role=status), skeleton loaders, offline banner.

## Files to read (absolute paths, read-only)
- D:\Github\Musikin\index.html (app shell, dialogs, tab bar)
- D:\Github\Musikin\src\views.js (every screen as a template string)
- D:\Github\Musikin\src\main.js (router, actions, dialogs, gestures, back button, focus handling)
- D:\Github\Musikin\src\styles.css (all styles; tokens at the top)
- D:\Github\Musikin\src\authview.js (sign-in screen)
- D:\Github\Musikin\src\native.js (Android glue)
- D:\Github\Musikin\src\player.js (playback, lock-screen controls)
- D:\Github\Musikin\DESIGN.md (design direction)
- D:\Github\Musikin\android\app\src\main\java\app\musikin\player\MainActivity.java
- D:\Github\Musikin\android\app\src\main\AndroidManifest.xml

## Rubric (score every part, 1-10)
Anchors: 9-10 ready to ship with confidence for disabled users; 7-8 minor work; 5-6 major work; 1-4 blocks a group of users.
1. Screen reader (TalkBack): names, roles, states, dialogs, focus order, live announcements.
2. Keyboard / Switch Access and gestures: every action reachable without gestures or dragging; focus visible and logical.
3. Visual: contrast (text, non-text, focus ring) in both themes and on tinted headers, colour not the only signal, text scaling to fontScale 2.0 (textZoom 200%) without clipping or overlap.
4. Motor: target size and spacing (WCAG 2.5.8), accidental activation (long-press, swipe, back), one-handed reach.
5. Android conventions and WebView behaviour: back, system bars and insets, keyboard (IME) handling, contextmenu, user-select, sticky/fixed with insets, 100dvh.
6. Cognitive load and copy: clarity of labels, errors, confirmations, consistency, predictable behaviour.

## Rules
- Read-only. Do not edit or create files in D:\Github\Musikin.
- Every criticism names a location (file plus selector, function name, or a short markup phrase) and a concrete code-level fix.
- Give the WCAG 2.2 criterion when one applies, and a severity: HIGH (blocks a group of users or fails AA), MEDIUM, LOW.
- Quote at most a short phrase. Say "not checked" instead of guessing. Do not re-suggest items in "Already done" unless you show they are broken.
- You cannot run the app; reason from the code. Say when a claim depends on runtime behaviour you could not verify.

## Output format (return exactly this, nothing before it)
SEAT: <your seat name>
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
(one row per rubric part, 1 to 6)
FINDINGS (your lens, most severe first, as many as are real, up to 15):
- [SEVERITY] Title. Where: ... What breaks / for whom / WCAG: ... Fix: ...
WHAT IS GOOD: (3-6 bullets)
