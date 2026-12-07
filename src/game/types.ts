/**
 * Core puzzle data types.
 *
 * The engine is pure and framework-free: every function takes a state and
 * returns a new one. Nothing in src/game may import from ui/ or services/.
 */

/** A color is an integer index into the palette defined in config/gameConfig.ts. */
export type ColorId = number;

/** A tube's contents, ordered bottom → top. */
export type Tube = readonly ColorId[];

export interface PuzzleState {
  readonly tubes: readonly Tube[];
  /** Maximum units each tube can hold (4 in the standard game). */
  readonly capacity: number;
}

export interface Move {
  readonly from: number;
  readonly to: number;
}

/** A move that has been applied, with the number of units that were poured. */
export interface AppliedMove extends Move {
  readonly amount: number;
  readonly color: ColorId;
}
