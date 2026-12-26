import { clamp, levelOf, type ChartScale } from "./chart-scale.ts";

/** Categories, one after the other. They can have the same name, so each can be asked for by its number too. */
export interface CategoryScale<V> extends ChartScale<V> {
  positionAt(index: number): number;
  indexAt(position: number): number;
}
/** More labels than this never fit, and with thousands of categories they would only make the page heavy. */
const MOST_TICKS = 64;

const categoryScale = <V>(kind: "band" | "point", domain: readonly V[], first: number, step: number, bandwidth: number): CategoryScale<V> => {
  const numbers = new Map<V, number>();
  domain.forEach((value, i) => { if (!numbers.has(value)) numbers.set(value, i); });
  const positionAt = (index: number) => first + index * step;
  const indexAt = (position: number) => clamp(Math.round((position - first) / (step || 1)), 0, domain.length - 1);
  return {
    kind, bandwidth, positionAt, indexAt,
    positionOf: (value) => positionAt(numbers.get(value) ?? NaN),
    valueAt: (position) => domain[indexAt(position)],
    ticks(count = MOST_TICKS) {
      let every = 1;
      while (domain.length / every > count) every *= 2;
      const found = [];
      for (let i = 0; i < domain.length; i += every) found.push({ value: domain[i], position: positionAt(i), level: levelOf(i / every) });
      return found;
    },
  };
};

export interface BandScaleOptions<V> {
  domain: readonly V[];
  /** Room between two bands, as a part of the distance between them: 0 for none, and 0.5 for as much as a band. */
  paddingInner?: number;
  /** Room before the first and after the last band, in the same measure. */
  paddingOuter?: number;
}
/** Every category gets a band of the same width, for bars. */
export const bandScale = <V>({ domain, paddingInner = 0.2, paddingOuter = paddingInner / 2 }: BandScaleOptions<V>): CategoryScale<V> => {
  const step = 1 / Math.max(1e-9, domain.length - paddingInner + 2 * paddingOuter);
  const bandwidth = step * (1 - paddingInner);
  return categoryScale("band", domain, paddingOuter * step + bandwidth / 2, step, bandwidth);
};

export interface PointScaleOptions<V> {
  domain: readonly V[];
  /** Room at both ends, as a part of the distance between two categories. */
  padding?: number;
}
/** Every category is one place, the first at the start and the last at the end, for lines. A single one is in the middle. */
export const pointScale = <V>({ domain, padding = 0 }: PointScaleOptions<V>): CategoryScale<V> => {
  const span = domain.length - 1 + 2 * padding;
  return span > 0 ? categoryScale("point", domain, padding / span, 1 / span, 0) : categoryScale("point", domain, 0.5, 0, 0);
};
