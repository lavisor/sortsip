import { type LeaderboardService, OfflineLeaderboardService } from "./services/LeaderboardService";
import { createStorage, type StorageService } from "./services/StorageService";
import type { Screen } from "./ui/dom";

export type ThemeSetting = "system" | "light" | "dark";

export interface Settings {
  readonly theme: ThemeSetting;
  readonly showSymbols: boolean;
}

export interface LevelRecord {
  readonly moves: number;
  readonly timeMs: number;
}

export interface Progress {
  /** Highest level id the player may start. */
  readonly unlocked: number;
  readonly best: Readonly<Record<number, LevelRecord>>;
}

export interface Routes {
  menu(): void;
  level(levelId: number): void;
}

const DEFAULT_SETTINGS: Settings = { theme: "system", showSymbols: false };
const DEFAULT_PROGRESS: Progress = { unlocked: 1, best: {} };

/** App-wide state and navigation. Screens receive this instead of globals. */
export class App {
  settings: Settings = DEFAULT_SETTINGS;
  progress: Progress = DEFAULT_PROGRESS;
  readonly leaderboard: LeaderboardService = new OfflineLeaderboardService();
  private screen: Screen | null = null;
  /** Wired up in main.ts so screens can navigate without importing each other. */
  routes: Routes = { menu: () => undefined, level: () => undefined };

  constructor(
    private readonly root: HTMLElement,
    readonly storage: StorageService = createStorage(),
  ) {}

  async load(): Promise<void> {
    this.settings = { ...DEFAULT_SETTINGS, ...((await this.storage.get<Settings>("settings")) ?? {}) };
    this.progress = { ...DEFAULT_PROGRESS, ...((await this.storage.get<Progress>("progress")) ?? {}) };
    this.applyTheme();
  }

  async updateSettings(patch: Partial<Settings>): Promise<void> {
    this.settings = { ...this.settings, ...patch };
    this.applyTheme();
    await this.storage.set("settings", this.settings);
  }

  /** Records a completed level; returns true if it was a new best. */
  async recordCompletion(levelId: number, record: LevelRecord): Promise<boolean> {
    const prev = this.progress.best[levelId];
    const isBest = !prev || record.moves < prev.moves || (record.moves === prev.moves && record.timeMs < prev.timeMs);
    this.progress = {
      unlocked: Math.max(this.progress.unlocked, levelId + 1),
      best: isBest ? { ...this.progress.best, [levelId]: record } : this.progress.best,
    };
    await this.storage.set("progress", this.progress);
    return isBest;
  }

  show(screen: Screen): void {
    this.screen?.destroy();
    this.screen = screen;
    this.root.replaceChildren(screen.element);
    const focusTarget = screen.element.querySelector<HTMLElement>("[data-autofocus]");
    focusTarget?.focus({ preventScroll: true });
  }

  private applyTheme(): void {
    const { theme } = this.settings;
    if (theme === "system") delete document.documentElement.dataset["theme"];
    else document.documentElement.dataset["theme"] = theme;
  }
}
