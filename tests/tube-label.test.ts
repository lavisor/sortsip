import { describe, expect, it } from "vitest";
import { tubeKeyLabel } from "../src/ui/TubeRenderer";

describe("tubeKeyLabel (number key printed under a tube)", () => {
  it("labels the first ten tubes with the keys 1–9 and 0", () => {
    expect([0, 8, 9].map(tubeKeyLabel)).toEqual(["1", "9", "0"]);
  });

  it("gives no label to tubes that have no number key", () => {
    expect([10, 11].map(tubeKeyLabel)).toEqual(["", ""]);
  });
});
