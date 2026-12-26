import type { FinderPoints } from "qr/decode.js";
import type { CodePoint } from "../types.ts";
import type { Pixels } from "./pixel-reader.ts";

/** Room for the largest codes that people hold in front of a camera, with 4 px for each of their squares. */
export const STRAIGHT_SIDE = 384;
/** Around the three large squares: half of one of them, and the empty border. In squares of the code. */
const AROUND = 7.5;
const FINDER = 7;

type Middles = Pick<FinderPoints, "tl" | "tr" | "bl">;

/**
 * Held at an angle, the far side of a code is smaller. Small codes have no fourth mark that would show how much, so decoders take
 * them for a parallelogram and fail. The sizes of the three marks show it too: the scale of a tilted plane shrinks with the
 * distance to the power of 1.5.
 *
 * `trust`: how much of that difference to believe. Blurred marks look larger or smaller than they are.
 */
export const straightPlace = ({ tl, tr, bl }: Middles, trust: number): ((across: number, down: number) => CodePoint) => {
  const distance = (size: number) => (size / tl.moduleSize) ** ((-2 / 3) * trust);
  const [right, bottom] = [distance(tr.moduleSize), distance(bl.moduleSize)];
  // The middles of the marks are (0, 0), (1, 0), and (0, 1). The rest follows from them.
  return (across, down) => {
    const depth = 1 + (right - 1) * across + (bottom - 1) * down;
    const at = (from: number, toRight: number, toBottom: number) => (from + (right * toRight - from) * across + (bottom * toBottom - from) * down) / depth;
    return { x: at(tl.x, tr.x, bl.x), y: at(tl.y, tr.y, bl.y) };
  };
};

export interface Straight {
  pixels: Pixels;
  /** Where a point of the straight picture is in the original. */
  toOriginal: (point: CodePoint) => CodePoint;
}

/** The code as if the camera had looked straight at it. */
export const straighten = ({ width, height, data }: Pixels, middles: Middles, trust: number): Straight => {
  const { tl, tr } = middles;
  const squares = Math.max(21 - FINDER, Math.hypot(tr.x - tl.x, tr.y - tl.y) / tl.moduleSize);
  const margin = AROUND / squares;
  const place = straightPlace(middles, trust);
  const toOriginal = ({ x, y }: CodePoint) => place((x / STRAIGHT_SIDE) * (1 + 2 * margin) - margin, (y / STRAIGHT_SIDE) * (1 + 2 * margin) - margin);
  const straight = new Uint8ClampedArray(STRAIGHT_SIDE * STRAIGHT_SIDE * 4).fill(255);
  for (let y = 0, to = 0; y < STRAIGHT_SIDE; y++) {
    for (let x = 0; x < STRAIGHT_SIDE; x++, to += 4) {
      const point = toOriginal({ x: x + 0.5, y: y + 0.5 });
      const [px, py] = [Math.floor(point.x), Math.floor(point.y)];
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      const from = (py * width + px) * 4;
      for (let i = 0; i < 3; i++) straight[to + i] = data[from + i];
    }
  }
  return { pixels: { width: STRAIGHT_SIDE, height: STRAIGHT_SIDE, data: straight }, toOriginal };
};
