import { middleOf, type Area } from "../reader/code-reader.ts";
import type { DetectedCode, PictureSize } from "../types.ts";

/**
 * The part of the camera picture that people see in a preview that is filled and cut off at the sides. A code outside of it would be
 * found without anybody aiming at it.
 */
export const visibleArea = (picture: PictureSize, preview: PictureSize | null): Area => {
  const { width, height } = picture;
  if (!preview?.width || !preview.height) return { x: 0, y: 0, width, height };
  const scale = Math.max(preview.width / width, preview.height / height);
  const seen = { width: Math.min(width, Math.round(preview.width / scale)), height: Math.min(height, Math.round(preview.height / scale)) };
  return { x: Math.floor((width - seen.width) / 2), y: Math.floor((height - seen.height) / 2), ...seen };
};

/** People aim with the middle, so the code that is nearest to it comes first. */
export const nearestFirst = (codes: readonly DetectedCode[], { x, y, width, height }: Area): DetectedCode[] => {
  const distance = (code: DetectedCode) => {
    const middle = middleOf(code);
    return Math.hypot(middle.x - x - width / 2, middle.y - y - height / 2);
  };
  return codes.map((code) => ({ code, at: distance(code) })).sort((a, b) => a.at - b.at).map(({ code }) => code);
};
