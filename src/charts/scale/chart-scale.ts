/** A value on an axis with its place. */
export interface ChartTick<V = unknown> {
  value: V;
  /** From 0 at the start of the axis to 1 at its end. */
  position: number;
  /** How round the value is. When there is less room for labels, those with the lowest level go first. */
  level: number;
}

/** Turns values into places on an axis, from 0 to 1. So a chart is right in every width, and the server does not have to know any. */
export interface ChartScale<V = unknown> {
  readonly kind: "linear" | "log" | "time" | "band" | "point";
  /** The place of a value, or the middle of its band. NaN for a value that has none. */
  positionOf(value: V): number;
  /** The value at a place, or the nearest category. */
  valueAt(position: number): V;
  /** How much of the axis one category gets. 0 when there are no bands. */
  readonly bandwidth: number;
  /** Round values, about as many as asked for. Categories come one by one. */
  ticks(count?: number): ChartTick<V>[];
}

/** How often a number can be halved. So every other label goes, and then every other one of the rest. 0 stays the longest. */
export const levelOf = (n: number): number => {
  if (n === 0) return Infinity;
  let level = 0;
  for (let rest = Math.abs(n); rest % 2 === 0; rest /= 2) level++;
  return level;
};

export const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
