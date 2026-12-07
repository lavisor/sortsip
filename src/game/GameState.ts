import type { MoveError } from "./MoveValidator";
import { applyMove, isSolved } from "./PuzzleEngine";
import type { AppliedMove, Move, PuzzleState } from "./types";

export type GameEvent =
  | { readonly type: "move"; readonly move: AppliedMove }
  | { readonly type: "undo"; readonly move: AppliedMove }
  | { readonly type: "restart" }
  | { readonly type: "complete" };

export type MoveOutcome =
  | { readonly ok: true; readonly move: AppliedMove; readonly completed: boolean }
  | { readonly ok: false; readonly reason: MoveError | "already_complete" };

export interface GameStateOptions {
  /** Max undos per attempt. `Infinity` (default) = unlimited. Rewarded ads can raise it later. */
  readonly undoLimit?: number;
}

type Listener = (event: GameEvent, game: GameState) => void;

/**
 * A single play-through of one puzzle: current position, move history, undo
 * and restart. Because PuzzleState is immutable, undo simply restores the
 * previous snapshot, which guarantees an exact restore.
 */
export class GameState {
  readonly initial: PuzzleState;
  private snapshots: PuzzleState[];
  private applied: AppliedMove[] = [];
  private undosUsed = 0;
  private undoLimit: number;
  private listeners = new Set<Listener>();

  constructor(initial: PuzzleState, options: GameStateOptions = {}) {
    this.initial = initial;
    this.snapshots = [initial];
    this.undoLimit = options.undoLimit ?? Infinity;
  }

  get current(): PuzzleState {
    return this.snapshots[this.snapshots.length - 1]!;
  }

  /** Moves in the current line of play (undone moves are removed). */
  get moveCount(): number {
    return this.applied.length;
  }

  /** The move sequence from the initial state — what a score validator would replay. */
  get history(): readonly AppliedMove[] {
    return this.applied;
  }

  get isComplete(): boolean {
    return isSolved(this.current);
  }

  get undosRemaining(): number {
    return Math.max(0, this.undoLimit - this.undosUsed);
  }

  get canUndo(): boolean {
    return this.applied.length > 0 && this.undosRemaining > 0 && !this.isComplete;
  }

  grantUndos(count: number): void {
    if (count > 0 && Number.isFinite(this.undoLimit)) this.undoLimit += count;
  }

  tryMove(move: Move): MoveOutcome {
    if (this.isComplete) return { ok: false, reason: "already_complete" };
    const result = applyMove(this.current, move);
    if (!result.ok) return result;

    this.snapshots.push(result.state);
    this.applied.push(result.move);
    this.emit({ type: "move", move: result.move });

    const completed = isSolved(result.state);
    if (completed) this.emit({ type: "complete" });
    return { ok: true, move: result.move, completed };
  }

  undo(): boolean {
    if (!this.canUndo) return false;
    this.snapshots.pop();
    const move = this.applied.pop()!;
    this.undosUsed++;
    this.emit({ type: "undo", move });
    return true;
  }

  /** Back to the initial layout. Clears history; the undo allowance resets too. */
  restart(): void {
    this.snapshots = [this.initial];
    this.applied = [];
    this.undosUsed = 0;
    this.emit({ type: "restart" });
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: GameEvent): void {
    for (const l of this.listeners) l(event, this);
  }
}
