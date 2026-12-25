/**
 * "uncontained": items of one size that run past the edge. "multi-browse": large, medium, and small items side by side.
 * "hero": one large item with a glimpse of the next. "full-screen": one item at a time, as wide as the carousel.
 */
export type CarouselVariant = "uncontained" | "multi-browse" | "hero" | "full-screen";

export interface CarouselMeasure {
  variant: "multi-browse" | "hero";
  /** Width of the visible part. */
  width: number;
  count: number;
  gap: number;
  /** How wide a large item should be. */
  preferredWidth: number;
}
/** Where an item is seen, from the start of the visible part. */
export interface Slot {
  start: number;
  size: number;
}
export interface CarouselPlan {
  /** Room every item takes in the scrolling row, and how far one step scrolls. */
  itemWidth: number;
  step: number;
  /** Places to stop, one per arrangement. The last items are reached by growing in place, not by scrolling on. */
  stops: number;
  /** What the row has to scroll in addition to its items. */
  trailing: number;
  /** For every stop, the slot of every item. */
  slots: Slot[][];
}

const SMALLEST = 40;
const LARGEST_SMALL = 56;

/** For every stop, the first item on screen and the widths from there on. The item with the number of the stop is always a large one. */
const arrangementsOf = ({ variant, width, count, gap, preferredWidth }: CarouselMeasure): { first: number; sizes: number[] }[] => {
  const small = Math.max(SMALLEST, Math.min(LARGEST_SMALL, width * 0.14));
  if (count === 1) return [{ first: 0, sizes: [width] }];
  if (variant === "hero" || count === 2) {
    const large = width - small - gap;
    return Array.from({ length: count }, (_, i) => (i < count - 1 ? { first: i, sizes: [large, small] } : { first: count - 2, sizes: [small, large] }));
  }
  // As many large items as fit next to a medium one, which is half as wide, and a small one.
  const fitting = (width - small - gap - (preferredWidth / 2 + gap)) / (preferredWidth + gap);
  const larges = Math.min(count - 2, Math.max(1, Math.round(fitting)));
  const forLarge = (width - small - gap * (larges + 1)) / (larges + 0.5);
  const [large, medium] = [forLarge, forLarge / 2];
  const wide = new Array<number>(larges).fill(large);
  const shown = larges + 2;
  const last = count - shown;
  return [
    ...Array.from({ length: last + 1 }, (_, i) => ({ first: i, sizes: [...wide, medium, small] })),
    { first: last, sizes: [small, ...wide, medium] },
    { first: last, sizes: [small, medium, ...wide] },
  ];
};

/** All arrangements of a carousel. Between two stops, every item goes in a straight line from one slot to the next. */
export const planCarousel = (measure: CarouselMeasure): CarouselPlan => {
  const { width, count, gap } = measure;
  if (!count || !width) return { itemWidth: 0, step: 0, stops: 0, trailing: 0, slots: [] };
  const arrangements = arrangementsOf(measure);
  const itemWidth = Math.max(...arrangements.flatMap(({ sizes }) => sizes));
  const step = itemWidth + gap;
  const slots = arrangements.map(({ first, sizes }) => {
    const starts = sizes.map((_, i) => sizes.slice(0, i).reduce((sum, size) => sum + size + gap, 0));
    const [before, after] = [sizes[0] < itemWidth ? sizes[0] : sizes.at(-1)!, sizes.at(-1)!];
    return Array.from({ length: count }, (_, item): Slot => {
      const at = item - first;
      if (at < 0) return { start: at * (before + gap), size: before };
      if (at >= sizes.length) return { start: width + gap + (at - sizes.length) * (after + gap), size: after };
      return { start: starts[at], size: sizes[at] };
    });
  });
  const stops = arrangements.length;
  return { itemWidth, step, stops, trailing: Math.max(0, width + (stops - 1) * step - (count * step - gap)), slots };
};

/** What moves an item from its place in the scrolling row to its slot, and cuts it to size. */
export interface CarouselItemStyle {
  /** px toward the end of the line. */
  shift: number;
  /** Cut off on both sides, in px. */
  inset: number;
}
/** `position` counts in stops: 1.5 is halfway between the second and the third. */
export const itemStyleAt = (plan: CarouselPlan, item: number, position: number): CarouselItemStyle => {
  const { slots, stops, itemWidth, step } = plan;
  const at = Math.max(0, Math.min(stops - 1, position));
  const [a, b] = [slots[Math.floor(at)][item], slots[Math.ceil(at)][item]];
  const part = at - Math.floor(at);
  const start = a.start + (b.start - a.start) * part;
  const size = a.size + (b.size - a.size) * part;
  // The middle of the picture stays in the middle of what is seen.
  return { shift: start + size / 2 - (item * step - at * step + itemWidth / 2), inset: Math.max(0, (itemWidth - size) / 2) };
};

export interface CarouselKeyframe extends CarouselItemStyle {
  stop: number;
}
const isBetween = (a: CarouselKeyframe, b: CarouselKeyframe, c: CarouselKeyframe): boolean => {
  const part = (b.stop - a.stop) / (c.stop - a.stop);
  return Math.abs(a.shift + (c.shift - a.shift) * part - b.shift) < 0.01 && Math.abs(a.inset + (c.inset - a.inset) * part - b.inset) < 0.01;
};
/** The stops at which an item changes how it moves. In between it goes in a straight line, so the rest can be left out. */
export const keyframesOf = (plan: CarouselPlan, item: number): CarouselKeyframe[] => {
  const frames: CarouselKeyframe[] = [];
  for (let stop = 0; stop < plan.stops; stop++) {
    const next = { stop, ...itemStyleAt(plan, item, stop) };
    while (frames.length > 1 && isBetween(frames.at(-2)!, frames.at(-1)!, next)) frames.pop();
    frames.push(next);
  }
  return frames;
};

/** Where each item can stop in a row that only scrolls. The last ones share a stop when they are on screen together. */
export const stopsOf = (starts: readonly number[], furthest: number): number[] => {
  const last = starts.findIndex((start) => start >= furthest - 1);
  return (last < 0 ? [...starts] : starts.slice(0, last + 1)).map((start) => Math.min(start, Math.max(0, furthest)));
};
export const nearestStop = (stops: readonly number[], at: number): number =>
  stops.reduce((best, stop, i) => (Math.abs(stop - at) < Math.abs(stops[best] - at) ? i : best), 0);
