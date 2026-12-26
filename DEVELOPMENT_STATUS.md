# Development status — 2026-12-24

## Paint It Back, the memory game — 2026-12-26 (branch `v2-botched`, not deployed)
- `/v2` now opens on a memory challenge; the silly-face round below is its easy side mode (`/v2?p=pearl`, `/v2?p=mona`). `/v2?l=5` opens level 5, for sharing.
- `src/v2/levels.ts`: 12 levels (missing piece, seconds to look, peeks). Close-ups are cut by `scripts/make-v2-art.py`. A new level needs a line in `CUTS`, `LEVELS` and `LEVEL_WORDS`, and the strip width (`1200%` and `/ 11` in `.lv`) changes with the count.
- `src/v2/judge.ts`: pure scoring. Shape is how well light, dark and color rise and fall in the same places, at three scales, forgiving a slip of about a fingertip. Color is the average Lab distance. Bare spots cost points. The seven paints are colors of real pixels in the missing piece, never averages.
- Mixing (`src/v2/mix.ts`): six tubes, up to 12 drops a pot. Paints multiply rather than average, so yellow and blue make green. `given` in `levels.ts` is how many of the seven pots come ready filled (4 down to 0). With 8 drops nearly every color in the twelve levels can be matched (Lab distance under 9).
- What a bad mix costs in simulation: a good 6-drop match about 2 points, a rough 3-drop one 2 to 26, everything too dark 5 to 19, random paints most of the score. Mixes are kept for another try until the page reloads.
- Brushes (`Touch` in `src/v2/paint.ts`): solid, dry (gaps show the paint below) and blend (drags wet paint), at any size from 8 to 120. In simulation careful blending adds 1 to 7 points; smearing at random usually costs points.
- Simulated scores: bare sheet 0; one flat color at most 28; random scribbles about 12 on average, with a lucky one at 46; quick hand copies mostly 42 to 62; a careful robot 73 to 95.
- Stars at 50, 65 and 80. One star opens the next level, and so do three failed tries. Best scores stay in the browser (`mm-paint-it-back`).
- Not verified: whether real players find the levels fair. Tune `look`, `peeks` and `STARS` after watching a few people play.

## Silly face, the one-minute round — 2026-12-26 (branch `v2-botched`, not deployed)
- `v2.html` + `src/v2/`: two paintings (*Girl with a Pearl Earring*, *Mona Lisa*), start to finish. Rub the dirt off, shine a lamp to find a secret, paint a new face, read about it in The Daily Daub, peel the sheet off, go to the next painting, then on to the memory game.
- Everything that differs between paintings is in `src/v2/paintings.ts` and `WORDS` in `src/v2/text.ts`. A new painting needs an entry in each plus three layers from `scripts/make-v2-art.py`.
- The big game at `/` gains one link ("New: Paint it back"), and its stars/notebook row now shows on short phones too (stars stay hidden on the narrowest and sideways ones).
- "Read to me" reads every label and speech bubble with the device voice. If a picture fails to load, the game says so and offers "Try again".
- The silly face goes on a clear sheet, never on the painting, and nothing calls it a restoration. The peel teaches that real repairs should be removable. `tests/unit/v2.test.ts` guards that wording.
- Every step has a no-drawing button ("Clean it for me", "Show me", "Let Pip paint it").
- Art layers are baked by `scripts/make-v2-art.py`. The curtain is our guess at what the Mauritshuis scans describe. The eyebrows follow Pascal Cotte's 2007 reading of his own scans; it is one engineer's claim, and some art historians have been skeptical of his findings. The game says "one expert thinks" and "our best guess".
- The room is a real old-master gallery: silk damask wall, carved gilt frame and oak chevron floor, all baked by `scripts/make-v2-room.py`. On wide screens the label hangs beside the painting, next to two neighbours. It replaced a plain white wall that looked cheap.
- The label is an engraved brass nameplate. When a player hangs their face, a handwritten note is taped over it, and it peels off with the face.
- The painted face comes alive on the wall (`src/v2/alive.ts`): it blinks, then sneezes, giggles and burps when poked. It moves whatever the player drew by guessing where the eyes and mouth are. With reduced motion on, only the words, sounds and crew react.
- Verified: 88 unit tests, 30/30 Playwright runs, layouts from 320×568 to 1920×1080 including phones held sideways, a full round played in WebKitGTK 2.52. Ready to play in 1.3–1.5 s on a simulated slow phone (4× slower CPU, 9 Mbps, 85 ms); about 1 MB in total.
- Not verified: real phones (iOS Safari above all), the share sheet, how the sounds and read-aloud voice come across, real players, and review by an art teacher or conservator.

## Typography and buttons — 2026-11-14 (live, commit `df921c5`)
- Six-step type scale (12–22px) replaces about 30 ad-hoc sizes; nothing a player reads is below 12px. Higher contrast on faint text; tabular digits for scores.
- One press-down feel for every button; solid secondary buttons; labelled icon buttons on the results card; 42px chips.
- Verified: 65 unit tests, 16/16 Playwright runs; title, results, notebook, settings, HUD and map screenshot-checked at 1280×800, 390×844 and 375×667.

## v2: learning for kids, parents and teachers — 2026-11-13 (live, commit `5fbbe6f`)
- Conservator's Notebook (`src/data/notebook.ts`, `src/ui/notebook.ts`): a page per painting unlocks when any of its stages is restored; three short facts, size, where to see it, three "look closer" hotspots, read-aloud via the device voice.
- Results card: one-line real restorer tip per stage type; Notebook and Share buttons; the card fits 375×667 without scrolling.
- Share (`src/ui/share.ts`): a 4-second before/after clip rendered in the browser and passed to the device share sheet, or downloaded; still image where recording isn't supported.
- Parents & teachers page: safety facts (no ads, purchases, accounts, analytics), what players learn, classroom use.
- Reading level enforced by `tests/unit/notebook.test.ts`: kid text averages 8.3 words per sentence, Flesch–Kincaid grade 2.5.
- Not verified: the 30 facts need review by a teacher; share and read-aloud untested on real phones.


## Audio rebuild — 2026-11-12 (live in production, commit `91618ee`)
- Replaced the synthesized beeps and random-note music with sampled instruments and recorded foley. Engine: `src/core/audio.ts`; score: `src/core/music.ts`; asset list with measured pitches: `src/core/audioAssets.ts`; files: `public/audio/` (145 CC0 recordings, 3.2 MB mono MP3, loaded per gallery). Sources are credited in `ART_LICENSES.md` and the in-game credits.
- Music: one original 3/4 theme arranged for the menu, each of the five galleries, the King Gloopus fight (minor-key march) and the finale. Layers bloom with progress; win, big-win and fail cues resolve in key; stage ambience picks the room reverb.
- SFX: layered recipes with random variation, tonal sounds in the music's key, granular work loops (scrub, peel, spray, flow) and a vacuum motor, formant voices for the Grimelings, stereo from the touch position, effects compression and density ducking.
- Verified: 34 unit tests (new `tests/unit/music.test.ts`: every arrangement in key, no sample stretched beyond a fifth), 12/12 Playwright, build. Audio was recorded from headless Chromium: arrangements level-matched to about -25 LUFS (boss and finale about -23), busy gameplay -15 to -19 LUFS with no clipping, pitch content of each arrangement matches its key. Stages 1, 12 and 24 autoplayed to a win with the right arrangement and no errors.
- Not verified: nobody on the team has listened on real phones yet. Decoded audio reaches roughly 30-45 MB of memory once every gallery has been visited, which is fine on current devices but heavy on old ones.

## Visual polish — 2026-11-11
- In-game HUD restyled as walnut panels with gilt trim; zoomed-in playfield framed in a gilt mat on a dark wall; custom SVG faces replace the emoji in the Botch meter, curse banner and results medal; tool labels wrap instead of truncating; tutorial card relaid out; map thumbnails, stars and scroll offset fixed; results card fits short screens and its "after" image is the clean painting.
- Heroes drawn 1.4x larger in play with a soft spotlight (hit areas unchanged); frogs moved to the felt-and-clay material; Slime King gets an aura and amber target pustules; boat-runner water, courier and crack lines, algae, varnish film and pipe channels redrawn; Crew & Critters page uses the title screen's theatre hall.
- README screenshots refreshed on 2026-11-13.


## Main menu redesign (Design #4) — 2026-10-25 afternoon
- New gallery-hall main menu (`src/ui/title.ts`, `src/ui/menu/scene.ts`, `src/styles/menu.css`). Rationale, limitations and the visual QA log are in `menu-ui-notes.md`.
- The cast is the real in-game cast: same `drawHero` / `drawCritter` renderers. `drawHero` now also returns the front-hand position (rendering unchanged).
- Verified: `npm run build` ✅, `npm test` ✅ (9 tests), `npm run test:e2e` ✅ 12/12 (desktop + Pixel 7). New menu tests: no character overlaps the logo or buttons, wiping removes grime, Play starts stage 1 and Settings opens.
- Screenshots: `screenshots/title-*.jpg` (new) vs `screenshots/before/title-*.jpg` (old).

## What shipped in this update
- **New character system.** Four named heroes (`src/art/crew.ts`) and ten Grimeling species including the King Gloopus boss (`src/art/grimelings.ts`), sharing a felt-and-clay material and face kit (`src/art/draw.ts`). The legacy `drawWorker` / `drawCritter` APIs are unchanged, so every stage uses the new art automatically. Rationale and API: `CHARACTER_BIBLE.md`.
- **Acting in gameplay.** Hero signature moves play on every win. Critters look surprised when the tool gets close, panic when flung or vacuumed, surrender when caught or bottled (King Gloopus included), and celebrate in the showcase.
- **Title screen** has a large hero line-up on the desk (pointer-tracking eyes, rotating signature moves) and a new **Crew & Critters** button.
- **Crew & Critters showcase** (`src/ui/cast.ts`): large live portraits, personality copy, pose/mood switches, and a 20px/48px scale check.
- **Bug fixes found during regression:**
  - Flow-puzzle generator (stages 15 and 18) failed on every seed, because one source could not feed more sinks than it has free neighbours. Paths may now branch off a colour's existing network. Stage 17's layout changed as a side effect.
  - Lasso autoplay (stage 22) never advanced: a shared timer was decremented and incremented in the same frame.
- **Tooling.** Playwright now has its own config (`playwright.config.ts`, `tests/e2e/`) and no longer picks up Vitest files. Smoke tests run on desktop and mobile viewports against the production build.
- In-game wording "soot sprites" is now "soot smudgers".

## Verification evidence (this session)
| Check | Result |
|---|---|
| `npm run build` (tsc + vite) | ✅ passes |
| `npm test` (Vitest) | ✅ 3 files, 9 tests |
| `npm run test:e2e` (Playwright, desktop + Pixel 7) | ✅ 8/8: title ensemble paints and sits below the Play button with no horizontal overflow; showcase lists 4 heroes and ≥5 critters and mood chips work; stage 1 scrub raises real progress; autoplayed stage 1 reaches results. No console errors. |
| QA autoplay solver, all 30 stages (`scripts/autoplay-all.mjs`) | ✅ 27/30 reach the results screen (1–24, 26, 27, 28) ❌ 25, 29, 30 do not finish (see below) |
| Screenshots reviewed by eye | title (1440×900, 390×844, 375×667), Crew & Critters (desktop + phone), stages 1, 2, 22, 24, 25 mid-play, stage 1 win |

## Known gaps / not verified
- **Stage 25 (Clean the Reflection):** the autoplay solver plateaus around 60% cleaned with many fragile-zone mistakes. It's unclear whether the stage needs tuning or the solver is too clumsy. Needs a human playtest.
- **Stage 29 (Bridge the Gap):** the solver reaches about 90% and keeps failing bridge tests. Human winnability not confirmed.
- **Stage 30 (The Final Touch):** the solver stalls around 75%, so the finale cinematic is reachable only if a human can finish. Not confirmed this session.
- **No full human playtest** of all 30 stages, and no testing on physical iOS/Android devices. Mobile was checked only with emulated viewports.
- Frog crews (`drawFrog`), boats and village props still use the original simpler art. They work, but they aren't upgraded to the new material yet.
- Hero identity in crowds is derived from the walker seed, so crowds mix all four heroes. Teams in stage 23 keep their team colour as the outfit.
- **Licensing:** no open-source licence has been chosen for the code. Paintings need a rights review before any commercial sale (see `ART_LICENSES.md`).

## Deployment
- Cloudflare Pages project `masterpiece-mayhem`, deployed by **manual Wrangler direct upload** of `dist/` (`npx wrangler pages deploy dist --project-name masterpiece-mayhem --branch main`). Pushing to GitHub does **not** redeploy yet. To make it automatic, connect the GitHub repo in the Cloudflare dashboard (Workers & Pages → project → Settings → Builds, with build command `npm run build` and output `dist`), or add a GitHub Action with a scoped Cloudflare API token stored as a repo secret.

## Suggested next steps
1. Human-playtest stages 25, 29 and 30. Tune difficulty, or fix the solvers so all 30 are regression-covered.
2. Bring frogs, boats and huts onto the felt-and-clay material, and add hero callouts (named speech bubbles) during tutorials.
3. Add per-stage hero assignments (e.g. Mo on lifting stages, Zuzu on courier stages) so the cast's jobs match their bios.
4. Make deploys automatic via Git integration.
