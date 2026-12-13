# Anonymous cross-review

Responses were shuffled before review. Key: A = Android platform, B = States and copy, C = Devil's advocate, D = Visual designer, E = UX flow and IA.

CROSS-REVIEW (checked against source and screens 01-03, 05-07, 11, 12, 15, 17)

## 1. Fact-check by response

**Response A.** I checked about 14 claims. Nearly all hold:
- `.mini` +8px (css:317), `.icon-btn` 44px (:146), tab 64px/44px (:105, :112), seek 28px (:348).
- Sheets rise `translateY(32px)` plus fade (:532, :535). `--hover` 5% (:12). `.search` not sticky (:265). `.toast-btn` underlined (:405).
- Horizontal `more` dots (icons.js:13). Cancel rows (main.js:511, 532, 948). Speed toast (main.js:830-831).
- Swipe handles close only (main.js:1060-1092). `backButton` always calls `minimizeApp` (native.js:28). `webContentsDebuggingEnabled: true` (capacitor.config.json:7).

Wrong or overstated:
- "`.recent-item:active` only changes the border, :198" is wrong. css:556 also scales it to 0.96, and A itself cites that line.
- The solid nav pill does contradict DESIGN.md's "soft accent pill". But the comment at css:117 says the solid fill is deliberate, for 3:1 contrast from the accessibility fixes. A's soft-container fix would undo that unless it is re-checked.

**Response B.** I checked about 10 claims. These hold:
- Covers duplicate the Audius hits (screens 05 and 06).
- `.empty-title` 20px vs `.section-h` 17px. `.footnote` margin-top 48px. `.row-dur` hidden on art rows (:240).
- The negative opening line (views.js:320). "Check your internet connection" on any error (views.js:119).
- `audiusCredit` ("Trending and genre tracks") reused on artist and Audius-set pages (views.js:495, 532).
- The radio list credits Openverse and the Internet Archive (views.js:434 uses `freeCredit` for `rb-`).
- The Downloads sentence is repeated (views.js:420-421). Radio fires two toasts (main.js:738, 742). `notFound` offers only a Library button (views.js:627).

Overstated:
- "five empty blocks" in screen 07: the screen shows three. With Jamendo off, at most four can render (covers, Openverse, Archive, radio).
- "up to six Could not reach" blocks: five with Jamendo off.

**Response C.** I checked about 11 claims. These hold:
- Auth wall on first run (main.js:1190 calls `showAuth()`). "cannot be reset" (authview.js:35).
- The hero is trending[0] and repeats as Trending #1 (views.js:164, :231; screens 01, 02).
- Mood tiles run a keyword search and then `$('#q').focus()` (main.js:767-773).
- Synth tracks are 40-64 s (catalog.js:42), in 6 collections.
- Fox News Radio on Home (screen 03). The covers dupes it names (Claudia, AlexXx57, Muro Sla). "Because you liked" sits under Trending. `.lib-item` padding 8px.

Overstated:
- "Make `.np-title` roman, as DESIGN.md specifies": DESIGN.md says nothing about italic or roman. It only says weight 400, never bold. D's wording ("never mentions") is the accurate one.
- "A search stacks 6 sections": five with Jamendo off, plus the local line.
- main.js:1097 is where `showAuth` is defined, not where it is called. Minor.

**Response D.** I checked about 12 claims. These hold:
- The tint is a plain 8x8 average (main.js:229-238). Archive and radio art is untintable (views.js:20).
- The player tints first from the placeholder fill (main.js:375).
- The placeholder is `plainCover`, the single-ring "yours" cover (views.js:36, covers.js:26-31). Screen 11 shows a blue ring with the image painting in from the top.
- Shelf snap gutter: tiles have `scroll-snap-align: start` (:213, :600), and there is no `scroll-padding` on `.shelf` or `.shelf-x`. Screens 02 and 03 show NWO HITS and Collections flush at x=0.
- The mini player reuses the 2-line `.row-title` clamp, so it shows 3 lines (screen 01).
- Three CSS rules are each defined twice (:139/:464, :584/:707, :685/:719).
- Album rows repeat the cover (screen 17). Italic `.np-title` (:344).

Overstated:
- "Home shows one track 3 times". The hero track appears twice (hero and Trending #1). The mini player and Jump back in show a different track (Dynamite).
- "6 stacked source sections": five with Jamendo off.

**Response E.** I checked about 11 claims. These hold:
- The nav highlight logic (main.js:143-145) gives every path E lists. Artist, Audius-set, Archive and non-trending `a` routes highlight Search, including Home's Playlists tiles, the Live radio "Show all" and the hero artist link. Collections highlight Home.
- Local search matches only generated tracks and imports (views.js:313-314).
- Archive items have no `saveBtn`; Audius sets do (:528).
- Long-press looks only for `.row` (main.js:1052).
- Focus goes to the h1 on arrival (main.js:292). The mini player's queue button is `hide-sm` under 600px. `replaceRoute` after delete (main.js:717). The chips switch only the Audius block.

Wrong:
- "`.empty-title` Fraunces 22px": the code is 20px (css:295). 22 is DESIGN.md's scale step, which makes 20 off-scale, but E's figure is wrong.

## 2. Claims only one response makes

- A: debugging is enabled in release, and Back on Home always minimises the app, which defeats predictive back. Both hold in code. A also says the mini player cannot be swiped; that holds.
- B: the credits are wrong on artist, set and radio pages; the two radio toasts; the `notFound` mismatch. All hold.
- C: the account wall with no recovery holds and is the highest-impact unique point. The synth collections being "padding" is accurate on length and count; the "toy" verdict is taste.
- D: scroll-snap gutter, grey or invented tint, ring placeholder, duplicate CSS. All hold.
- E: wrong nav highlight, liked remote tracks missing from local search, no Save on Archive albums. All hold.

## 3. Disagreements

- **Nav pill.** A says the solid pill breaks DESIGN.md; C praises it. Both are partly right. It is a known trade-off for contrast. Either update DESIGN.md, or use a soft pill only after checking its contrast.
- **Header tint.** D rates it 5 (grey or wrong hue); C and E say the screen 17 tint "looks good". The mechanism favours D: the teal in screen 17 is not from the photo, because Archive art cannot be sampled. Whether it looks good is taste. Note that the plain average is what DESIGN.md itself specifies, so D is criticising the spec, not a bug.
- **Collections.** D wants them promoted, as the identity motif. C wants them demoted, as padding. C's facts (5 tracks of 40-64 s) favour demoting the content. D's point holds for the motif: carry the groove rings into the chrome, as C also suggests.
- **Menu note in screen 15.** B says it breaks the list and blames the artist; E praises it for explaining. B's fix (a disabled "Save for offline" row with a "Streaming only" subline) keeps E's explanation and fixes B's complaint.
- **Speed and sleep selects.** A and C want sheets; E praises having them in the player too. These do not conflict: keep the controls in the player and change the widget.

FINAL RANKING:
1. Response D
2. Response E
3. Response C
4. Response A
5. Response B

Not checked: MainActivity.java inset claims, D's type-scale list, the `tintHsl` saturation output, and screens 04, 08-10, 13, 14, 16, 18.
