export interface SizeAttempt {
  /** 1 is the planned size, 0.5 is half as wide and half as high. */
  scale: number;
  quality: number;
}
export interface SizeSearchOptions {
  targetBytes: number;
  maxQuality: number;
  minQuality: number;
  /** Smallest scale worth trying. */
  minScale: number;
}
export interface SizedResult {
  bytes: number;
  /** PNG has no quality, so only the dimensions help. */
  lossless?: boolean;
}
export interface SizeSearchResult<T> {
  result: T;
  attempt: SizeAttempt;
  reached: boolean;
}

const QUALITY_STEPS = 5;
const MAX_ROUNDS = 6;
/** Close enough to stop: another attempt would gain less than this share of the target. */
const GOOD_ENOUGH = 0.93;

/**
 * Finds the best picture that stays under a number of bytes. Tries the highest quality first, then narrows down
 * between the lowest and highest, and only makes the picture smaller when even the lowest quality is too large.
 */
export const searchTargetSize = async <T extends SizedResult>(
  { targetBytes, maxQuality, minQuality, minScale }: SizeSearchOptions,
  encode: (attempt: SizeAttempt) => Promise<T>,
): Promise<SizeSearchResult<T>> => {
  const lowest = Math.min(minQuality, maxQuality);
  let smallest: SizeSearchResult<T> | null = null;
  const attempt = async (scale: number, quality: number): Promise<SizeSearchResult<T>> => {
    const result = await encode({ scale, quality });
    const found = { result, attempt: { scale, quality }, reached: result.bytes <= targetBytes };
    if (!smallest || result.bytes < smallest.result.bytes) smallest = found;
    return found;
  };

  let scale = 1;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const best = await attempt(scale, maxQuality);
    if (best.reached) return best;
    let floor = best;
    if (!best.result.lossless && lowest < maxQuality) {
      floor = await attempt(scale, lowest);
      if (floor.reached) return narrowDown(floor, best, targetBytes, attempt);
    }
    if (scale <= minScale) break;
    // Bytes follow the number of pixels, so the root gives the scale. A little less, to not miss it by a hair.
    const factor = Math.sqrt(targetBytes / floor.result.bytes) * 0.96;
    scale = Math.max(minScale, scale * Math.min(0.9, Math.max(0.2, factor)));
  }
  return smallest!;
};

const narrowDown = async <T extends SizedResult>(
  fits: SizeSearchResult<T>, tooLarge: SizeSearchResult<T>, targetBytes: number,
  attempt: (scale: number, quality: number) => Promise<SizeSearchResult<T>>,
): Promise<SizeSearchResult<T>> => {
  let best = fits;
  let ceiling = tooLarge.attempt.quality;
  for (let step = 0; step < QUALITY_STEPS; step++) {
    if (best.result.bytes >= targetBytes * GOOD_ENOUGH || ceiling - best.attempt.quality < 0.02) break;
    const tried = await attempt(best.attempt.scale, (best.attempt.quality + ceiling) / 2);
    if (tried.reached) best = tried;
    else ceiling = tried.attempt.quality;
  }
  return best;
};
