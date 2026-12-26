import { canMove, specFor, type ElementAnimationSpec } from "../../animation/element-spec.ts";
import { onEachFrame } from "../../animation/frame-clock.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { AxesModel } from "../data/axes-model.ts";

/** Internal: one per chart. */
export interface ChartMotion {
  /** false until the chart was on the page once, so nothing moves on the first page view. */
  isReady: boolean;
  spec?: ElementAnimationSpec | null;
  /** The axes that were shown last, so a new label can come from where it would have been. */
  axes?: Pick<AxesModel, "x" | "y" | "end">;
}

type Numbers = readonly number[];
interface Move {
  motion: ChartMotion;
  /** The place and size of a shape in numbers. NaN stays as it is. */
  to: Numbers;
  /** Where something new comes from. Without it, it is there at once. */
  start?: Numbers;
  write: (element: SVGElement, now: Numbers) => void;
  /** When it is there. */
  onEnd?: () => void;
  /** Turns the numbers of before into as many as there are now. */
  match?: (before: Numbers, to: Numbers) => Numbers;
}
/** Where shapes are at the moment, also in the middle of a movement. */
const shown = new WeakMap<Element, Numbers>();
/** Writing thousands of numbers sixty times a second would make a slow computer stutter. */
const MOST = 6000;

/**
 * Internal: moves a shape to its new place when `key` changes. The page already has the new place, from the composition, so nothing is lost when
 * nothing may move. Only the element is written, and no composable runs again.
 */
export const moves = (key: string, move: Move): ModifierChain => Modifier.attach({
  name: "chart-move", key, value: move,
  setup: (html, read) => {
    const element = html as unknown as SVGElement;
    const { motion, to, start, write, match, onEnd } = read();
    const last = shown.get(element) ?? start;
    const before = last && (last.length === to.length ? last : match?.(last, to));
    shown.set(element, to);
    if (!before || !motion.isReady || to.length > MOST || !canMove(motion.spec)) return onEnd?.();
    const spec = specFor(html, motion.spec);
    const duration = spec.durationOf(0, 1, 0);
    let begin: number | null = null;
    const show = (part: number) => {
      const now = part === 1 ? to : to.map((n, i) => (Number.isNaN(before[i]) || Number.isNaN(n) ? n : before[i] + (n - before[i]) * part));
      shown.set(element, now);
      write(element, now);
    };
    show(0);
    const stop = onEachFrame((time) => {
      begin ??= time;
      const isOver = time - begin >= duration;
      show(isOver ? 1 : spec.valueAt(time - begin, 0, 1, 0).value);
      if (!isOver) return;
      stop();
      onEnd?.();
    });
    return stop;
  },
});

export const percent = (part: number): string => `${Math.round(part * 100000) / 1000}%`;
