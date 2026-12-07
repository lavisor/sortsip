import { describe, expect, it } from "vitest";
import { colorsForLevel, generateLevel } from "../src/game/LevelGenerator";
import { isSolvable } from "../src/game/LevelSolver";
import { isTubeComplete } from "../src/game/MoveValidator";
import { exactKey, isSolved, validatePuzzle } from "../src/game/PuzzleEngine";

describe("difficulty ramp", () => {
  it.each([
    [1, 3],
    [5, 3],
    [6, 4],
    [15, 4],
    [16, 5],
    [31, 6],
    [61, 7],
    [101, 8],
    [176, 9],
    [301, 10],
    [100_001, 10],
  ])("level %i has %i colors", (level, colors) => {
    expect(colorsForLevel(level)).toBe(colors);
  });

  it("makes every 5th level after 15 one color easier", () => {
    expect([19, 20, 21].map(colorsForLevel)).toEqual([5, 4, 5]);
    expect(colorsForLevel(305)).toBe(9);
  });

  it("has no breather levels in the first 15", () => {
    expect([5, 10, 15].map(colorsForLevel)).toEqual([3, 4, 4]);
  });
});

describe("generateLevel", () => {
  it("gives the same puzzle every time for a level number", () => {
    expect(exactKey(generateLevel(42))).toBe(exactKey(generateLevel(42)));
  });

  it("gives a different puzzle for each level number", () => {
    const keys = new Set(Array.from({ length: 100 }, (_, i) => exactKey(generateLevel(i + 1))));
    expect(keys.size).toBe(100);
  });

  it("deals the level's colors plus two empty tubes", () => {
    const { tubes } = generateLevel(61);
    expect(tubes.map((t) => t.length)).toEqual([4, 4, 4, 4, 4, 4, 4, 0, 0]);
    expect(new Set(tubes.flat()).size).toBe(7);
  });

  it("always produces a valid, solvable puzzle with no tube already finished", () => {
    for (let level = 1; level <= 600; level++) {
      const puzzle = generateLevel(level);
      expect(validatePuzzle(puzzle), `level ${level}`).toEqual([]);
      expect(isSolved(puzzle), `level ${level}`).toBe(false);
      expect(puzzle.tubes.some((t) => isTubeComplete(t, puzzle.capacity)), `level ${level}`).toBe(false);
      expect(isSolvable(puzzle), `level ${level}`).toBe(true);
    }
  });
});
