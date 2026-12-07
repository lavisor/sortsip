import { isTubeComplete, topRunLength, checkMove } from "./MoveValidator";
import { applyMove, canonicalKey, isSolved } from "./PuzzleEngine";
import type { Move, PuzzleState } from "./types";

export interface SolveResult {
  /** Shortest move sequence found, or null if unsolvable / search limit hit. */
  readonly solution: Move[] | null;
  readonly statesExplored: number;
  /** True when the search stopped at maxStates without a verdict. */
  readonly exhausted: boolean;
}

export interface SolveOptions {
  readonly maxStates?: number;
}

/**
 * Moves worth exploring from a state. Prunes moves that can never help:
 *  - moving a completed tube
 *  - pouring a single-color tube into an empty tube (just relabels the tube)
 *  - trying more than one empty destination (they're interchangeable)
 */
export function usefulMoves(state: PuzzleState): Move[] {
  const moves: Move[] = [];
  const { tubes, capacity } = state;
  for (let from = 0; from < tubes.length; from++) {
    const src = tubes[from]!;
    if (src.length === 0 || isTubeComplete(src, capacity)) continue;
    const uniform = topRunLength(src) === src.length;
    let triedEmpty = false;
    for (let to = 0; to < tubes.length; to++) {
      if (to === from) continue;
      const dest = tubes[to]!;
      if (dest.length === 0) {
        if (uniform || triedEmpty) continue;
        triedEmpty = true;
      }
      if (checkMove(state, { from, to }).ok) moves.push({ from, to });
    }
  }
  return moves;
}

/**
 * Breadth-first search with canonical (tube-order-independent) state hashing.
 * BFS returns a solution with the fewest pours. Fine for the small puzzles
 * used in early levels; Milestone 4 will add A* / limits for larger ones.
 */
export function solve(start: PuzzleState, options: SolveOptions = {}): SolveResult {
  const maxStates = options.maxStates ?? 200_000;
  if (isSolved(start)) return { solution: [], statesExplored: 1, exhausted: false };

  type Node = { state: PuzzleState; parent: Node | null; move: Move | null };
  const seen = new Set<string>([canonicalKey(start)]);
  let frontier: Node[] = [{ state: start, parent: null, move: null }];
  let explored = 0;

  while (frontier.length > 0) {
    const next: Node[] = [];
    for (const node of frontier) {
      explored++;
      for (const move of usefulMoves(node.state)) {
        const result = applyMove(node.state, move);
        if (!result.ok) continue;
        const key = canonicalKey(result.state);
        if (seen.has(key)) continue;
        seen.add(key);
        const child: Node = { state: result.state, parent: node, move };
        if (isSolved(result.state)) return { solution: unwind(child), statesExplored: explored, exhausted: false };
        next.push(child);
      }
      if (seen.size > maxStates) return { solution: null, statesExplored: explored, exhausted: true };
    }
    frontier = next;
  }
  return { solution: null, statesExplored: explored, exhausted: false };

  function unwind(node: Node): Move[] {
    const path: Move[] = [];
    for (let n: Node | null = node; n && n.move; n = n.parent) path.push(n.move);
    return path.reverse();
  }
}

/**
 * Depth-first search for any solution, not necessarily the shortest. Far
 * cheaper than BFS on large puzzles. Returns null if none was found within
 * maxStates.
 */
function findAnySolution(start: PuzzleState, maxStates = 200_000): Move[] | null {
  const seen = new Set<string>([canonicalKey(start)]);
  const path: Move[] = [];

  const visit = (state: PuzzleState): boolean => {
    if (isSolved(state)) return true;
    for (const move of usefulMoves(state)) {
      if (seen.size > maxStates) return false;
      const result = applyMove(state, move);
      if (!result.ok) continue;
      const key = canonicalKey(result.state);
      if (seen.has(key)) continue;
      seen.add(key);
      path.push(move);
      if (visit(result.state)) return true;
      path.pop();
    }
    return false;
  };

  return visit(start) ? path : null;
}

export function isSolvable(state: PuzzleState): boolean {
  return findAnySolution(state) !== null;
}

/** First move of a shortest solution — the basis of the hint system. */
export function findHint(state: PuzzleState, options?: SolveOptions): Move | null {
  return solve(state, options).solution?.[0] ?? null;
}
