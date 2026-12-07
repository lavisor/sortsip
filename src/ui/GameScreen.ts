import type { App } from "../app";
import { ANIMATION } from "../config/gameConfig";
import { GameState } from "../game/GameState";
import { generateLevel } from "../game/LevelGenerator";
import { findHint } from "../game/LevelSolver";
import { Stopwatch, formatDuration } from "../game/Stopwatch";
import type { Move } from "../game/types";
import { AnimationController } from "./AnimationController";
import { h, type Screen } from "./dom";
import { describeTube, renderTubeSvg, tubeKeyLabel } from "./TubeRenderer";

export class GameScreen implements Screen {
  readonly element: HTMLElement;
  private readonly game: GameState;
  private readonly clock = new Stopwatch();
  private readonly anim = new AnimationController();
  private selected: number | null = null;
  private hint: Move | null = null;
  private lastMove: { to: number; amount: number } | null = null;
  private paused = false;
  private tickHandle = 0;
  private cleanup: (() => void)[] = [];

  private board!: HTMLElement;
  private movesEl!: HTMLElement;
  private timeEl!: HTMLElement;
  private undoBtn!: HTMLButtonElement;
  private overlay!: HTMLElement;
  private status!: HTMLElement;

  constructor(
    private readonly app: App,
    private readonly levelId: number,
  ) {
    this.game = new GameState(generateLevel(levelId));
    this.element = this.build();
    this.renderBoard();
    this.bindGlobalEvents();
  }

  // ---------- layout ----------

  private build(): HTMLElement {
    this.movesEl = h("span", { class: "stat-value" }, "0");
    this.timeEl = h("span", { class: "stat-value" }, "0:00");
    this.undoBtn = h("button", { class: "icon-btn", "aria-label": "Undo (U)", title: "Undo (U)", onclick: () => this.undo() }, "↶");
    this.board = h("div", { class: "board", role: "group", "aria-label": "Tubes" });
    this.overlay = h("div", { class: "overlay", hidden: true });
    this.status = h("p", { class: "sr-only", "aria-live": "polite" });

    return h(
      "main",
      { class: "screen game" },
      h(
        "header",
        { class: "game-header" },
        h("button", { class: "icon-btn", "aria-label": "Back to menu", title: "Menu", onclick: () => this.app.routes.menu() }, "←"),
        h("h1", { class: "level-title" }, `Level ${this.levelId}`),
        h("button", { class: "icon-btn", "aria-label": "Pause (P)", title: "Pause (P)", onclick: () => this.setPaused(true) }, "❚❚"),
      ),
      h(
        "div",
        { class: "stats" },
        h("div", { class: "stat" }, h("span", { class: "stat-label" }, "Moves"), this.movesEl),
        h("div", { class: "stat" }, h("span", { class: "stat-label" }, "Time"), this.timeEl),
      ),
      this.board,
      h(
        "footer",
        { class: "game-controls" },
        this.undoBtn,
        h("button", { class: "icon-btn", "aria-label": "Restart (R)", title: "Restart (R)", onclick: () => this.restart() }, "⟲"),
        h("button", { class: "icon-btn", "aria-label": "Hint (H)", title: "Hint (H)", onclick: () => this.showHint() }, "💡"),
      ),
      h("p", { class: "kbd-help" }, "Tap a tube, then tap where to pour. Keys: 1–9 select · U undo · R restart · H hint"),
      this.status,
      this.overlay,
    );
  }

  private renderBoard(): void {
    const { tubes, capacity } = this.game.current;
    const n = tubes.length;
    this.board.style.setProperty("--cols-narrow", String(n > 5 ? Math.ceil(n / 2) : n));
    this.board.style.setProperty("--cols-wide", String(n > 8 ? Math.ceil(n / 2) : n));

    const focusedIndex = Number((document.activeElement as HTMLElement | null)?.dataset["tube"] ?? NaN);

    const buttons = tubes.map((tube, index) => {
      const isHintSource = this.hint?.from === index;
      const isHintTarget = this.hint?.to === index;
      const btn = h(
        "button",
        {
          class: [
            "tube",
            this.selected === index ? "selected" : "",
            isHintSource || isHintTarget ? "hinted" : "",
            isHintSource ? "hint-from" : "",
          ].join(" "),
          "data-tube": index,
          "aria-pressed": this.selected === index ? "true" : "false",
          "aria-label": describeTube(tube, index, capacity),
          onclick: () => this.onTubeActivated(index),
        },
        renderTubeSvg({
          tube,
          index,
          capacity,
          selected: this.selected === index,
          hinted: isHintSource || isHintTarget,
          showSymbols: this.app.settings.showSymbols,
          incoming: this.lastMove?.to === index ? this.lastMove.amount : 0,
        }),
        isHintSource ? h("span", { class: "hint-tag", "aria-hidden": "true" }, "from") : null,
        isHintTarget ? h("span", { class: "hint-tag", "aria-hidden": "true" }, "to") : null,
        h("span", { class: "tube-key", "aria-hidden": "true" }, tubeKeyLabel(index)),
      );
      return btn;
    });
    this.board.replaceChildren(...buttons);
    if (!Number.isNaN(focusedIndex)) buttons[focusedIndex]?.focus({ preventScroll: true });

    this.movesEl.textContent = String(this.game.moveCount);
    this.undoBtn.disabled = !this.game.canUndo;
    this.lastMove = null;
  }

  // ---------- interaction ----------

  private onTubeActivated(index: number): void {
    if (this.paused || this.game.isComplete || this.anim.isBusy) return;

    if (this.selected === null) {
      if (this.game.current.tubes[index]!.length === 0) {
        this.shake(index);
        return;
      }
      this.selected = index;
      this.renderBoard();
      return;
    }

    if (this.selected === index) {
      this.selected = null;
      this.renderBoard();
      return;
    }

    const from = this.selected;
    this.selected = null;
    const result = this.game.tryMove({ from, to: index });
    if (!result.ok) {
      this.renderBoard();
      this.shake(index);
      return;
    }

    this.clock.start();
    this.hint = null;
    this.lastMove = { to: index, amount: result.move.amount };
    this.renderBoard();
    this.announce(`Poured ${result.move.amount} from tube ${from + 1} to tube ${index + 1}.`);
    void this.anim.lock(ANIMATION.pourMs).then(() => {
      if (result.completed) void this.onComplete();
    });
  }

  private undo(): void {
    if (this.anim.isBusy || this.paused) return;
    if (this.game.undo()) {
      this.selected = null;
      this.hint = null;
      this.renderBoard();
      this.announce("Move undone.");
    }
  }

  private restart(): void {
    if (this.anim.isBusy) return;
    this.game.restart();
    this.clock.reset();
    this.selected = null;
    this.hint = null;
    this.overlay.hidden = true;
    this.paused = false;
    this.renderBoard();
    this.updateTime();
    this.announce("Level restarted.");
  }

  private showHint(): void {
    if (this.game.isComplete || this.paused) return;
    // Rewarded-ad gating hooks in here in Milestone 6.
    const hint = findHint(this.game.current, { maxStates: 50_000 });
    if (!hint) {
      this.announce("No solution from here — try undo or restart.");
      this.toast("No solution from here. Try undo or restart.");
      return;
    }
    this.hint = hint;
    this.selected = null;
    this.renderBoard();
    this.announce(`Hint: pour tube ${hint.from + 1} into tube ${hint.to + 1}.`);
  }

  private shake(index: number): void {
    const el = this.board.querySelector(`[data-tube="${index}"]`);
    if (el) this.anim.flash(el, "shake", ANIMATION.invalidShakeMs);
  }

  private setPaused(paused: boolean): void {
    if (this.game.isComplete) return;
    this.paused = paused;
    if (paused) {
      this.clock.pause();
      this.showOverlay(
        "Paused",
        h("p", {}, "Take a sip. Your puzzle will wait."),
        h("button", { class: "btn btn-primary", "data-autofocus": true, onclick: () => this.setPaused(false) }, "Resume"),
        h("button", { class: "btn", onclick: () => this.restart() }, "Restart"),
        h("button", { class: "btn", onclick: () => this.app.routes.menu() }, "Menu"),
      );
    } else {
      this.overlay.hidden = true;
      if (this.game.moveCount > 0) this.clock.start();
    }
  }

  private async onComplete(): Promise<void> {
    this.clock.pause();
    this.updateTime();
    const record = { moves: this.game.moveCount, timeMs: Math.round(this.clock.elapsedMs) };
    const isBest = await this.app.recordCompletion(this.levelId, record);
    this.element.classList.add("celebrate");
    this.showOverlay(
      "Sorted!",
      h(
        "p",
        { class: "result" },
        `${record.moves} moves · ${formatDuration(record.timeMs)}`,
        isBest ? h("span", { class: "badge" }, "New best") : null,
      ),
      h("button", { class: "btn btn-primary", "data-autofocus": true, onclick: () => this.app.routes.level(this.levelId + 1) }, "Next level"),
      h("button", { class: "btn", onclick: () => this.app.routes.level(this.levelId) }, "Replay"),
      h("button", { class: "btn", onclick: () => this.app.routes.menu() }, "Menu"),
    );
    this.announce(`Level complete in ${record.moves} moves.`);
  }

  private showOverlay(title: string, ...content: (HTMLElement | null)[]): void {
    this.overlay.replaceChildren(
      h("div", { class: "overlay-card", role: "dialog", "aria-modal": "true", "aria-label": title }, h("h2", {}, title), ...content),
    );
    this.overlay.hidden = false;
    this.overlay.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }

  private toast(message: string): void {
    const t = h("div", { class: "toast", role: "status" }, message);
    this.element.append(t);
    setTimeout(() => t.remove(), 2500);
  }

  private announce(message: string): void {
    this.status.textContent = message;
  }

  private updateTime(): void {
    this.timeEl.textContent = formatDuration(this.clock.elapsedMs);
  }

  // ---------- global events ----------

  private bindGlobalEvents(): void {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.altKey) return;
      if ((e.ctrlKey && e.key.toLowerCase() === "z") || (!e.ctrlKey && e.key.toLowerCase() === "u")) {
        e.preventDefault();
        this.undo();
        return;
      }
      if (e.ctrlKey) return;
      const key = e.key.toLowerCase();
      if (/^[0-9]$/.test(key)) {
        const idx = key === "0" ? 9 : Number(key) - 1;
        if (idx < this.game.current.tubes.length) this.onTubeActivated(idx);
      } else if (key === "r") this.restart();
      else if (key === "h") this.showHint();
      else if (key === "p") this.setPaused(!this.paused);
      else if (key === "escape") {
        if (this.paused) this.setPaused(false);
        else if (this.selected !== null) {
          this.selected = null;
          this.renderBoard();
        }
      } else if (key === "arrowleft" || key === "arrowright") {
        const tubes = [...this.board.querySelectorAll<HTMLButtonElement>(".tube")];
        const current = tubes.indexOf(document.activeElement as HTMLButtonElement);
        const delta = key === "arrowleft" ? -1 : 1;
        const next = current === -1 ? 0 : (current + delta + tubes.length) % tubes.length;
        tubes[next]?.focus();
        e.preventDefault();
      }
    };
    const onVisibility = () => {
      if (document.hidden && !this.paused && !this.game.isComplete && this.game.moveCount > 0) this.setPaused(true);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    this.tickHandle = window.setInterval(() => this.updateTime(), 250);
    this.cleanup.push(
      () => document.removeEventListener("keydown", onKey),
      () => document.removeEventListener("visibilitychange", onVisibility),
      () => clearInterval(this.tickHandle),
    );
  }

  destroy(): void {
    for (const fn of this.cleanup) fn();
  }
}
