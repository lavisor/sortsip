import { paletteColor } from "../config/gameConfig";
import { isTubeComplete } from "../game/MoveValidator";
import type { ColorId, Tube } from "../game/types";
import { svg } from "./dom";

export interface TubeView {
  readonly tube: Tube;
  readonly index: number;
  readonly capacity: number;
  readonly selected: boolean;
  readonly hinted: boolean;
  readonly showSymbols: boolean;
  /** Number of top units that just arrived (animated in). */
  readonly incoming: number;
}

// SVG geometry (viewBox units). Liquid area grows with capacity.
const UNIT = 34;
const W = 60;
const TOP = 10;
const OUTER_R = 22;
const INNER_R = 19;

let clipSeq = 0;

function geometry(capacity: number) {
  const innerBottom = TOP + 12 + capacity * UNIT;
  return { innerBottom, height: innerBottom + 9 };
}

/** The number key that selects a tube. Only the first ten tubes have one. */
export function tubeKeyLabel(index: number): string {
  return index < 10 ? String((index + 1) % 10) : "";
}

/** Accessible description, e.g. "Tube 2: Rose, Rose, Mint (top). 1 space free." */
export function describeTube(tube: Tube, index: number, capacity: number): string {
  if (tube.length === 0) return `Tube ${index + 1}: empty`;
  const names = tube.map((c) => paletteColor(c).name);
  const free = capacity - tube.length;
  const status = isTubeComplete(tube, capacity) ? " Sorted." : free > 0 ? ` ${free} space${free > 1 ? "s" : ""} free.` : " Full.";
  return `Tube ${index + 1}: ${names.join(", ")} (top).${status}`;
}

function runs(tube: Tube): { color: ColorId; start: number; length: number }[] {
  const out: { color: ColorId; start: number; length: number }[] = [];
  tube.forEach((c, i) => {
    const last = out[out.length - 1];
    if (last && last.color === c) last.length++;
    else out.push({ color: c, start: i, length: 1 });
  });
  return out;
}

/** Renders one tube as an SVG (wrapped by the caller in a <button>). */
export function renderTubeSvg(view: TubeView): SVGSVGElement {
  const { tube, capacity, showSymbols, incoming } = view;
  const { innerBottom, height } = geometry(capacity);
  const clipId = `tube-clip-${++clipSeq}`;
  const outerStraight = innerBottom - INNER_R;

  const root = svg("svg", { viewBox: `0 0 ${W} ${height}`, class: "tube-svg", "aria-hidden": "true", focusable: "false" });
  root.append(
    svg("defs", {}, svg("clipPath", { id: clipId }, svg("path", { d: `M11 ${TOP + 2} V${outerStraight} A${INNER_R} ${INNER_R} 0 0 0 49 ${outerStraight} V${TOP + 2} Z` }))),
  );

  const liquid = svg("g", { "clip-path": `url(#${clipId})` });
  const firstIncoming = tube.length - incoming;
  for (const run of runs(tube)) {
    // Split a run if part of it just arrived, so only the new part animates.
    const pieces: { start: number; length: number; fresh: boolean }[] = [];
    const runEnd = run.start + run.length;
    if (incoming > 0 && runEnd > firstIncoming && run.start < firstIncoming) {
      pieces.push({ start: run.start, length: firstIncoming - run.start, fresh: false });
      pieces.push({ start: firstIncoming, length: runEnd - firstIncoming, fresh: true });
    } else {
      pieces.push({ start: run.start, length: run.length, fresh: incoming > 0 && run.start >= firstIncoming });
    }
    const color = paletteColor(run.color);
    for (const p of pieces) {
      const y = innerBottom - (p.start + p.length) * UNIT;
      // Extend the bottom-most run downward so it fills the rounded base.
      const extra = p.start === 0 ? INNER_R : 0;
      liquid.append(
        svg("rect", {
          x: 0,
          y,
          width: W,
          height: p.length * UNIT + extra,
          fill: color.fill,
          class: p.fresh ? "liquid fresh" : "liquid",
          style: p.fresh ? `--pour-h:${p.length * UNIT}px` : "",
        }),
      );
      // Top-edge line of each run gives separation that doesn't rely on hue alone.
      liquid.append(svg("rect", { x: 0, y, width: W, height: 2, fill: color.edge, opacity: 0.55, class: p.fresh ? "fresh" : "" }));
    }
    if (showSymbols) {
      for (let i = 0; i < run.length; i++) {
        const cy = innerBottom - (run.start + i + 0.5) * UNIT;
        liquid.append(svg("text", { x: W / 2, y: cy, class: "unit-symbol", fill: color.edge }, color.symbol));
      }
    }
  }
  root.append(liquid);

  // Glass: highlight + outline + rim.
  root.append(
    svg("rect", { x: 15, y: TOP + 8, width: 5, height: outerStraight - TOP - 12, rx: 2.5, class: "glass-shine" }),
    svg("path", {
      d: `M8 ${TOP} V${outerStraight} A${OUTER_R} ${OUTER_R} 0 0 0 52 ${outerStraight} V${TOP}`,
      class: "glass",
    }),
    svg("rect", { x: 4, y: TOP - 4, width: 52, height: 5, rx: 2.5, class: "glass-rim" }),
  );

  if (isTubeComplete(tube, capacity)) {
    root.append(svg("text", { x: W / 2, y: TOP - 0, class: "tube-check" }, "✓"));
  }
  return root;
}
