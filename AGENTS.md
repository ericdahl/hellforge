# Notes for agents

The README's **Development** section has the commands and a map of the code. This file covers what isn't obvious from either.

## Releasing

Every change a player can notice is a release. Docs, tests and refactors are not.

1. Bump `version` in `package.json` and in both places in `package-lock.json`.
2. Add an entry to the top of `src/changelog.ts` (`tests/changelog.test.ts` fails if it doesn't match `package.json`). Players read it in game: say what they will see, in plain sentences, not what changed in the code.
3. Add a row to the top of the README's **Versions** table, leaving **Commit** blank.
4. Commit subject: `Hellforge X.Y.Z: <what changed>`.
5. Once it's on `master`, which deploys to GitHub Pages, `.github/workflows/release.yml` tags the last commit of the PR that brought in the release commit (the one whose subject starts `Hellforge X.Y.Z:`), not the merge commit, with an annotated `vX.Y.Z` tag and creates a GitHub release titled `X.Y.Z: <What changed>`, with the changelog notes as bullets followed by `_Released YYYY-MM-DD._`. Don't do this by hand; if a run fails, re-run it and it finishes whatever is missing. It only releases the version in `package.json`, so put one release in each PR. After releasing it runs the Pages deploy again, which adds the new tag to the archive of playable versions (`scripts/archive.mjs`, served at `/vX.Y.Z/`). Tags are built as they are, so never move or re-create a published tag.

Each open PR from this repo is also deployed as a playable beta at `/pr/N/` (see the README's **Versions**), so a player can try a change before it merges. Put the beta link in the PR description when asking someone to try it.

## Merging

`master` requires the `build` (unit tests and build) and `e2e` (Playwright) checks to pass. Merge a PR with `gh pr merge <n> --merge --auto`: GitHub merges it once both are green, and never if either fails. A plain merge is refused while checks are running.

## Rules the code relies on

- `src/game/` is the simulation and must not touch the DOM. Randomness goes through the world's seeded RNG (`src/game/rng.ts`), never `Math.random`, so `?seed=` and the tests stay reproducible.
- There are no image or audio files: all art and sound are drawn or synthesized in code. Run `npm run dev` and open `/gallery.html` to see every character and monster model.
- Saves are in localStorage under the keys in `src/ui/save.ts`. Renaming a key loses players' heroes, and keys must not depend on the URL path. (Archived old versions get their own saves from a localStorage prefix that `scripts/archive.mjs` adds to their built `index.html`, not from anything in the game.) If you change the shape of `Character`, bump `SAVE_VERSION` and extend `migrateCharacter`; `tests/fixtures/save-v1.json` is an old save that must still load.
- In `drawMonsterShape` (`src/render/creatures.ts`), don't add a case under empty grouped cases: the group falls through into it. Humanoid creatures use `shape: 'humanoid'` with a `look`. `tests/creatures.test.ts` fails if two shapes draw the same.

## Testing

- `npm test` takes about a minute. It includes a bot that plays every act with every class.
- e2e needs `npx playwright install chromium` once. Specs start with `/?autostart&class=<class>&seed=<n>` (a fresh hero, no menu) and drive the game through `window.game` (e.g. `game.open('skills')`, `game.world.char`).
- A boss in a `rooms` level is sealed in its hall (`area.arena`) and is `calm`, so it cannot be hurt, until the hero is inside. In a test, call `world.enterHall()` before damaging it. `floodDistances` from the start does not reach into a sealed hall; `floodOpen` in `tests/helpers.ts` does.
- UI must work on phones: Playwright runs phone portrait (390×844), phone landscape (844×390) and desktop, and specs save screenshots to `test-results/`. Look at them after UI changes.
- After changing combat numbers, run `npm run balance` (about 5 minutes) and commit the `BALANCE.md` diff.
- After changing drawing, run `npm run perf` (about a minute) and commit the `PERF.md` diff. Frame rates there swing by a few frames a second between runs; canvas calls don't. `e2e/perf.spec.ts` fails if a monster, a tint, or a boss hall's veil and sigil gets much costlier to draw.

## Drawing fast on phones

- On a phone the canvas is painted on the GPU after the script returns, so script time alone misses most of a frame's cost. `adaptResolution` in `src/ui/game.ts` judges by the time between frames for that reason.
- Every `drawImage` of a cached sprite canvas costs on a phone, far more than its pixel count suggests. The floor used to be about 540 tile images a frame and held a Pixel 9 Pro to about 11 fps in town; it is now one picture (`src/render/ground.ts`). Anything static and drawn under everything belongs there, not in a per-tile loop. `?fps` and `?off=floor,sprites,lighting,weather` show on a device what each layer costs.
- Don't draw through an off-screen canvas every frame (`drawTinted`, `bake`): each one makes the GPU stop and catch up, about a millisecond on a phone. For tints in play use `drawWithTints`, which shifts the figure's colours instead. `drawTinted` is for figures drawn once, like baked corpses.
