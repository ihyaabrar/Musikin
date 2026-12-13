SEAT: UX flow and information architecture designer
SCORES:
| Part | Score | Main problem (location) | Fix |
|---|---|---|---|
| 1 Visual identity | 7 | "Jump back in" items are bordered cards with full-bleed art, which breaks DESIGN.md's "rows not cards" (`.recent-item` styles.css:193,664; screen 01) | Render them with `trackRows` or as flat rows |
| 2 Layout and hierarchy | 6 | The user's own playlists and the offline Collections sit under five online sections on Home (views.js:207-215; screen 03) | Order: hero, Jump back in, Your playlists, then the online shelves |
| 3 Typography | 7 | Each empty source shows a Fraunces 22px title, so "nothing" is the loudest text on screen (`.empty-title`, views.js:93; screen 07) | Use one muted line for empty sources inside search results |
| 4 Colour and theming | 7 | Not my lens. The tint and dark theme read well (screens 17, 18) | — |
| 5 Components | 6 | `.recent-item` has no heart and no More button, and long-press only works on `.row` (views.js:203; main.js:1052) | Give "Jump back in" the standard row with like and More |
| 6 Navigation and IA | 5 | The bottom nav highlights by page type, not by the tab the user came from (main.js:143-145) | Detail pages take the section of the page that opened them |
| 7 Core flows | 6 | You cannot find a liked or played remote song again through Search, and there is no history page (views.js:313) | Search liked, downloaded, playlist and recent tracks locally. Add a "Recently played" page |
| 8 States and feedback | 6 | Three empty-source blocks stack up (screen 07). "Nothing in your collections…" sits above real results (screen 05; views.js:320) | Merge empty sources into one footer line. Drop the local no-match line when remote results exist |
| 9 Copy | 7 | The placeholder "Track, collection or mood" leaves out artists, albums and radio (views.js:258) | "Songs, artists, albums or radio" |
| 10 Android fit | 6 | Detail pages have no top app bar or Up arrow, and no title once the header scrolls away (`detailHead`, views.js:365) | Add a sticky bar with a back arrow and a title that appears on scroll |

Tap counts (from the code):
- **Find and play a song:** 3 taps plus typing (Search tab, field, row). The field is not focused on arrival because focus goes to the h1 (main.js:292).
- **Like:** 1 tap, from any row or the player. From "Jump back in" it is impossible without playing the song first: play, open player, heart (3).
- **Add to playlist:** 3 taps (More, Add to playlist, pick). With no playlists: 4 taps plus typing.
- **Find it again:** liked songs take 3 taps (Library, Liked songs, row). A song played but not liked is only reachable while it is in Home's last 6. After that it is gone.
- **Start radio:** 1 tap from the Home hero, 2 from a row menu. In the player it sits below the fold. The option is silently missing for Internet Archive and radio tracks.
- **Open an album:**
  - Audius: 4 taps plus typing (Search, field, Playlists chip, tile). There is no "Go to album" in the track menu. Through the artist: More, Go to artist, scroll, tile.
  - Internet Archive: the shelf sits below up to 30 Audius rows, up to 50 cover rows and Openverse, roughly 5000px down.
- **Queue:** 2 taps (mini player, then Queue). The mini player's queue button is hidden under 600px (styles.css:327).
- **Back:** system Back only. The logic is sound (main.js:1004-1016).

TOP 5 ISSUES (most severe first):
1. **Search results from five sources are one long, unranked scroll.** Location: views.js:269-299, 311.
   - The chips (Tracks, Artists, Playlists) look like a global filter but only switch the Audius block.
   - Covers, Openverse, the Internet Archive and radio always follow below it.
   - Radio stations come last, after about 100 rows.
   - Fix: one filter chip row at the top: All / Songs / Covers / Artists / Albums / Radio. "All" shows the top 3-4 of each section, each with "See all", which applies that chip. Effort: M.
2. **The nav highlight is wrong for many paths.** Location: main.js:143-145.
   - A saved artist or saved Audius playlist opened from Library highlights Search.
   - Home's "Playlists on Audius" tiles, the "Live radio" Show all link and the hero's artist link highlight Search.
   - A collection opened from Search highlights Home.
   - Back still returns to the right tab, so the highlight contradicts Back.
   - Fix: keep a `section` variable that is set only on tab roots. On a push, record it per hash. Detail routes inherit it. Effort: S.
3. **"Come back to it" has dead ends.**
   - Search's local part only matches generated tracks and imports (views.js:313), so a liked Audius song is reported as matching nothing.
   - There is no history page beyond the 6 items on Home (views.js:182).
   - Internet Archive albums have no Save button (views.js:446-447), unlike Audius sets (views.js:528).
   - Fix:
     - Include `listIds('liked')`, `listIds('downloads')`, playlist tracks and `state.recent` in the local match, under a "In your library" heading.
     - Add a "Recently played" row to Library, plus a "Show all" link on "Jump back in".
     - Add `saveBtn` to `archiveItem` and list saved items in Library.
   - Effort: M.
4. **Duplicated content makes Home and Search longer for nothing.**
   - Search: the "Covers and versions" list repeats rows already in the Audius Tracks list (screens 05 and 06: Claudia The Violinist, AlexXx57, Muro Sla).
   - Home: the hero is `trending[0]`, and the Trending section opens with the same track (views.js:164, 231).
   - Fix: filter covers ids out of `search:`+q, or the reverse, in `moreResults`. Use `ids.slice(1, 7)` on Home Trending while the hero is shown. Effort: S.
5. **The "Jump back in" item is a dead end, and detail pages lack an Up affordance.**
   - The item only plays: no heart, no More, no long-press (views.js:203; main.js:1052 looks for `.row`).
   - Detail pages (screens 14, 17) depend on the back gesture alone and lose their title once the header scrolls away.
   - Fix: reuse `trackRows(recent, 'recent')`. Add a sticky top bar in `detailHead`, `artist`, `audiusSet` and `archiveItem` with a back button that calls `goBack()` and a title revealed on scroll. Effort: M.

Matters of taste, not broken:
- Settings takes one of four primary tabs for a rarely used page. It could move to the Library header, with "Liked" or "Radio" taking the tab.
- Library has sort but no type filter (Playlists / Artists / Albums).
- "Import files" takes equal prime space with "New playlist" (views.js:351-352).
- Liked radio stations land in "Liked songs" next to songs. A separate "Saved stations" list would be clearer.

WHAT IS GOOD (keep it):
- **Back stack:** sheets close first, then edit mode ends, then the page goes back. Tab roots go to Home, and Home goes to the background so the music keeps playing (main.js:1004-1016). Scroll position is restored on back (main.js:287).
- The search query survives detail trips and tab switches (module state). Tapping a result records a recent search.
- One-tap like on every row. Play next and Add to queue in the menu. The queue has undo toasts.
- Deleting a playlist uses `replaceRoute`, so Back never lands on a deleted page (main.js:717).
- Tapping the current tab scrolls to the top (main.js:1020).
- Speed and sleep timer sit in the player as well as in Settings, which is a sensible deliberate duplicate.
- Track menu order (screen 15) is clear. It explains why downloads are unavailable instead of hiding the option.
- Empty states say what to do next.

NOT CHECKED:
- Motion, view transitions, swipe-to-close, long-press timing and haptics. These cannot be seen in screenshots.
- Real Android back-gesture behaviour and the predictive back animation.
- Scroll-restore accuracy when results load asynchronously after a Back.
- Tablet two-column player layout.
- Search behaviour with Jamendo on.
- Audius result relevance and ranking.
- Colour and contrast beyond a glance.

Not done: I did not run the app, so the tap counts come from the code. The pixel distances in issue 1 are estimates from row height times result limits (audius.js:172-173).
