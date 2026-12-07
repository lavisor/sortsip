import { checkMove, isTubeComplete, type MoveError } from "./MoveValidator";
import type { AppliedMove, ColorId, Move, PuzzleState, Tube } from "./types";

export type ApplyResult =
  | { readonly ok: true; readonly state: PuzzleState; readonly move: AppliedMove }
  | { readonly ok: false; readonly reason: MoveError };

/** Creates a frozen puzzle state. Throws if the layout is structurally invalid. */
export function createPuzzle(tubes: readonly (readonly ColorId[])[], capacity = 4): PuzzleState {
  const state: PuzzleState = Object.freeze({
    capacity,
    tubes: Object.freeze(tubes.map((t) => Object.freeze([...t]))),
  });
  const problems = validatePuzzle(state);
  if (problems.length > 0) throw new Error(`Invalid puzzle: ${problems.join("; ")}`);
  return state;
}

/**
 * Structural validation: tubes within capacity, non-negative integer colors,
 * and every color present exactly `capacity` times (so it can fill one tube).
 */
export function validatePuzzle(state: PuzzleState): string[] {
  const problems: string[] = [];
  if (!Number.isInteger(state.capacity) || state.capacity < 1) problems.push("capacity must be a positive integer");
  const counts = new Map<ColorId, number>();
  state.tubes.forEach((tube, i) => {
    if (tube.length > state.capacity) problems.push(`tube ${i} exceeds capacity`);
    for (const c of tube) {
      if (!Number.isInteger(c) || c < 0) problems.push(`tube ${i} has invalid color ${String(c)}`);
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
  });
  for (const [color, count] of counts) {
    if (count !== state.capacity) problems.push(`color ${color} appears ${count} times, expected ${state.capacity}`);
  }
  const emptySlots = state.tubes.length * state.capacity - [...counts.values()].reduce((a, b) => a + b, 0);
  if (counts.size > 0 && emptySlots < state.capacity) problems.push("puzzle needs at least one tube of free space");
  return problems;
}

/** Applies a move, returning a new state. The input state is never mutated. */
export function applyMove(state: PuzzleState, move: Move): ApplyResult {
  const check = checkMove(state, move);
  if (!check.ok) return check;

  const tubes = state.tubes.map((tube, i): Tube => {
    if (i === move.from) return Object.freeze(tube.slice(0, tube.length - check.amount));
    if (i === move.to) return Object.freeze([...tube, ...new Array<ColorId>(check.amount).fill(check.color)]);
    return tube; // unchanged tubes are shared — safe because they're frozen
  });

  return {
    ok: true,
    state: Object.freeze({ capacity: state.capacity, tubes: Object.freeze(tubes) }),
    move: { from: move.from, to: move.to, amount: check.amount, color: check.color },
  };
}

/**
 * Solved when every non-empty tube is a single color and each color lives in
 * exactly one tube (i.e. no color is split across tubes).
 */
export function isSolved(state: PuzzleState): boolean {
  const seen = new Set<ColorId>();
  for (const tube of state.tubes) {
    if (tube.length === 0) continue;
    const c = tube[0]!;
    if (tube.some((x) => x !== c)) return false;
    if (seen.has(c)) return false;
    seen.add(c);
  }
  return true;
}

export function completedTubeCount(state: PuzzleState): number {
  return state.tubes.filter((t) => isTubeComplete(t, state.capacity)).length;
}

export function colorCount(state: PuzzleState): number {
  return new Set(state.tubes.flat()).size;
}

/**
 * Order-independent key for a state: two layouts that differ only by tube
 * order are equivalent for solving purposes. Used by the solver to dedupe.
 */
export function canonicalKey(state: PuzzleState): string {
  return state.tubes
    .map((t) => t.join(","))
    .sort()
    .join("|");
}

/** Exact (order-dependent) key — useful for detecting repeated positions. */
export function exactKey(state: PuzzleState): string {
  return state.tubes.map((t) => t.join(",")).join("|");
}
