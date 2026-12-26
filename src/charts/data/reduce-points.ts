/**
 * Picks the points that can be seen, for lines with thousands of them. The width is cut into `slices`, and of each the first, the lowest, the
 * highest, and the last point stay, so no peak is lost and the line enters and leaves every slice where it did. Returns the
 * numbers of the points, in their order. Gaps (null or NaN) stay gaps.
 *
 * `x` has to go up. There are never more than four points and one gap per slice.
 */
export const reducePoints = (x: readonly number[], y: readonly (number | null | undefined)[], slices: number): number[] => {
  const count = Math.min(x.length, y.length);
  if (count <= slices * 4) return Array.from({ length: count }, (_, i) => i);
  const [start, width] = [x[0], (x[count - 1] - x[0]) / slices || 1];
  const kept: number[] = [];
  let slice = -1;
  let [first, low, high, last, gap] = [-1, -1, -1, -1, -1];
  const close = () => {
    for (const i of [...new Set([first, low, high, last, gap])].filter((n) => n >= 0).sort((a, b) => a - b)) kept.push(i);
    [first, low, high, last, gap] = [-1, -1, -1, -1, -1];
  };
  for (let i = 0; i < count; i++) {
    const at = Math.min(slices - 1, Math.floor((x[i] - start) / width));
    if (at !== slice) {
      close();
      slice = at;
    }
    const value = y[i];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      gap = i;
      continue;
    }
    if (first < 0) first = low = high = i;
    if (value < y[low]!) low = i;
    if (value > y[high]!) high = i;
    last = i;
  }
  close();
  return kept;
};
