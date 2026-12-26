import type { ChartPoint } from "./curve-paths.ts";

export interface ArcShape {
  /** In degrees: 0 is at the top, and it goes on like a clock. */
  startAngle: number;
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  /** Rounds the corners, as far as the arc has room for it. */
  cornerRadius?: number;
  /** Degrees that stay empty next to the following arc, half of them at each end. */
  padAngle?: number;
}

/** A place on a circle around 0, 0. The angle is in degrees from the top, like a clock. */
export const pointOnCircle = (angle: number, radius: number): ChartPoint => {
  const turn = (angle * Math.PI) / 180;
  return { x: Math.sin(turn) * radius, y: -Math.cos(turn) * radius };
};

const round = (n: number): number => Math.round(n * 100) / 100 + 0;
const at = (angle: number, radius: number): string => { const { x, y } = pointOnCircle(angle, radius); return `${round(x)},${round(y)}`; };
const degrees = (turn: number) => (turn * 180) / Math.PI;

const ring = (radius: number, clockwise: boolean): string => {
  const way = clockwise ? 1 : 0;
  return `M${at(0, radius)}A${radius},${radius} 0 1 ${way} ${at(180, radius)}A${radius},${radius} 0 1 ${way} ${at(0, radius)}Z`;
};

/** The `d` of a piece of a pie or a ring around 0, 0. */
export const arcPath = ({ startAngle, endAngle, innerRadius, outerRadius, cornerRadius = 0, padAngle = 0 }: ArcShape): string => {
  const [inner, outer] = [Math.max(0, Math.min(innerRadius, outerRadius)), Math.max(innerRadius, outerRadius)];
  const sweep = endAngle - startAngle;
  if (!(sweep > 0) || !(outer > 0)) return "";
  if (sweep >= 359.999) return ring(round(outer), true) + (inner ? ring(round(inner), false) : "");
  const pad = Math.min(padAngle, sweep * 0.9) / 2;
  const [start, end] = [startAngle + pad, endAngle - pad];
  const half = (((end - start) / 2) * Math.PI) / 180;
  const sine = Math.sin(Math.min(half, Math.PI / 2));

  // A round corner is a small circle that touches the straight side and the arc. Two of them have to fit beside each other.
  const thickness = (outer - inner) / 2;
  const big = Math.min(cornerRadius, thickness, (outer * sine) / (1 + sine));
  const small = inner ? Math.min(cornerRadius, thickness, sine < 1 ? (inner * sine) / (1 - sine) : Infinity) : 0;
  const large = (from: number, to: number) => (to - from > 180 ? 1 : 0);
  const arc = (radius: number, isLarge: number, way: number, to: string) => `A${round(radius)},${round(radius)} 0 ${isLarge} ${way} ${to}`;

  const turnOut = big ? degrees(Math.asin(Math.min(1, big / (outer - big)))) : 0;
  const sideOut = big ? Math.sqrt(Math.max(0, (outer - big) ** 2 - big ** 2)) : outer;
  let path = `M${at(start, sideOut)}`;
  if (big) path += arc(big, 0, 1, at(start + turnOut, outer));
  path += arc(outer, large(start + turnOut, end - turnOut), 1, at(end - turnOut, outer));
  if (big) path += arc(big, 0, 1, at(end, sideOut));
  if (!inner) return `${path}L0,0Z`;

  const turnIn = small ? degrees(Math.asin(Math.min(1, small / (inner + small)))) : 0;
  const sideIn = small ? Math.sqrt(Math.max(0, (inner + small) ** 2 - small ** 2)) : inner;
  path += `L${at(end, sideIn)}`;
  if (small) path += arc(small, 0, 1, at(end - turnIn, inner));
  path += arc(inner, large(start + turnIn, end - turnIn), 0, at(start + turnIn, inner));
  if (small) path += arc(small, 0, 1, at(start, sideIn));
  return `${path}Z`;
};

export interface ShapeBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** The box around a piece of a circle with its middle in it, so half a ring does not leave half of its place empty. */
export const arcBounds = (startAngle: number, endAngle: number, radius: number): ShapeBounds => {
  const angles = [startAngle, endAngle];
  for (let turn = Math.ceil(startAngle / 90) * 90; turn <= endAngle; turn += 90) angles.push(turn);
  const points = [{ x: 0, y: 0 }, ...angles.map((angle) => pointOnCircle(angle, radius))];
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  const [left, top] = [round(Math.min(...xs)), round(Math.min(...ys))];
  return { left, top, width: round(Math.max(...xs) - left), height: round(Math.max(...ys) - top) };
};
