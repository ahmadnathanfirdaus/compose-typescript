import { levelOf, type ChartScale } from "./chart-scale.ts";

/** Takes the noise away that adding fractions leaves behind: 0.1 * 3 is 0.30000000000000004. */
const clean = (n: number): number => Number(n.toPrecision(14));

/** The distance between round values: 1, 2, or 5 times a power of ten. */
export const niceStep = (span: number, count: number): number => {
  const rough = span / Math.max(1, count);
  if (!(rough > 0) || !Number.isFinite(rough)) return 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  const factor = rough / power;
  return clean((factor <= 1.0001 ? 1 : factor <= 2.0001 ? 2 : factor <= 5.0001 ? 5 : 10) * power);
};

/** Makes both ends round, so the highest value is not at the very edge. */
export const niceDomain = (min: number, max: number, count: number): [min: number, max: number] => {
  let [low, high] = [min, max];
  // A wider span can need a larger step, and that one can make it wider once more.
  for (let i = 0; i < 3; i++) {
    const step = niceStep(high - low, count);
    const next = [clean(Math.floor(min / step + 1e-9) * step), clean(Math.ceil(max / step - 1e-9) * step)];
    if (next[0] === low && next[1] === high) break;
    [low, high] = next;
  }
  return [low, high];
};

export interface DomainOptions {
  /** Where the axis begins and ends, whatever the values are. */
  min?: number;
  max?: number;
  /** Bars and areas have to begin at 0, or their size would say something wrong. */
  includeZero?: boolean;
  /** Makes the ends round, for about this many ticks. */
  niceFor?: number;
}
/** The part of an axis that shows all these values. Always something with a length, also without values and when they are all the same. */
export const domainOf = (values: Iterable<number>, { min, max, includeZero, niceFor }: DomainOptions = {}): [min: number, max: number] => {
  let [low, high] = [Infinity, -Infinity];
  for (const value of values) {
    if (!Number.isFinite(value)) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  if (low > high) [low, high] = [min ?? Math.min(0, max ?? 0), max ?? Math.max(1, (min ?? 0) + 1)];
  if (includeZero) [low, high] = [Math.min(0, low), Math.max(0, high)];
  [low, high] = [min ?? low, max ?? high];
  if (low > high) [low, high] = [high, low];
  // Too close together to tell them apart is the same as equal.
  if (high - low <= Math.max(Math.abs(low), Math.abs(high)) * 1e-12) {
    const around = Math.abs(low) / 2 || 1;
    [low, high] = low === 0 ? [0, 1] : [min ?? low - around, high + around];
  }
  if (!niceFor || (min !== undefined && max !== undefined)) return [low, high];
  const nice = niceDomain(low, high, niceFor);
  return [min ?? nice[0], max ?? nice[1]];
};

export interface LinearScaleOptions {
  domain: readonly [min: number, max: number];
}
/** Numbers at even distances. */
export const linearScale = ({ domain: [min, max] }: LinearScaleOptions): ChartScale<number> => ({
  kind: "linear", bandwidth: 0,
  // Divided first, because the distance between two huge numbers can be more than a number can hold.
  positionOf: (value) => (max === min ? 0.5 : (value / 2 - min / 2) / (max / 2 - min / 2)),
  valueAt: (position) => min + (max - min) * position,
  ticks(count = 5) {
    const step = niceStep(max - min, count);
    const [first, last] = [Math.ceil(min / step - 1e-9), Math.floor(max / step + 1e-9)];
    if (!(last - first < 1000)) return [];
    return Array.from({ length: last - first + 1 }, (_, i) => {
      const value = clean((first + i) * step) + 0;
      return { value, position: this.positionOf(value), level: levelOf(first + i) };
    });
  },
});
