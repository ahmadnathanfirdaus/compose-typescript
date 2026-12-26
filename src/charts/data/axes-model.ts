import type { ChartModel } from "./chart-model.ts";
import type { PlacedAxis } from "./cartesian-model.ts";

/** A chart with two directions: what its axes, its grid, and its marks need. */
export interface AxesModel<T = unknown> extends ChartModel<T> {
  x: PlacedAxis;
  y: PlacedAxis;
  /** The second one for values, on the other side. */
  end: PlacedAxis | null;
  isHorizontal: boolean;
}
