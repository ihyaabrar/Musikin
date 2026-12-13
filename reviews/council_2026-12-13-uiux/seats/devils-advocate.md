SEAT: Devil's advocate
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Visual identity | 5 | The groove motif only appears on synth collections, mood tiles and fallback covers. The screens people use most (Home, search, player: 01, 05, 12, 16) look like a generic navy-and-blue player with a serif H1 | Put the motif into the chrome: groove rings behind the Home hero, a groove-ring progress indicator on `.mini`, rings in the player header tint |
| 2 Layout and hierarchy | 6 | Home order puts global content (hero, Trending) above personal content; "Because you liked" sits under Trending (views.js:229-236) | Order: resume, Jump back in, Because you liked, then Trending |
| 3 Typography | 7 | `.empty-title` 20px Fraunces (styles.css:295) is bigger than the section headings it sits under, so "nothing found" outranks real content (07). The italic `.np-title` (styles.css:344) is outside DESIGN.md | Use 15px muted sans for inline empties. Make `.np-title` roman, as DESIGN.md specifies |
| 4 Colour and theming | 7 | When artwork loads late, the high-contrast generated cover switches abruptly to the real art (11) | Fade the `img` in on load (opacity 0, then 1). Use `plainCover` tones under remote art |
| 5 Components | 6 | Two row languages on one screen: boxed `.recent-item` (styles.css:193-198) next to hairline `.rows`, plus boxed `.np-card` (styles.css:673). Both break "no boxed cards" | Render Jump back in with `trackRows` or as a tile shelf. Drop the `.np-card` border and background |
| 6 Navigation and IA | 5 | Five sources plus synth plus files, with no source model. A search stacks 6 sections (views.js:288-298). Mood tiles run a keyword search for "Calm" (main.js:768-773) | Use one ranked results list with source badges. Moods open a curated list |
| 7 Core flows | 6 | You must create an account before hearing a note (main.js:1097, authview.js:14) | Open straight to Home. Make the profile optional |
| 8 States and feedback | 5 | Three stacked empty states fill a full screen with "nothing" (07) | Hide sources that return nothing. Add one summary line |
| 9 Copy and microcopy | 7 | The search placeholder "Track, collection or mood" (views.js:258) hides the main sources and promises a catalogue that is not there | "Artists, songs, albums, radio". Add an expectation line (Issue 2) |
| 10 Android fit | 6 | Sheets end in a "Cancel" row (main.js:511, 532). The player foot uses bare native `<select>`s, "1x ⌄ / ☾ Off ⌄" (views.js:680-681, screen 12) | Remove Cancel (scrim, swipe and back already close the sheet). Make speed and sleep chips that open a sheet |

TOP 5 ISSUES (most severe first):
1. **First run is a sign-up wall with no recovery.** On a new install, the first screen is "Make your account" with email and password (authview.js:14-33, main.js:1097). The account is local only, and "a forgotten password cannot be reset" (authview.js:35). A one-person phone app now has a way to lock people out of their own library. Many will uninstall here. Fix: skip auth entirely and open Home with a default local profile. Offer an optional PIN later in Settings. Effort: M.
2. **The design promises music the catalogue cannot deliver.** History is BTS and Weeknd remixes (01). Searching "perfect ed sheeran" returns only covers (05, 06). Nothing tells the user that big-label originals are absent, so it reads as broken search. Fix: one honest line above the search results and on first Home: "Musikin plays independent and openly licensed music. Big-label originals are not here, but covers and remixes are." Keep and feature "Covers and versions", which is the honest answer. Effort: S.
3. **The synth collections are padding, and the design pushes them.** They are 6 collections of 5 tracks, each 40-64 s long (catalog.js:42). Yet they get a Home shelf (views.js:208-211), the offline hero "Today's pick" (views.js:186-197), the whole mood grid (04), and the empty-playlist button "Browse collections" (views.js:401). A user who taps one hears a minute-long loop and decides the app is a toy. Fix: demote them to one "Offline sounds" row in Library, labelled "About a minute each, made on your phone". Point the empty-playlist button to Search. Make mood tiles open Audius mood or genre lists. Effort: M.
4. **Home is not worth opening twice.** The hero is the global trending #1 (views.js:164), and the same track repeats as row 1 of Trending (02; views.js:231 uses `slice(0, 6)`). The live radio list includes Fox News Radio (03) in a "calm listening room". Up to four legal footnotes close the screen (views.js:216-219), and they repeat Settings > About (views.js:615-619). Fix: when history exists, the hero resumes the last track at its position. Use `ids.slice(1, 7)` for Trending. Filter news and talk tags from `RADIO_TOP` on Home. Remove the Home footnotes. Effort: S.
5. **Search results are cluttered and repetitive.** "Covers and versions" repeats rows already shown under From Audius (Claudia, AlexXx57 and Muro Sla appear in both lists, 05/06). Each source with no results renders a full Fraunces empty state (07; views.js:292-297). The results open with a negative line (views.js:320). Tapping a mood tile focuses the input (main.js:773), which raises the keyboard over the results. Fix: dedupe covers against `search:` ids. Pass `none: null` for the other sources and add one line, "Nothing on Openverse, Internet Archive or radio". Drop the opening negative line when remote results exist. Remove `$('#q').focus()` from `mood`. Effort: S.

WHAT IS GOOD (keep it):
- The palette is calm and disciplined, one cobalt action colour in both themes. The dark Internet Archive page with its teal header tint (17) looks good and shows the tint idea working.
- "Covers and versions" is a clever, honest answer to the catalogue gap. Make it the headline, not a duplicate.
- The bottom nav with its pill indicator, the floating mini player with a progress edge, and the track sheet with a grab handle (15) are clean and close to Material.
- The Settings grouping and its copy are clear ("Adds to this library. Nothing is removed.").
- Microcopy is plain and short throughout. Empty states say what to do next.
- Hairline track rows with like and More at 44px are consistent wherever `trackRows` is used.

NOT CHECKED:
- Motion, View Transitions, haptics, swipe-to-close, the back gesture and press states (screenshots only).
- How the synth collections actually sound. I judged them on length and count, not quality.
- The sign-in screen visually (there is no screenshot; reviewed from code).
- The tablet and landscape player, offline mode, the error and retry states, and live radio playback.
- Library alignment: in 08 the `.lib-item` art looks inset about 8px from the page edge (`padding: 8px`, styles.css:260). I did not confirm this against the computed layout.
