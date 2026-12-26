/** Three shadows per height: that of a single lamp, a wider one, and that of the light all around. Vertical offset, blur, and spread of each. */
const HEIGHTS = {
  1: [2, 1, -1, 1, 1, 0, 1, 3, 0], 2: [3, 1, -2, 2, 2, 0, 1, 5, 0], 3: [3, 3, -2, 3, 4, 0, 1, 8, 0], 4: [2, 4, -1, 4, 5, 0, 1, 10, 0],
  5: [3, 5, -1, 5, 8, 0, 1, 14, 0], 6: [3, 5, -1, 6, 10, 0, 1, 18, 0], 7: [4, 5, -2, 7, 10, 1, 2, 16, 1], 8: [5, 5, -3, 8, 10, 1, 3, 14, 2],
  9: [5, 6, -3, 9, 12, 1, 3, 16, 2], 10: [6, 6, -3, 10, 14, 1, 4, 18, 3], 11: [6, 7, -4, 11, 15, 1, 4, 20, 3], 12: [7, 8, -4, 12, 17, 2, 5, 22, 4],
  13: [7, 8, -4, 13, 19, 2, 5, 24, 4], 14: [7, 9, -4, 14, 21, 2, 5, 26, 4], 15: [8, 9, -5, 15, 22, 2, 6, 28, 5], 16: [8, 10, -5, 16, 24, 2, 6, 30, 5],
  17: [8, 11, -5, 17, 26, 2, 6, 32, 5], 18: [9, 11, -5, 18, 28, 2, 7, 34, 6], 19: [9, 12, -6, 19, 29, 2, 7, 36, 6], 20: [10, 13, -6, 20, 31, 3, 8, 38, 7],
  21: [10, 13, -6, 21, 33, 3, 8, 40, 7], 22: [10, 14, -6, 22, 35, 3, 8, 42, 7], 23: [11, 14, -7, 23, 36, 3, 9, 44, 8], 24: [11, 15, -7, 24, 38, 3, 9, 46, 8],
} as const;
type Height = keyof typeof HEIGHTS;
/** How far something is above the page. */
export type Elevation = 0 | Height;

const layer = ([y, blur, spread]: readonly number[], alpha: string): string => `0 ${y}px ${blur}px ${spread}px rgb(0 0 0/${alpha})`;
const shadowOf = (n: readonly number[]): string => [layer(n.slice(0, 3), ".2"), layer(n.slice(3, 6), ".14"), layer(n.slice(6), ".12")].join(",");

/** For `shadows` of the theme. */
export const SHADOWS = Object.fromEntries([["0", "none"], ...Object.entries(HEIGHTS).map(([height, numbers]) => [height, shadowOf(numbers)])]) as Record<`${Elevation}`, string>;

/** How much white lies over paper of this height in dark mode, where shadows can hardly be seen. In percent. */
export const overlayOf = (elevation: Elevation): number => (elevation ? Math.round(45 * Math.log(elevation + 1) + 20) / 10 : 0);
