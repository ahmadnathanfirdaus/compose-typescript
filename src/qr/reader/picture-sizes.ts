/** Larger pictures are opened smaller: more than this does not fit into a canvas on iPhones. */
export const LARGEST_SIDE = 4096;
const STEPS = [1000, 1800, 3000, LARGEST_SIDE];
/** Below this, a square of the code may be a single pixel, which is too small to find. */
const TINY = 500;
const ENLARGE = 3;

/**
 * The long sides to look at, one after the other. Small first: that is quick, and it takes away the noise and the blur of large
 * photos. A tiny code on a poster only shows at full size.
 */
export const sizesToTry = (longSide: number): number[] => {
  const full = Math.min(longSide, LARGEST_SIDE);
  const sizes = [...STEPS.filter((step) => step < full * 0.9), full];
  return longSide < TINY ? [...sizes, longSide * ENLARGE] : sizes;
};
