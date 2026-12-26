export interface ChartPoint {
  x: number;
  y: number;
}
/**
 * How a line goes from point to point. "monotone" is a smooth one that never goes higher or lower than the points themselves, so it does not
 * claim values that were not there. "step" changes in the middle, the others right before or after a point.
 */
export type ChartCurve = "linear" | "monotone" | "step" | "step-before" | "step-after";

/** The way between two points: over the corners in `via`, or as a curve with two control points. */
interface Segment {
  via: ChartPoint[];
  isCurved: boolean;
  to: ChartPoint;
}

/** How steep the smooth line is at every point: between the slopes on both sides, and flat at a peak. After Fritsch and Butland. */
const slopesAt = (points: readonly ChartPoint[]): number[] => {
  const widths = points.slice(1).map((p, i) => p.x - points[i].x);
  const slopes = widths.map((width, i) => (width ? (points[i + 1].y - points[i].y) / width : 0));
  const inner = points.map((_, i) => {
    const [before, after, w0, w1] = [slopes[i - 1], slopes[i], widths[i - 1], widths[i]];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    return (3 * (w0 + w1)) / ((2 * w1 + w0) / before + (w1 + 2 * w0) / after);
  });
  if (points.length < 3) return points.map(() => slopes[0] ?? 0);
  /** At an end there is a slope on one side only. It is limited, so the curve stays between the two points. */
  const end = (slope: number, next: number) => {
    const guess = (3 * slope - next) / 2;
    return guess * slope <= 0 ? 0 : Math.abs(guess) > 3 * Math.abs(slope) ? 3 * slope : guess;
  };
  inner[0] = end(slopes[0], inner[1]);
  inner[points.length - 1] = end(slopes.at(-1)!, inner.at(-2)!);
  return inner;
};

const segmentsOf = (points: readonly ChartPoint[], curve: ChartCurve): Segment[] => {
  const slopes = curve === "monotone" ? slopesAt(points) : [];
  return points.slice(1).map((to, i) => {
    const from = points[i];
    if (curve === "monotone") {
      const third = (to.x - from.x) / 3;
      return { to, isCurved: true, via: [{ x: from.x + third, y: from.y + third * slopes[i] }, { x: to.x - third, y: to.y - third * slopes[i + 1] }] };
    }
    if (curve === "linear") return { to, isCurved: false, via: [] };
    const x = curve === "step" ? (from.x + to.x) / 2 : curve === "step-before" ? from.x : to.x;
    return { to, isCurved: false, via: [{ x, y: from.y }, { x, y: to.y }] };
  });
};

const round = (n: number): number => Math.round(n * 100) / 100 + 0;
const at = ({ x, y }: ChartPoint): string => `${round(x)},${round(y)}`;
const draw = ({ via, isCurved, to }: Segment): string => (isCurved ? `C${via.map(at).join(" ")} ${at(to)}` : [...via, to].map((p) => `L${at(p)}`).join(""));
const backwards = (first: ChartPoint, segments: Segment[]): Segment[] =>
  segments.map(({ via, isCurved }, i) => ({ via: via.toReversed(), isCurved, to: i ? segments[i - 1].to : first })).toReversed();

/** The pieces between the gaps. */
const runsOf = <P>(points: readonly (P | null)[]): P[][] => {
  const runs: P[][] = [[]];
  for (const point of points) {
    if (point) runs.at(-1)!.push(point);
    else if (runs.at(-1)!.length) runs.push([]);
  }
  return runs.filter((run) => run.length);
};

/** The `d` of an SVG path through these points. null is a gap. A point alone has no length, and is only seen with round ends. */
export const linePath = (points: readonly (ChartPoint | null)[], curve: ChartCurve = "linear"): string =>
  runsOf(points).map((run) => `M${at(run[0])}${run.length > 1 ? segmentsOf(run, curve).map(draw).join("") : "h0"}`).join("");

export interface ChartAreaPoint extends ChartPoint {
  /** The other edge of the area, at the same `x`. */
  y0: number;
}
/** The `d` of the area between two lines. */
export const areaPath = (points: readonly (ChartAreaPoint | null)[], curve: ChartCurve = "linear"): string =>
  runsOf(points).map((run) => {
    const edge = run.map(({ x, y0 }) => ({ x, y: y0 }));
    return `M${at(run[0])}${segmentsOf(run, curve).map(draw).join("")}L${at(edge.at(-1)!)}${backwards(edge[0], segmentsOf(edge, curve)).map(draw).join("")}Z`;
  }).join("");
