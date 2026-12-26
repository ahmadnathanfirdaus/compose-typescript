import { canMove } from "../../animation/element-spec.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import type { PlacedPoint, PlacedSeries } from "../data/cartesian-model.ts";
import type { ChartMotion } from "../frame/chart-motion.ts";

export interface ShownBar {
  /** The name of its category, which stays when the order changes. */
  id: string;
  point: PlacedPoint;
  series: Pick<PlacedSeries<unknown>, "id" | "index" | "slot" | "slots">;
  /** How wide the band of its category is. */
  bandwidth: number;
  isLeaving: boolean;
}
/** More than these would only be a flicker. */
const MOST = 200;

/** Internal: keeps bars for a moment after their value is gone, so that they shrink and do not vanish at once. */
export class LeavingBars {
  private shown = new Map<string, Map<string, ShownBar>>();
  private readonly removals = mutableStateOf(0);

  /** Called while composing, with the bars there are now by series. Adds those that were there before. */
  merge(now: Map<string, Map<string, ShownBar>>, motion: ChartMotion): Map<string, Map<string, ShownBar>> {
    void this.removals.value;
    const left = [...this.shown].flatMap(([series, bars]) => [...bars.values()].filter(({ id }) => !now.get(series)?.has(id)).map((bar) => ({ series, bar })));
    if (left.length && left.length <= MOST && motion.isReady && canMove(motion.spec)) {
      for (const { series, bar } of left) {
        if (!now.has(series)) now.set(series, new Map());
        now.get(series)!.set(bar.id, { ...bar, isLeaving: true });
      }
    }
    return (this.shown = now);
  }
  remove({ series, id }: ShownBar): void {
    if (!this.shown.get(series.id)?.get(id)?.isLeaving) return;
    this.shown.get(series.id)!.delete(id);
    this.removals.value++;
  }
}
