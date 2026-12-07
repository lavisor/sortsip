import { BREATHER, DIFFICULTY_BANDS, EMPTY_TUBES, TUBE_CAPACITY } from "../config/gameConfig";
import { isSolvable } from "./LevelSolver";
import { isTubeComplete } from "./MoveValidator";
import { createPuzzle } from "./PuzzleEngine";
import type { ColorId, PuzzleState } from "./types";

export function colorsForLevel(level: number): number {
  const band = [...DIFFICULTY_BANDS].reverse().find((b) => level >= b.fromLevel) ?? DIFFICULTY_BANDS[0]!;
  const breather = level >= BREATHER.fromLevel && level % BREATHER.every === 0;
  return breather ? band.colors - 1 : band.colors;
}

/** Small seeded PRNG (mulberry32), so a level number always deals the same puzzle. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deal(colors: number, random: () => number): PuzzleState {
  const units: ColorId[] = Array.from({ length: colors * TUBE_CAPACITY }, (_, i) => Math.floor(i / TUBE_CAPACITY));
  // Fisher-Yates shuffle.
  for (let i = units.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [units[i], units[j]] = [units[j]!, units[i]!];
  }
  const filled = Array.from({ length: colors }, (_, t) => units.slice(t * TUBE_CAPACITY, (t + 1) * TUBE_CAPACITY));
  const empty = Array.from({ length: EMPTY_TUBES }, (): ColorId[] => []);
  return createPuzzle([...filled, ...empty], TUBE_CAPACITY);
}

/**
 * The puzzle for a level number (1, 2, 3, …). Deterministic, so nothing needs
 * storing. Changing this function or the ramp changes existing levels.
 */
export function generateLevel(level: number): PuzzleState {
  const random = seededRandom(level);
  const colors = colorsForLevel(level);
  // Almost every deal passes first time; the loop only skips the rare dud.
  for (;;) {
    const puzzle = deal(colors, random);
    if (!puzzle.tubes.some((t) => isTubeComplete(t, puzzle.capacity)) && isSolvable(puzzle)) return puzzle;
  }
}
