import type { ChartTickLabel } from "../data/cartesian-model.ts";
import { stepFor } from "../frame/chart-css.ts";
import { textWidth } from "../text/text-width.ts";
import { LONGEST_TURNED } from "../text/turned.ts";

/** Between two labels, in em. */
const GAP = 0.8;
/** How far apart labels are that are written at an angle of 45 degrees. */
const TURNED = 1.8;
/** About the narrowest plot, on a small phone. */
const NARROWEST = 20;

/** From which width each label can be shown so that it does not touch another one. 0 for one that is always there. */
export const roomFor = (ticks: readonly { position: number; level: number }[], widths: readonly number[], gap = GAP): number[] => {
  const levels = ticks.map(({ level }) => level);
  // One label is always there, also when no round number is.
  if (!levels.includes(Infinity)) levels[levels.indexOf(Math.max(...levels))] = Infinity;
  const needed = new Map<number, number>();
  let most = 0;
  for (const level of [...new Set(levels)].sort((a, b) => b - a)) {
    const shown = ticks.map((_, i) => i).filter((i) => levels[i] >= level);
    for (let n = 1; n < shown.length; n++) {
      const [a, b] = [shown[n - 1], shown[n]];
      most = Math.max(most, ((widths[a] + widths[b]) / 2 + gap) / Math.max(1e-6, Math.abs(ticks[b].position - ticks[a].position)));
    }
    needed.set(level, most);
  }
  return levels.map((level) => needed.get(level)!);
};

export interface LabelPlan {
  /** For `data-k-from`, one per label. */
  from: (number | "never" | null)[];
  /** For `data-k-flat`: narrower than this, labels are turned. */
  flat: number | "never" | null;
}
/** Decides on the server what labels do in any width. The browser only compares widths. */
export const planLabels = (ticks: readonly ChartTickLabel[], canTurn: boolean): LabelPlan => {
  const widths = ticks.map(({ label }) => textWidth(label));
  const rule = (width: number) => (width > 4 ? stepFor(width) : null);
  const flat = roomFor(ticks, widths);
  if (!canTurn) return { from: flat.map(rule), flat: null };
  return { from: roomFor(ticks, ticks.map(() => TURNED), 0).map(rule), flat: rule(Math.max(0, ...flat)) };
};

/** How much room labels need below the axis when they are turned, in em. */
export const reachOf = (ticks: readonly ChartTickLabel[]): number =>
  Math.round((Math.min(LONGEST_TURNED, Math.max(0, ...ticks.map(({ label }) => textWidth(label)))) * Math.SQRT1_2 + 1.2) * 10) / 10;

/** How far labels reach over the end of the axis (or its start), in em. */
export const roomBeyond = (ticks: readonly ChartTickLabel[], side: "start" | "end"): number => {
  const reach = ticks.map(({ label, position }) => textWidth(label) / 2 - (side === "end" ? 1 - position : position) * NARROWEST);
  return Math.round(Math.max(0, ...reach) * 100) / 100;
};
