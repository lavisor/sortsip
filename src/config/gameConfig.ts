import type { ColorId } from "../game/types";

export const TUBE_CAPACITY = 4;

export interface PaletteColor {
  readonly name: string;
  /** Liquid fill. */
  readonly fill: string;
  /** Darker edge so adjacent pastel units stay distinguishable. */
  readonly edge: string;
  /** Glyph shown when "Show symbols" is on, so color is never the only cue. */
  readonly symbol: string;
}

/** Soft pastel palette. Index = ColorId. Supports up to 10 colors (level 301+). */
export const PALETTE: readonly PaletteColor[] = [
  { name: "Rose", fill: "#f4a7b9", edge: "#c76f86", symbol: "●" },
  { name: "Mint", fill: "#9fd8cb", edge: "#5ea595", symbol: "▲" },
  { name: "Butter", fill: "#f7dc8c", edge: "#c4a84f", symbol: "■" },
  { name: "Lavender", fill: "#c3b1e1", edge: "#8d76b5", symbol: "◆" },
  { name: "Sky", fill: "#a7c7e7", edge: "#6c93bb", symbol: "★" },
  { name: "Peach", fill: "#ffc49b", edge: "#d38c5c", symbol: "✚" },
  { name: "Sage", fill: "#b5c99a", edge: "#7f9663", symbol: "♥" },
  { name: "Coral", fill: "#f08a7e", edge: "#b8584d", symbol: "✕" },
  { name: "Teal", fill: "#7fb8b6", edge: "#4b8583", symbol: "◐" },
  { name: "Plum", fill: "#b48aa8", edge: "#7d5672", symbol: "☾" },
];

export function paletteColor(id: ColorId): PaletteColor {
  return PALETTE[id % PALETTE.length]!;
}

export interface DifficultyBand {
  readonly fromLevel: number;
  readonly colors: number;
}

/** Difficulty ramp: easy for the first 15 levels, then harder. The last band lasts forever. */
export const DIFFICULTY_BANDS: readonly DifficultyBand[] = [
  { fromLevel: 1, colors: 3 },
  { fromLevel: 6, colors: 4 },
  { fromLevel: 16, colors: 5 },
  { fromLevel: 31, colors: 6 },
  { fromLevel: 61, colors: 7 },
  { fromLevel: 101, colors: 8 },
  { fromLevel: 176, colors: 9 },
  { fromLevel: 301, colors: 10 },
];

/** From `fromLevel`, every `every`th level has one color fewer, as a breather. */
export const BREATHER = { fromLevel: 16, every: 5 } as const;

export const EMPTY_TUBES = 2;

/** Timing for UI feedback (ms). */
export const ANIMATION = {
  pourMs: 260,
  invalidShakeMs: 300,
} as const;
