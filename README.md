# SortSip

A little color. A little logic. A lot of satisfaction.

SortSip is a lightweight color sort puzzle built as a Progressive Web App. It is written in TypeScript with Vite and renders with SVG, with no UI framework. Core gameplay runs entirely in the browser and works offline.

## MVP architecture: zero backend

The MVP has **no server**. Everything runs client-side and is hosted as static files (Cloudflare Pages free tier), so the only running cost is the domain name.

| Concern | MVP (now) | Later (optional) |
| --- | --- | --- |
| Gameplay, levels, hints | Browser (`src/game`) | unchanged |
| Progress & settings | `localStorage` via `StorageService` | IndexedDB (same interface) |
| Leaderboards | `OfflineLeaderboardService` (reports "unavailable") | `SupabaseLeaderboardService` + `submit-score` Edge Function |
| Ads | none yet | `AdManager` interface with a mock and then a real provider |

Online features sit behind interfaces in `src/services/`. Adding a backend means writing a new implementation and swapping it in `src/app.ts`. The puzzle engine in `src/game/` imports nothing from `ui/` or `services/`.

## Getting started

Requirements: Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173 (also exposed on your LAN for phone testing)
npm test           # unit tests (Vitest)
npm run typecheck  # strict TypeScript
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

To test on a phone, run `npm run dev` and open the "Network" URL Vite prints, with the phone on the same Wi-Fi.

## Project layout

```
src/
  game/       Pure puzzle logic: types, MoveValidator, PuzzleEngine, GameState, LevelGenerator, LevelSolver, Stopwatch
  ui/         DOM/SVG screens: MenuScreen, GameScreen, TubeRenderer, AnimationController
  services/   StorageService, LeaderboardService (offline stub)
  config/     gameConfig (palette, difficulty ramp)
  styles/     themes.css, game.css, responsive.css
  app.ts      App state, settings, progress, navigation
  main.ts     Bootstrap
tests/        Vitest unit tests for engine, game state, solver, level generator, progress and level menu
public/       Static assets (icons; manifest + service worker arrive in Milestone 5)
```

## Controls

- **Touch / mouse:** tap a tube to select it, then tap the tube to pour into.
- **Keyboard:** `1`–`9` / `0` select tubes · `←` `→` move focus · `Enter` / `Space` activate · `U` or `Ctrl+Z` undo · `R` restart · `H` hint · `P` pause · `Esc` deselect

## Accessibility

- Each tube is a real `<button>` with a spoken description of its contents.
- The "Show color symbols" setting adds a shape to every color, so color is never the only cue.
- `prefers-reduced-motion` and the light/dark system theme are respected.

## Deployment (Cloudflare Pages)

1. Push the repo to GitHub.
2. In Cloudflare Pages, create a project from the repo.
3. Set the build command to `npm run build` and the output directory to `dist`.

No environment variables or secrets are needed for the MVP.

## Adding a backend later

1. Create `SupabaseLeaderboardService implements LeaderboardService` in `src/services/`.
2. Read the Supabase URL and **anon** key from `import.meta.env.VITE_*`. Never ship the service-role key.
3. Validate scores server-side in a `supabase/functions/submit-score` Edge Function that replays the submitted `moves` against the seeded puzzle.
4. Swap the implementation in `src/app.ts`. Gameplay code does not change.
