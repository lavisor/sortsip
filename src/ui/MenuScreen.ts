import type { App, ThemeSetting } from "../app";
import { formatDuration } from "../game/Stopwatch";
import { h, type Screen } from "./dom";
import { levelWindow } from "./levelWindow";

export class MenuScreen implements Screen {
  readonly element: HTMLElement;
  private cleanup: (() => void)[] = [];

  constructor(private readonly app: App) {
    this.element = this.render();
  }

  private render(): HTMLElement {
    const { progress, settings } = this.app;
    const continueLevel = progress.unlocked;

    const levelGrid = h(
      "div",
      { class: "level-grid", role: "list", "aria-label": "Levels" },
      ...levelWindow(continueLevel).map((id) => {
        const locked = id > progress.unlocked;
        const best = progress.best[id];
        return h(
          "button",
          {
            class: `level-chip${best ? " done" : ""}`,
            role: "listitem",
            disabled: locked,
            "aria-label": locked
              ? `Level ${id}, locked`
              : `Level ${id}${best ? `, best ${best.moves} moves in ${formatDuration(best.timeMs)}` : ""}`,
            onclick: () => this.app.routes.level(id),
          },
          locked ? "🔒" : String(id),
        );
      }),
    );

    const themeSelect = h(
      "select",
      {
        id: "theme",
        onchange: (e: Event) => void this.app.updateSettings({ theme: (e.target as HTMLSelectElement).value as ThemeSetting }),
      },
      ...(["system", "light", "dark"] as const).map((t) =>
        h("option", { value: t, selected: settings.theme === t }, t[0]!.toUpperCase() + t.slice(1)),
      ),
    );

    const symbolsToggle = h("input", {
      id: "symbols",
      type: "checkbox",
      role: "switch",
      checked: settings.showSymbols,
      onchange: (e: Event) => void this.app.updateSettings({ showSymbols: (e.target as HTMLInputElement).checked }),
    });

    const offlineBadge = h("p", { class: "offline-badge", hidden: navigator.onLine }, "Offline — online features are unavailable, but you can keep playing.");
    const onNet = () => (offlineBadge.hidden = navigator.onLine);
    window.addEventListener("online", onNet);
    window.addEventListener("offline", onNet);
    this.cleanup.push(() => {
      window.removeEventListener("online", onNet);
      window.removeEventListener("offline", onNet);
    });

    return h(
      "main",
      { class: "screen menu" },
      h(
        "header",
        { class: "brand" },
        h("img", { src: "/icons/icon.svg", alt: "", width: 72, height: 72, class: "brand-icon" }),
        h("h1", {}, "SortSip"),
        h("p", { class: "tagline" }, "Pour. Sort. Relax."),
      ),
      h(
        "nav",
        { class: "menu-actions", "aria-label": "Game modes" },
        h(
          "button",
          { class: "btn btn-primary", "data-autofocus": true, onclick: () => this.app.routes.level(continueLevel) },
          progress.unlocked > 1 ? `Continue · Level ${continueLevel}` : "Play",
        ),
        h("button", { class: "btn", disabled: true, title: "Coming soon" }, "Endless ", h("small", {}, "soon")),
        h("button", { class: "btn", disabled: true, title: "Coming soon" }, "Daily Challenge ", h("small", {}, "soon")),
      ),
      h("section", { class: "card" }, h("h2", {}, "Adventure"), levelGrid),
      h(
        "section",
        { class: "card settings" },
        h("h2", {}, "Settings"),
        h("label", { class: "setting-row", for: "theme" }, h("span", {}, "Theme"), themeSelect),
        h(
          "label",
          { class: "setting-row", for: "symbols" },
          h("span", {}, "Show color symbols", h("small", {}, "Adds a shape to each color")),
          symbolsToggle,
        ),
      ),
      offlineBadge,
    );
  }

  destroy(): void {
    for (const fn of this.cleanup) fn();
  }
}
