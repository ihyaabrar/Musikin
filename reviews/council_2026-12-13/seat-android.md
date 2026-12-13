SEAT: Android conventions and WebView
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Screen reader | 6 | `#toast` lives under body; any open modal makes it inert and covers it (main.js toast()). Rest not audited in depth. | Move the toast into the top open dialog. |
| 2 Keyboard / Switch | 6 | In ask(), Enter or the keyboard Done key submits through the first button, Cancel; the typed name is lost. | Cancel as type="button" data-action="close-dialog". |
| 3 Visual | 7 | At 200% the sticky .offline-bar covers the sticky .set-nav; `.set { scroll-margin-top: 84px }` ignores --safe-t. | scroll-margin-top with --safe-t; static offline bar. |
| 4 Motor | 7 | No left/right insets: in landscape, outer tabs, mini Next and content sit under the side nav bar or cutout. | --safe-l/--safe-r on main, .tabs, .mini, .player-inner, .sheet-body, .toast. |
| 5 Android / WebView | 6 | Font size change reloads the WebView (fontScale missing from configChanges). Snackbars hidden under dialogs; bars sit over the keyboard; queue not restored after process death. | configChanges += fontScale|fontWeightAdjustment; toast host; body.typing; persist queue. |
| 6 Cognitive / copy | 7 | Toast fixed at 2.6 s, no Undo after one-tap removals. Back walks through every tab. | Longer toasts with Undo; Back from a top-level tab goes Home. |

FINDINGS:
- [HIGH] Keyboard Done/Go cancels the New/Rename playlist prompts (ask(): Cancel is the first, untyped button). Fix: Cancel type="button" data-action="close-dialog"; enterkeyhint="done".
- [HIGH] Snackbars invisible and silent while the player or a sheet is open (#toast body child; showModal makes it inert). WCAG 4.1.3. Fix: append to top open dialog, set text next frame; dialog-relative bottom.
- [MEDIUM] Changing system font size or Bold text reloads the app and stops music (AndroidManifest configChanges lacks fontScale and fontWeightAdjustment). Fix: add both.
- [MEDIUM] Queue and position lost when Android kills the process (player.queue in memory only). Fix: persist {list,pos,time}; restore paused in startApp.
- [MEDIUM] With the keyboard open, tab bar and mini player sit on top of it; tall modals push buttons off-screen (dialog max-height:none). Fix: body.typing hides bars; .modal max-height + scroll; declare windowSoftInputMode adjustResize.
- [MEDIUM] Left/right safe areas ignored (landscape, cutouts). Fix: --safe-l/--safe-r; hide .mini in short landscape.
- [MEDIUM] Back stack not Android-like: walks every tab; deleted playlist stays in history; history.length counts forward entries. Fix: top-level tabs go Home on back; location.replace after delete; use canGoBack; tap current tab scrolls top.
- [MEDIUM] Backup fails on Android 8-10 (minSdk 26): Filesystem needs WRITE_EXTERNAL_STORAGE below API 30; manifest declares only INTERNET; error blames storage. Fix: permission maxSdkVersion 29 plus requestLegacyExternalStorage, time in file name, honest error; or Cache + share sheet.
- [MEDIUM] Audio focus and headphone unplug probably not handled (plain Audio(); media-session plugin has no requestAudioFocus / BECOMING_NOISY). Not verified at runtime. Fix: native audio focus request and a noisy receiver that dispatches an event to pause.
- [MEDIUM] Vibrations ignore the system Touch feedback setting and fire on every play/pause (Haptics.impact uses vibrator directly). Fix: a Vibration setting, or performHapticFeedback; drop the tick on play/pause.
- [MEDIUM] Settings jump target ends under the sticky bars (scroll-margin 84px vs nav ~61px + safe-t; offline bar covers nav). WCAG 2.4.11 when offline. Fix: calc with --safe-t; static or measured offline bar.
- [MEDIUM] Toasts too fast and no Undo; toast floats 88px too high when no mini player. WCAG 2.2.1 (arguable). Fix: length-based duration, Undo action, body:not(.has-mini) offset.
- [LOW] Back or backdrop can close a password dialog while its action keeps running (Delete account then no reload). Fix: ignore back/backdrop while submit is disabled.
- [LOW] Release hardening: webContentsDebuggingEnabled true; no minWebViewVersion (CSS needs ~117) or errorPath. Fix: drop the key, minWebViewVersion 117, errorPath page.
- [LOW] System surfaces off-brand: Custom Tab toolbar colour, generic notification icon, no overscroll-behavior on sheets. Fix: toolbarColor per theme, override the icon drawable, overscroll-behavior: contain.

WHAT IS GOOD:
- Back closes the top dialog first (DOM order matches open order), leaves reorder mode, resolves form promises, minimizes on Home.
- configChanges covers orientation, screenSize, uiMode, density; textZoom follows fontScale.
- Edge-to-edge set up well: insetsHandling css with env() fallback, status strip, tab bar under the gesture bar, padded player and sheets; setBars maps correctly; Capacitor resizes the WebView for the keyboard.
- contextmenu skips inputs; :active works in Chromium on touch; native overscroll kept.
- Custom Tabs, system share sheet (cancel not an error), media playback foreground service.
- View Transitions feature-detected and off with reduced motion; Material-style confirm dialogs.

Not verified: TalkBack with a moved live region, WebView audio focus, dark-mode flash, live prefers-color-scheme updates.
