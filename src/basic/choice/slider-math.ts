export interface Range {
  start: number;
  end: number;
}
export interface Scale {
  min: number;
  max: number;
  step: number;
}

/** 0 at the start of the track, 1 at its end. */
export const fractionOf = (value: number, { min, max }: Scale): number => (max > min ? (value - min) / (max - min) : 0);

/** The nearest value that is a whole number of steps from the start, without the tail of 0.1 + 0.2. */
export const snapToStep = (value: number, { min, max, step }: Scale): number => {
  const snapped = min + Math.round((value - min) / step) * step;
  const decimals = Math.max(...[step, min].map((n) => String(n).split(".")[1]?.length ?? 0));
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
};

/** Moves one end and keeps the distance to the other one, which stays where it is. */
export const moveEnd = (range: Range, end: "start" | "end", value: number, scale: Scale, minDistance: number): Range => {
  const wanted = snapToStep(value, scale);
  if (end === "start") return { start: Math.max(scale.min, Math.min(wanted, range.end - minDistance)), end: range.end };
  return { start: range.start, end: Math.min(scale.max, Math.max(wanted, range.start + minDistance)) };
};

/** Which end a press on the track is for. null when both are in the same place: the direction decides then. */
export const nearestEnd = (range: Range, value: number): "start" | "end" | null => {
  const [toStart, toEnd] = [Math.abs(value - range.start), Math.abs(value - range.end)];
  if (toStart !== toEnd) return toStart < toEnd ? "start" : "end";
  if (range.start !== range.end) return "start";
  return value < range.start ? "start" : value > range.end ? "end" : null;
};
