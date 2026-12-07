# Development Status

_Last updated: 2026-12-07_

## Decision: zero backend for the MVP

Supabase, leaderboards and server-side score validation are deferred. The app is fully static. Online features sit behind `LeaderboardService`, which `OfflineLeaderboardService` implements for now. Milestone 7 is postponed until retention data justifies it.

## Milestone 1: Project setup ✅

- Vite + strict TypeScript, with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes` enabled
- Folder structure per the brief (no `supabase/` folder yet)
- Responsive base layout: portrait-first on mobile, centered and width-capped on desktop
- Main menu with Play/Continue, an Adventure level grid, Endless and Daily (both disabled, "soon"), and Settings (theme, color symbols)
- Light, dark and system themes

## Milestone 2: Puzzle engine ✅

- Immutable `PuzzleState`. `applyMove` never mutates its input.
- `MoveValidator` returns typed rejection reasons: out of range, same tube, empty source, full destination, color mismatch.
- A pour moves the whole contiguous top run, limited by free space.
- `GameState`: move history, exact undo (snapshot restore), restart, completion detection, an optional undo limit (`grantUndos` is ready for rewarded ads), and event subscription
- `isSolved` also rejects a color that is split across tubes
- `Stopwatch` (pausable, with an injectable clock)
- **Ahead of schedule (from M4):** `LevelSolver` uses BFS with canonical, tube-order-independent hashing and move pruning. `findHint` powers the Hint button.

## Also working (part of Milestone 3)

- SVG tubes with a glass look, merged color runs and an animated pour-in
- Tap, click and keyboard play, with an input lock during animations to prevent double moves
- Move counter, timer, pause (auto-pauses when the tab is hidden), and a win overlay with personal best
- Hints highlight the source ("from", lifted) and the target ("to")
- Progress and settings persist in `localStorage`

## Endless levels ✅ (the generator part of Milestone 4)

- `LevelGenerator` deals each level from its number (seeded shuffle, two empty tubes) and keeps only deals the solver can finish. No levels are hand-authored or stored.
- Ramp: 3 colors for levels 1–5, 4 for 6–15, then 5 from level 16, rising to 10 from level 301. From level 16, every 5th level has one color fewer.
- The ramp lives in `config/gameConfig.ts`. Changing it, or the generator, changes existing levels.
- The menu shows 15 levels around the player's current one.

## Tests

61 Vitest tests, all passing. They cover:

- every legal and illegal move type
- partial pours
- conservation of color counts over 2,000 random moves
- undo and restart exactness
- replayable history
- undo limits
- solver optimality and detection of unsolvable puzzles
- hint correctness
- the difficulty ramp, and validity and solvability of levels 1–600
- progress past any level number, the level menu window and tube key labels

Production bundle: about 8.2 KB of JS and 2.7 KB of CSS, gzipped.

## Known issues / limitations

- Difficulty depends only on the number of colors. It has not been tuned with player data.
- Levels more than a row behind the current one cannot be replayed from the menu.
- The pour animation is a fill-in effect only. Tilting tubes and a liquid stream are still to come in Milestone 3.
- There is no sound yet.
- Not installable or offline-cached yet (Milestone 5).
- Storage uses `localStorage`. IndexedDB will be added behind the same `StorageService` interface.
- Hints on 9–10 color levels can take a few hundred ms (longer on slow phones). A Web Worker would stop that from blocking the screen.

## Next steps

1. **Milestone 3 polish:** a tilt-and-pour animation, sound effects with a mute setting, and a victory animation.
2. **Ads (part of Milestone 6, brought forward):** none for levels 1–5, then one every 2 completed levels, at least 90 seconds apart.
3. **Milestone 5:** a manifest, icons, a service worker (offline + update prompt), and migration to IndexedDB.
4. Endless mode, then a Daily Challenge with a UTC date seed (local only, with a share-results card).
5. **Milestone 6:** the `AdManager` interface plus a mock. Check H5 Games Ads eligibility before integrating.
