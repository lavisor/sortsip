import { describe, expect, it } from "vitest";
import { App } from "../src/app";
import { MemoryStorageService } from "../src/services/StorageService";

// recordCompletion never touches the DOM, so no root element is needed.
const newApp = () => new App(null as unknown as HTMLElement, new MemoryStorageService());

describe("level progress", () => {
  it("keeps unlocking the next level with no upper limit", async () => {
    const app = newApp();
    await app.recordCompletion(500, { moves: 40, timeMs: 60_000 });
    expect(app.progress.unlocked).toBe(501);
  });

  it("does not move progress backwards when an earlier level is replayed", async () => {
    const app = newApp();
    await app.recordCompletion(20, { moves: 30, timeMs: 40_000 });
    await app.recordCompletion(3, { moves: 9, timeMs: 10_000 });
    expect(app.progress.unlocked).toBe(21);
  });
});
