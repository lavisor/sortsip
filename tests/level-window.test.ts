import { describe, expect, it } from "vitest";
import { levelWindow } from "../src/ui/levelWindow";

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("levelWindow (levels shown on the menu)", () => {
  it("starts at level 1 for a new player", () => {
    expect(levelWindow(1)).toEqual(range(1, 15));
  });

  it("shows the row before, the current row and the row after", () => {
    expect(levelWindow(48)).toEqual(range(41, 55));
  });

  it("keeps rows aligned at a row boundary", () => {
    expect(levelWindow(10)).toEqual(range(1, 15));
    expect(levelWindow(11)).toEqual(range(6, 20));
  });
});
