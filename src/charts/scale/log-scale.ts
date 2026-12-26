import { levelOf, type ChartScale } from "./chart-scale.ts";

/** The powers of ten around the positive values. There is no place for 0 and what is below it. */
export const logDomainOf = (values: Iterable<number>, { min, max }: { min?: number; max?: number } = {}): [min: number, max: number] => {
  let [low, high] = [Infinity, 0];
  for (const value of values) {
    if (!(value > 0) || value === Infinity) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  if (low > high) [low, high] = [1, 10];
  const start = min !== undefined && min > 0 ? min : 10 ** Math.floor(Math.log10(low) + 1e-9);
  const end = max !== undefined && max > 0 ? max : 10 ** Math.ceil(Math.log10(high) - 1e-9);
  return end > start ? [start, end] : [start, start * 10];
};

export interface LogScaleOptions {
  /** Both have to be above 0. */
  domain: readonly [min: number, max: number];
}
/** Every step is ten times the one before. For values of very different sizes. */
export const logScale = ({ domain: [min, max] }: LogScaleOptions): ChartScale<number> => {
  if (!(min > 0 && max > 0)) throw new Error(`A logarithmic scale has no place for 0 and what is below it, so it cannot go from ${min} to ${max}.`);
  const [low, high] = [Math.log10(min), Math.log10(max)];
  const positionOf = (value: number) => (value > 0 ? (high === low ? 0.5 : (Math.log10(value) - low) / (high - low)) : NaN);
  return {
    kind: "log", bandwidth: 0, positionOf,
    valueAt: (position) => 10 ** (low + (high - low) * position),
    ticks(count = 5) {
      const [first, last] = [Math.ceil(low - 1e-9), Math.floor(high + 1e-9)];
      const powers = last - first + 1;
      const every = Math.max(1, Math.ceil(powers / count));
      // With few powers of ten there is room for 2 and 5 between them. They are the first to go.
      const factors = powers <= count / 2 ? [1, 2, 5] : [1];
      const found = [];
      for (let power = first - 1; power <= last; power++) {
        if (power % every) continue;
        for (const factor of factors) {
          const value = Number((factor * 10 ** power).toPrecision(14));
          if (value >= min * (1 - 1e-9) && value <= max * (1 + 1e-9)) found.push({ value, position: positionOf(value), level: factor === 1 ? levelOf(power / every) + 1 : 0 });
        }
      }
      return found;
    },
  };
};
