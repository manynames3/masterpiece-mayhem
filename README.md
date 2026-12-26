# Masterpiece Mayhem: Tiny Restorers

**Shrink down. Dive into the world's most famous paintings. Save them from a gallery full of grime.**

### ▶ [Play it free in your browser → masterpiece-mayhem.pages.dev](https://masterpiece-mayhem.pages.dev)

No download, no sign-up, no ads. Works with a mouse or a thumb, on desktop or phone.

**Want a quicker challenge?** [Paint It Back](https://masterpiece-mayhem.pages.dev/v2): look at a famous painting for a few seconds. A piece vanishes. Paint it back from memory and see how close you got.

**At a glance:** 10 public-domain masterpieces · 30 stages across 14 game mechanics · an original score arranged for every gallery · a fact notebook written at a 2nd-grade reading level · no accounts, ads or tracking · 131 KB of gzipped JavaScript, no game engine.

**Reviewing the project?** Start with [the decisions that mattered](#how-it-was-built-the-decisions-that-mattered), then [what's next](#whats-next-in-priority-order) and [what isn't verified yet](#status-the-honest-version).

![Main menu: a gilded Girl with a Pearl Earring under amber varnish in a velvet-curtained gallery, with Pip scrubbing from a scaffold, Professor Bristlebrow inspecting the frame, Big Mo holding the ladder and Zuzu chasing a soot critter across the top of the frame](screenshots/title-desktop.jpg)

---

## What it is

You know the Mona Lisa. You've never seen her like this.

![Scrubbing soot off the Mona Lisa with the crew, then pulling back to reveal the restored painting and the results card](screenshots/restore.gif)

Masterpiece Mayhem drops you *into* ten famous paintings. Brushstrokes become hills, varnish becomes a peeling amber sky, and a crack in the paint becomes a road your crew drives pigment down. You scrub, peel, polish, route, lasso and build your way through **30 stages**, and each one ends the same way: you pull back and watch a masterpiece come back to life.

- **Play it right away.** On a throttled mid-range phone the menu is ready in 1.8 s, and a new player's first scrub comes 9.5 s after tapping Play.
- **Stay for the variety.** Varnish peels, crack-road logistics, Seurat colour-mixing puzzles, a lasso roundup, a bridge-building physics puzzle and a three-phase slime-king boss fight.
- **Mistakes are fun, not fatal.** Over-scrub and the **Botch Meter** curses the painting with goofy, temporary distortions.

## The memory game: Paint It Back

![Three moments from level 1: mixing a green from white, yellow and blue, Van Gogh's moon painted back from memory, and the score](screenshots/v2-memory.jpg)

A separate game at `/v2`. A few seconds to look, then a piece of the painting is gone, and you mix the colors and paint it back. Filling only the missing piece is what real restorers call inpainting.

- **Twelve levels that get harder.** From Van Gogh's moon to the whole Mona Lisa face with no peeking, including one painted upside down, a real art-class exercise.
- **A score you can work on.** Shape and color are marked against the real painting. Stars at 50%, 65% and 80%. Yours and the real one then swap back and forth, and the professor names the one thing to fix, such as "Your colors are too blue. Add a little yellow."
- **Mix your own colors.** Drop white, yellow, red, blue, brown and black into a pot until it looks right. It mixes like paint, so yellow and blue make green. Early levels hand you a few real colors from the painting. The last two hand you none.
- **Tools that reward control.** Any thickness from a hairline to a broad brush, a dry brush that lets the paint below show through, and a finger to blend wet edges.
- **Hard to fool.** In simulated play a bare sheet scores 0, one flat color at most 28, random scribbles about 12 on average, and most careful copies 75 to 95.
- **Beat a friend.** The front page of *The Daily Daub* shows both versions side by side, with a link to the same level.

### Also inside: Silly face

![Two finished rounds: Girl with a Pearl Earring and Mona Lisa, each with a silly face painted on a clear sheet, mid-sneeze](screenshots/v2-faces.jpg)

The easy one, for little ones. Rub the dirt off, shine a lamp to find what scans of the real painting revealed, then paint a silly face that sneezes.

- **The joke is the lesson.** The silly face goes on a clear sheet, never on the painting, and it always peels off. Real repairs should be removable too.
- **Guesses are called guesses.** The green curtain and the eyebrows are labelled "our best guess", because that's what they are.
- **No drawing or reading needed.** In Silly face, every step has a do-it-for-me button, and "Read to me" says each label out loud.

## For kids, parents and teachers

The learning lives inside the play, not in quizzes.

![A Conservator's Notebook page for The Night Watch with three short facts, next to the look-closer view zoomed in on a hotspot about the captain's hand shadow](screenshots/notebook.jpg)

- **Conservator's Notebook.** Restoring any stage unlocks that painting's page: a fun opener, three short true facts, its size in kid terms ("taller than a basketball hoop") and where to see it in real life.
- **Look closer.** Numbered spots zoom into the real painting: the shadow of a hand on a coat, a missing eyebrow, Fuji hiding behind a wave.
- **Read to me.** Pages and captions can be read aloud with the device's built-in voice.
- **Real restorer tips.** Each results screen ends with one line about how real conservators work: test first, be gentle, keep repairs undo-able, write it down.
- **Written for early readers.** The notebook pages and restorer tips average 8.3 words per sentence (Flesch–Kincaid grade 2.5), and the test suite fails if anyone makes them harder.
- **Safe by design.** No ads, purchases, accounts, chat or analytics. Progress stays in the browser. Sharing a before/after clip only happens when the player taps Share, through the device's own share sheet.

A **Parents & teachers** page in Settings covers what players learn and how to use it in class.

## Meet the cast

![Crew & Critters showcase: Pip Sudsworth and Professor Bristlebrow](screenshots/crew-desktop.jpg)

**The Tiny Restorers**: four heroes, four silhouettes, four personalities.

| | |
|---|---|
| **Pip Sudsworth**, rookie scrubber | Gumdrop-shaped, freckled, wearing the crew's lucky sponge as a hat. |
| **Professor Bristlebrow**, senior conservator | Tall and theatrical, with brush-tip hair, a walrus moustache and a brass loupe. |
| **Big Mo Brogan**, lifter & scaffold boss | A gentle giant in a hard hat three sizes too small. |
| **Zuzu Glimmer**, lamplighter & pigment courier | The smallest and fastest, with an antenna lantern. |

**The Grimelings** are the troublemakers, led by **King Gloopus**, who swallowed a paintbrush, a button and a crown and kept the crown. They sneak, panic and wave a tiny white flag when you catch them. Design notes: [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md).

## Ten masterpieces, five galleries, 30 stages

| Gallery | Paintings | You'll… |
|---|---|---|
| **I · Discovery** | *Mona Lisa*, *The Night Watch* | scrub soot, vacuum a germ village, mend cracks, peel golden varnish |
| **II · Restoration Workshop** | *Girl with a Pearl Earring*, *The Great Wave* | buff a pearl, route crack couriers, blast foam, steer rescue boats |
| **III · Living Canvas** | *Water Lilies*, *The Starry Night* | vacuum algae, command frog crews, surf brushstrokes, route pigment rivers |
| **IV · Color Kingdom** | *La Grande Jatte*, *Garden of Earthly Delights* | mix optical dots, lasso ink-imps, beat the Slime King |
| **V · Impossible Gallery** | *Arnolfini Portrait*, *Creation of Adam* | clean a convex mirror, dive into recursive reflections, build a bridge between fingertips |

![Stage 24 boss fight: King Gloopus in the Garden of Earthly Delights](screenshots/stage24-boss.jpg)

<p>
  <img src="screenshots/title-mobile.jpg" alt="Main menu on a phone" width="260">
  <img src="screenshots/crew-mobile.jpg" alt="Crew & Critters on a phone" width="260">
  <img src="screenshots/stage2-mobile.jpg" alt="Germ Town stage on a phone" width="260">
</p>

## Music & sound

One original waltz theme, re-orchestrated for each room: a wind-up music box on the menu, pizzicato strings in Gallery I, marimba and flute in II, flute over harp in III, a cheeky bassoon in IV, clarinet and parlour piano in V, a minor-key march for King Gloopus and a slow hymn for the finale.

- **It grows as you restore.** Extra parts come in as the painting gets cleaner, and the win resolves the tune in key.
- **Sound that follows your hand.** 145 CC0 recordings (3.2 MB, loaded per gallery), layered so scrubbing, peeling and spraying get denser the harder you work.

## How it was built: the decisions that mattered

| Decision | Why | Trade-off accepted | How it was checked |
|---|---|---|---|
| No game engine or UI framework (Canvas 2D + plain DOM) | Fast first load on school Chromebooks and old phones; full control of the look | More code written by hand | 131 KB gzipped JS, two runtime dependencies (both fonts); first paint 0.9 s and menu ready 1.8 s on a throttled mid-range phone* |
| Characters drawn in code, not sprite sheets | One felt-and-clay material for 4 heroes and 10 critters, at any size, in any mood | Art iteration happens in TypeScript | A Crew & Critters page and a 20px/48px readability check |
| Public-domain paintings with a fallback | Real masterpieces, never a broken image | Commercial release still needs a rights review (stated below) | Each file's status confirmed through the Wikimedia Commons API |
| Free CC0 recordings over a commissioned score | Real instruments now, at no cost; a composer can drop in later | A ceiling short of a bespoke score | Audio recorded from the engine: arrangements level-matched within about 1 LU, no clipping, pitch content matches each key |
| Learning inside play, not quizzes | Kids skip text that blocks them | Less content than a lesson plan | Reading is optional; the results card fits a small phone with Next always on screen |
| 2nd-grade reading level, enforced | Teachers and parents need it to be truly readable | Fewer, shorter facts | Unit tests cap sentence length and reading grade |
| Privacy by default | Children are the audience | No leaderboards or cloud saves | No network calls beyond the game's own assets |

<sub>*Measured 2026-11-15 on the production build in Chromium at 390×844, with the CPU slowed 4× and a 4G-like connection (9 Mbps, 85 ms latency); median of three runs. First visit transfers 1.2 MB in total, including fonts and the title painting.</sub>

## What's next (in priority order)

1. **Teacher review of the 30 notebook facts.** Accuracy is the whole value for schools, and it is cheap to check.
2. **Playtest with children on real phones.** The share clip, read-aloud and touch feel depend on the device and have only been tested in desktop Chromium.
3. **Make stages 25, 29 and 30 reliably winnable.** The automated solver can't finish them yet, which means some children may not either.
4. **Classroom mode.** Join with a code, no student accounts, sessions sized for a 15-minute lesson slot.
5. **Rights review before any commercial release**, swapping in museums' own open-access images where needed.
6. **A commissioned score** once there's a budget. The audio engine already plays any recorded arrangement.

**Deliberately not planned:** accounts, leaderboards, ads and in-app purchases. They add risk for a young audience and none of them make the game better at its job.

## Built for everyone
- **Accessible:** keyboard controls (Esc/P pause, Z zoom, H hint, 1–9 tools), focus rings, ARIA labels, live objective updates, reduced-motion mode, separate sound and music toggles, a six-step type scale with nothing below 12px.
- **Lightweight:** 131 KB of gzipped JavaScript and 15 KB of CSS. The first visit transfers 1.2 MB in total; other paintings and each gallery's audio load when needed.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:5173 (or the port Vite prints)
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ on http://localhost:4173
```

`?stage=12` jumps to an unlocked stage; `?qa` unlocks everything.

## Tests
- **Unit (Vitest):** `npm test` runs 88 tests, including the musical score (every note in key) and the notebook (sentence length and reading grade).
- **Browser (Playwright):** `npm run test:e2e` builds the production bundle and runs 15 flows on desktop and phone: menu layout, real grime removal, routing, the cast page, scrub progress, a full stage win, the notebook, the parents page, and both parts of the `/v2` game.
- **Autoplay regression:** `node scripts/autoplay-all.mjs 1-30` runs the built-in solver on every stage against a running dev server.

## Status: the honest version
Playable today and live. What is verified and what isn't is in [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md). In short:
- All 30 stages load and are interactive; the automated solver finishes 27. Stages 25, 29 and 30 haven't been confirmed winnable by the solver.
- No full human playtest on real phones yet, including the share clip and read-aloud, which depend on device features.
- The `/v2` game has been played through in Chromium and in WebKitGTK (a relative of Safari), not on a real iPhone, and no children, art teachers or conservators have tried it yet. Its scoring was tuned on simulated paintings, so real players may find levels easier or harder than intended.
- The 30 notebook facts were written from well-documented sources and are pending review by a teacher.

## Credits & a friendly warning
The paintings are public-domain works, bundled as downscaled Wikimedia Commons files marked *Public domain*. Some museums restrict commercial use of photos of their collections, so **a rights review is required before any commercial release** (details in [ART_LICENSES.md](ART_LICENSES.md)). Everything else is original; the recordings it plays are CC0, from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and [Kenney](https://kenney.nl).

> 🧽 **This is a fantasy.** Never scrub, peel, polish or spray a real painting. Leave that to trained conservators.

## License
Source code © 2026 manynames3, all rights reserved for now (no open-source licence chosen yet). Painting reproductions are public domain as described above. Audio recordings are CC0. Fonts: SIL Open Font License.
