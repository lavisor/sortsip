import { describe, expect, it } from "vitest";
import { checkMove, isTubeComplete, topColor, topRunLength } from "../src/game/MoveValidator";
import {
  applyMove,
  canonicalKey,
  completedTubeCount,
  createPuzzle,
  exactKey,
  isSolved,
  validatePuzzle,
} from "../src/game/PuzzleEngine";

describe("tube helpers", () => {
  it("reads top color and top run", () => {
    expect(topColor([])).toBeUndefined();
    expect(topColor([0, 1])).toBe(1);
    expect(topRunLength([])).toBe(0);
    expect(topRunLength([0, 1, 1])).toBe(2);
    expect(topRunLength([1, 1, 1, 1])).toBe(4);
  });

  it("detects completed tubes", () => {
    expect(isTubeComplete([2, 2, 2, 2], 4)).toBe(true);
    expect(isTubeComplete([2, 2, 2], 4)).toBe(false);
    expect(isTubeComplete([2, 2, 1, 2], 4)).toBe(false);
  });
});

describe("checkMove", () => {
  const s = createPuzzle(
    [
      [0, 1, 1], // top run: 1×2
      [1, 0, 0, 0], // full, top 0
      [1], // top 1, 3 free
      [], // empty
    ],
    4,
  );

  it("rejects out-of-range indices", () => {
    expect(checkMove(s, { from: -1, to: 0 })).toEqual({ ok: false, reason: "out_of_range" });
    expect(checkMove(s, { from: 0, to: 4 })).toEqual({ ok: false, reason: "out_of_range" });
    expect(checkMove(s, { from: 0.5, to: 1 })).toEqual({ ok: false, reason: "out_of_range" });
  });

  it("rejects pouring into itself", () => {
    expect(checkMove(s, { from: 0, to: 0 })).toEqual({ ok: false, reason: "same_tube" });
  });

  it("rejects an empty source", () => {
    expect(checkMove(s, { from: 3, to: 0 })).toEqual({ ok: false, reason: "source_empty" });
  });

  it("rejects a full destination", () => {
    expect(checkMove(s, { from: 0, to: 1 })).toEqual({ ok: false, reason: "destination_full" });
  });

  it("rejects mismatched colors", () => {
    expect(checkMove(s, { from: 1, to: 0 })).toEqual({ ok: false, reason: "color_mismatch" });
  });

  it("allows matching colors and moves the whole top run", () => {
    expect(checkMove(s, { from: 0, to: 2 })).toEqual({ ok: true, amount: 2, color: 1 });
  });

  it("allows pouring into an empty tube", () => {
    expect(checkMove(s, { from: 1, to: 3 })).toEqual({ ok: true, amount: 3, color: 0 });
  });

  it("limits the pour to free space", () => {
    const t = createPuzzle([[0, 1, 1, 1], [0, 0, 1], [0], []], 4);
    // t1 has 1 free slot; t0's top run of 1×3 only partially fits
    expect(checkMove(t, { from: 0, to: 1 })).toEqual({ ok: true, amount: 1, color: 1 });
  });
});

describe("applyMove", () => {
  it("transfers units and never mutates the input", () => {
    const s = createPuzzle([[0, 1, 1], [1, 0, 0, 0], [1], []], 4);
    const before = JSON.stringify(s);
    const r = applyMove(s, { from: 0, to: 2 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.tubes).toEqual([[0], [1, 0, 0, 0], [1, 1, 1], []]);
    expect(r.move).toEqual({ from: 0, to: 2, amount: 2, color: 1 });
    expect(JSON.stringify(s)).toBe(before);
    expect(Object.isFrozen(r.state.tubes[2])).toBe(true);
  });

  it("partial pours leave the rest of the run behind", () => {
    const s = createPuzzle([[0, 1, 1, 1], [0, 0, 1], [0], []], 4);
    const r = applyMove(s, { from: 0, to: 1 });
    expect(r.ok && r.state.tubes).toEqual([[0, 1, 1], [0, 0, 1, 1], [0], []]);
  });

  it("returns the reason for illegal moves", () => {
    const s = createPuzzle([[0, 1, 1], [1, 0, 0, 0], [1], []], 4);
    expect(applyMove(s, { from: 1, to: 2 })).toEqual({ ok: false, reason: "color_mismatch" });
  });

  it("preserves the unit count of every color across many random legal moves", () => {
    let s = createPuzzle([[0, 1, 2, 0], [1, 2, 0, 1], [2, 0, 1, 2], [], []], 4);
    let rng = 42;
    const rand = (n: number) => ((rng = (rng * 1103515245 + 12345) % 2 ** 31), rng % n);
    for (let i = 0; i < 2000; i++) {
      const r = applyMove(s, { from: rand(5), to: rand(5) });
      if (r.ok) s = r.state;
      expect(validatePuzzle(s)).toEqual([]);
    }
  });
});

describe("completion", () => {
  it("recognises a solved puzzle", () => {
    expect(isSolved(createPuzzle([[0, 0, 0, 0], [], [1, 1, 1, 1]], 4))).toBe(true);
  });

  it("rejects mixed tubes", () => {
    expect(isSolved(createPuzzle([[0, 0, 0, 1], [1, 1, 1, 0], []], 4))).toBe(false);
  });

  it("rejects a color split across two tubes", () => {
    expect(isSolved(createPuzzle([[0, 0], [0, 0], [1, 1, 1, 1], []], 4))).toBe(false);
  });

  it("counts completed tubes", () => {
    expect(completedTubeCount(createPuzzle([[0, 0, 0, 0], [1, 1, 1], [1], []], 4))).toBe(1);
  });
});

describe("createPuzzle / validatePuzzle", () => {
  it("rejects overfilled tubes", () => {
    expect(() => createPuzzle([[0, 0, 0, 0, 0], [], []], 4)).toThrow(/exceeds capacity/);
  });

  it("rejects wrong color counts", () => {
    expect(() => createPuzzle([[0, 0, 0], [1, 1, 1, 1], []], 4)).toThrow(/color 0 appears 3 times/);
  });

  it("rejects puzzles without free space", () => {
    expect(() => createPuzzle([[0, 1, 0, 1], [1, 0, 1, 0]], 4)).toThrow(/free space/);
  });
});

describe("state keys", () => {
  it("canonical key ignores tube order, exact key does not", () => {
    const a = createPuzzle([[0, 1, 0, 1], [1, 0, 1, 0], []], 4);
    const b = createPuzzle([[], [1, 0, 1, 0], [0, 1, 0, 1]], 4);
    expect(canonicalKey(a)).toBe(canonicalKey(b));
    expect(exactKey(a)).not.toBe(exactKey(b));
  });
});
