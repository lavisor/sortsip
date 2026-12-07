import { describe, expect, it } from "vitest";
import { GameState } from "../src/game/GameState";
import { generateLevel } from "../src/game/LevelGenerator";
import { findHint, solve } from "../src/game/LevelSolver";
import { createPuzzle } from "../src/game/PuzzleEngine";

describe("LevelSolver", () => {
  it("returns an empty solution for a solved puzzle", () => {
    expect(solve(createPuzzle([[0, 0, 0, 0], []], 4)).solution).toEqual([]);
  });

  it("finds the shortest solution for a small puzzle", () => {
    const s = createPuzzle([[0, 1, 1], [1, 0, 0, 0], [1], []], 4);
    // 0→2, 1→0, 1→2
    expect(solve(s).solution).toHaveLength(3);
  });

  it("reports unsolvable puzzles", () => {
    // Free space only on tubes whose tops (0, 2) match nothing that can move.
    const s = createPuzzle([[0, 2, 1, 1], [2, 0, 1, 1], [2, 0], [0, 2]], 4);
    expect(solve(s)).toMatchObject({ solution: null, exhausted: false });
  });

  it("gives a hint that is a legal, progressing move", () => {
    const s = createPuzzle([[0, 1, 2, 0], [1, 2, 0, 1], [2, 0, 1, 2], [], []], 4);
    const hint = findHint(s);
    expect(hint).not.toBeNull();
    const g = new GameState(s);
    expect(g.tryMove(hint!).ok).toBe(true);
    const rest = solve(g.current).solution;
    const full = solve(s).solution;
    expect(rest).not.toBeNull();
    expect(rest!.length).toBe(full!.length - 1);
  });
});

describe("hints on hard levels", () => {
  it("finds a hint on a 10-color level within the Hint button's search limit", () => {
    expect(findHint(generateLevel(301), { maxStates: 50_000 })).not.toBeNull();
  });
});
