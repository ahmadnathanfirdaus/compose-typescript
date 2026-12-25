import type { ImageChange, ImageRect, ImageSize, Orientation, ProcessImageOptions, ResizeExact, ResizeWithin } from "../types";
import { chain, cornersOf, invert, isSideways, orientationMatrix, scaling, swapped, translation, turnedSize, turnMatrix, type Matrix } from "./matrix";

export interface CanvasLimits {
  maxPixels: number;
  /** Longest side. */
  maxSide: number;
  /** Largest picture worth opening at all. */
  maxSourcePixels: number;
}

export interface ImagePlan {
  output: ImageSize;
  /** From stored pixels to output pixels. */
  matrix: Matrix;
  /** Part of the output the picture may cover. Smaller than the output when `contain` leaves space around it. */
  window: ImageRect;
  /** Part of the output is not covered by the picture, so it is empty. */
  uncovered: boolean;
  /** The output had to shrink to fit a canvas. */
  limited: boolean;
  changes: ImageChange[];
}

export type Geometry = Pick<ProcessImageOptions, "flip" | "rotate" | "crop" | "resize">;

const requirePositive = (name: string, value: number | undefined) => {
  if (value !== undefined && !(value > 0)) throw new RangeError(`${name} has to be above 0, not ${value}.`);
};
const atLeastOne = (value: number) => Math.max(1, Math.round(value));

/** Whole pixels, and only the part that lies on the picture. */
const clipCrop = (crop: ImageRect, box: ImageSize): ImageRect => {
  const [left, top] = [Math.max(0, Math.round(crop.x)), Math.max(0, Math.round(crop.y))];
  const [right, bottom] = [Math.min(box.width, Math.round(crop.x + crop.width)), Math.min(box.height, Math.round(crop.y + crop.height))];
  if (!(right > left && bottom > top)) throw new RangeError("The crop area is outside the picture.");
  return { x: left, y: top, width: right - left, height: bottom - top };
};

interface Placement {
  output: ImageSize;
  /** Part of the picture that is used. */
  from: ImageRect;
  /** Where it lands in the output. */
  window: ImageRect;
}

const whole = ({ width, height }: ImageSize): ImageRect => ({ x: 0, y: 0, width, height });

const placeWithin = (from: ImageRect, { maxWidth, maxHeight, enlarge = false }: ResizeWithin): Placement => {
  requirePositive("maxWidth", maxWidth);
  requirePositive("maxHeight", maxHeight);
  let scale = Math.min((maxWidth ?? Infinity) / from.width, (maxHeight ?? Infinity) / from.height);
  if (scale === Infinity || (scale > 1 && !enlarge)) scale = 1;
  const output = { width: atLeastOne(from.width * scale), height: atLeastOne(from.height * scale) };
  return { output, from, window: whole(output) };
};

const placeExact = (from: ImageRect, { width, height, fit, enlarge = false }: ResizeExact): Placement => {
  requirePositive("width", width);
  requirePositive("height", height);
  const target = { width: atLeastOne(width), height: atLeastOne(height) };
  if (fit === "contain") {
    const scale = Math.min(target.width / from.width, target.height / from.height, enlarge ? Infinity : 1);
    const inner = { width: atLeastOne(from.width * scale), height: atLeastOne(from.height * scale) };
    const window = { x: Math.floor((target.width - inner.width) / 2), y: Math.floor((target.height - inner.height) / 2), ...inner };
    return { output: target, from, window };
  }
  const used = {
    width: Math.min(from.width, (from.height * target.width) / target.height),
    height: Math.min(from.height, (from.width * target.height) / target.width),
  };
  const output = used.width < target.width && !enlarge ? { width: atLeastOne(used.width), height: atLeastOne(used.height) } : target;
  const centered = { x: from.x + (from.width - used.width) / 2, y: from.y + (from.height - used.height) / 2, ...used };
  return { output, from: centered, window: whole(output) };
};

const place = (from: ImageRect, resize: ResizeWithin | ResizeExact | undefined): Placement =>
  resize && "fit" in resize ? placeExact(from, resize) : placeWithin(from, resize ?? {});

const shrinkToLimits = (placement: Placement, limits: CanvasLimits): Placement => {
  const { width, height } = placement.output;
  const scale = Math.min(1, Math.sqrt(limits.maxPixels / (width * height)), limits.maxSide / Math.max(width, height));
  if (scale === 1) return placement;
  // Rounded down, because rounding up could cross the limit again.
  const output = { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) };
  const { window } = placement;
  const [sx, sy] = [output.width / width, output.height / height];
  return { from: placement.from, output, window: { x: window.x * sx, y: window.y * sy, width: window.width * sx, height: window.height * sy } };
};

const sameSize = (a: ImageSize, b: ImageSize) => a.width === b.width && a.height === b.height;

const flipMatrix = (flip: ProcessImageOptions["flip"], { width, height }: ImageSize): Matrix => {
  const [horizontal, vertical] = [flip === "horizontal" || flip === "both", flip === "vertical" || flip === "both"];
  return [horizontal ? -1 : 1, 0, 0, vertical ? -1 : 1, horizontal ? width : 0, vertical ? height : 0];
};

/** Works out the whole job as one matrix, so the pixels are only resampled for scaling and then drawn once. */
export const planImage = (stored: ImageSize, orientation: Orientation, options: Geometry, limits: CanvasLimits): ImagePlan => {
  const shown = isSideways(orientation) ? swapped(stored) : stored;
  const degrees = options.rotate ?? 0;
  if (!Number.isFinite(degrees)) throw new RangeError("rotate has to be a number.");
  const box = turnedSize(shown, degrees);
  const crop = options.crop ? clipCrop(options.crop, box) : whole(box);

  const wanted = place(crop, options.resize);
  const { output, from, window } = shrinkToLimits(wanted, limits);
  const matrix = chain(
    translation(window.x, window.y),
    scaling(window.width / from.width, window.height / from.height),
    translation(-from.x, -from.y),
    turnMatrix(shown, degrees),
    flipMatrix(options.flip, shown),
    orientationMatrix(orientation, stored),
  );

  // A sixteenth of a pixel is not visible, and hides rounding.
  const slack = 1 / 16;
  const coversWindow = cornersOf(invert(matrix), window)
    .every(({ x, y }) => x >= -slack && y >= -slack && x <= stored.width + slack && y <= stored.height + slack);

  const changes: ImageChange[] = [];
  if (options.flip) changes.push("flipped");
  if (degrees % 360 !== 0) changes.push("rotated");
  if (!sameSize(crop, box) || !sameSize({ width: Math.round(from.width), height: Math.round(from.height) }, crop)) changes.push("cropped");
  if (!sameSize(output, crop)) changes.push("resized");
  return {
    output, matrix, window, changes,
    uncovered: !coversWindow || !sameSize(window, output),
    limited: !sameSize(output, wanted.output),
  };
};
