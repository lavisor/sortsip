import type { ColorId, Move, PuzzleState, Tube } from "./types";

export type MoveError =
  | "out_of_range"
  | "same_tube"
  | "source_empty"
  | "destination_full"
  | "color_mismatch";

export type MoveCheck =
  | { readonly ok: true; readonly amount: number; readonly color: ColorId }
  | { readonly ok: false; readonly reason: MoveError };

/** Color on top of a tube, or undefined when empty. */
export function topColor(tube: Tube): ColorId | undefined {
  return tube[tube.length - 1];
}

/** Number of contiguous units of the top color, counted from the top. */
export function topRunLength(tube: Tube): number {
  const top = topColor(tube);
  if (top === undefined) return 0;
  let n = 0;
  for (let i = tube.length - 1; i >= 0 && tube[i] === top; i--) n++;
  return n;
}

/** True when a tube holds `capacity` units of one color. */
export function isTubeComplete(tube: Tube, capacity: number): boolean {
  return tube.length === capacity && topRunLength(tube) === capacity;
}

/**
 * Checks a move against the game rules:
 *  - source must be non-empty
 *  - destination must be empty or have a matching top color
 *  - destination must have free space
 * The whole contiguous top run moves, limited by free space.
 */
export function checkMove(state: PuzzleState, move: Move): MoveCheck {
  const { from, to } = move;
  const n = state.tubes.length;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= n || to >= n) {
    return { ok: false, reason: "out_of_range" };
  }
  if (from === to) return { ok: false, reason: "same_tube" };

  const source = state.tubes[from]!;
  const dest = state.tubes[to]!;
  const color = topColor(source);
  if (color === undefined) return { ok: false, reason: "source_empty" };

  const free = state.capacity - dest.length;
  if (free <= 0) return { ok: false, reason: "destination_full" };

  const destTop = topColor(dest);
  if (destTop !== undefined && destTop !== color) return { ok: false, reason: "color_mismatch" };

  return { ok: true, amount: Math.min(topRunLength(source), free), color };
}

export function isLegalMove(state: PuzzleState, move: Move): boolean {
  return checkMove(state, move).ok;
}
