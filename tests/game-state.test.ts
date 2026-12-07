import { describe, expect, it, vi } from "vitest";
import { GameState, type GameEvent } from "../src/game/GameState";
import { createPuzzle, exactKey } from "../src/game/PuzzleEngine";
import { Stopwatch, formatDuration } from "../src/game/Stopwatch";

// Two colors; optimal solution is 3 pours, the tests below also use a 4-pour line.
const layout = () =>
  createPuzzle(
    [
      [0, 1, 1],
      [1, 0, 0, 0],
      [1],
      [],
    ],
    4,
  );

describe("GameState", () => {
  it("applies legal moves and counts them", () => {
    const g = new GameState(layout());
    expect(g.tryMove({ from: 0, to: 2 }).ok).toBe(true);
    expect(g.moveCount).toBe(1);
    expect(g.current.tubes[2]).toEqual([1, 1, 1]);
  });

  it("does not change state or count on an illegal move", () => {
    const g = new GameState(layout());
    const before = exactKey(g.current);
    const r = g.tryMove({ from: 1, to: 2 });
    expect(r).toEqual({ ok: false, reason: "color_mismatch" });
    expect(exactKey(g.current)).toBe(before);
    expect(g.moveCount).toBe(0);
  });

  it("undo restores the exact previous state, step by step", () => {
    const g = new GameState(layout());
    const s0 = g.current;
    g.tryMove({ from: 0, to: 2 });
    const s1 = g.current;
    g.tryMove({ from: 1, to: 3 });
    expect(g.undo()).toBe(true);
    expect(g.current).toBe(s1);
    expect(g.undo()).toBe(true);
    expect(g.current).toBe(s0);
    expect(g.undo()).toBe(false);
    expect(g.moveCount).toBe(0);
  });

  it("restart returns to the initial layout and clears history", () => {
    const g = new GameState(layout());
    g.tryMove({ from: 0, to: 2 });
    g.tryMove({ from: 1, to: 3 });
    g.restart();
    expect(g.current).toBe(g.initial);
    expect(g.history).toEqual([]);
  });

  it("detects completion and blocks further moves", () => {
    const g = new GameState(layout());
    const events: GameEvent["type"][] = [];
    g.subscribe((e) => events.push(e.type));
    g.tryMove({ from: 0, to: 2 }); // [0] [1000] [111] []
    g.tryMove({ from: 1, to: 3 }); // [0] [1] [111] [000]
    g.tryMove({ from: 0, to: 3 }); // [] [1] [111] [0000]
    const last = g.tryMove({ from: 1, to: 2 }); // [] [] [1111] [0000]
    expect(last.ok && last.completed).toBe(true);
    expect(g.isComplete).toBe(true);
    expect(events.at(-1)).toBe("complete");
    expect(g.tryMove({ from: 2, to: 0 })).toEqual({ ok: false, reason: "already_complete" });
    expect(g.canUndo).toBe(false);
  });

  it("records a replayable move history", () => {
    const g = new GameState(layout());
    g.tryMove({ from: 0, to: 2 });
    g.tryMove({ from: 1, to: 3 });
    const replay = new GameState(layout());
    for (const m of g.history) expect(replay.tryMove(m).ok).toBe(true);
    expect(exactKey(replay.current)).toBe(exactKey(g.current));
  });

  it("enforces an undo limit and can grant more", () => {
    const g = new GameState(layout(), { undoLimit: 1 });
    g.tryMove({ from: 0, to: 2 });
    g.tryMove({ from: 1, to: 3 });
    expect(g.undo()).toBe(true);
    expect(g.undosRemaining).toBe(0);
    expect(g.undo()).toBe(false);
    g.grantUndos(1);
    expect(g.undo()).toBe(true);
  });

  it("unsubscribes listeners", () => {
    const g = new GameState(layout());
    const fn = vi.fn();
    const off = g.subscribe(fn);
    off();
    g.tryMove({ from: 0, to: 2 });
    expect(fn).not.toHaveBeenCalled();
  });
});

describe("Stopwatch", () => {
  it("accumulates only while running", () => {
    let t = 0;
    const sw = new Stopwatch(() => t);
    sw.start();
    t = 1000;
    sw.pause();
    t = 5000;
    expect(sw.elapsedMs).toBe(1000);
    sw.start();
    t = 6500;
    expect(sw.elapsedMs).toBe(2500);
    sw.reset();
    expect(sw.elapsedMs).toBe(0);
  });

  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65_400)).toBe("1:05");
  });
});
