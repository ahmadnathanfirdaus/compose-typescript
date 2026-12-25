import type { ImageRect, ImageSize, Orientation } from "../types";

/** Same order as canvas: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

export const translation = (x: number, y: number): Matrix => [1, 0, 0, 1, x, y];
export const scaling = (x: number, y: number): Matrix => [x, 0, 0, y, 0, 0];

/** Applies the last matrix first, like nested function calls. */
export const chain = (...matrices: Matrix[]): Matrix =>
  matrices.reduce(([a, b, c, d, e, f], [a2, b2, c2, d2, e2, f2]) => [
    a * a2 + c * b2, b * a2 + d * b2, a * c2 + c * d2, b * c2 + d * d2, a * e2 + c * f2 + e, b * e2 + d * f2 + f,
  ]);

export const invert = ([a, b, c, d, e, f]: Matrix): Matrix => {
  const det = a * d - b * c;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
};

export const cornersOf = (matrix: Matrix, { x, y, width, height }: ImageRect): { x: number; y: number }[] => {
  const [a, b, c, d, e, f] = matrix;
  return [[x, y], [x + width, y], [x + width, y + height], [x, y + height]].map(([px, py]) => ({ x: a * px + c * py + e, y: b * px + d * py + f }));
};

export const isSideways = (orientation: Orientation): boolean => orientation >= 5;

export const swapped = ({ width, height }: ImageSize): ImageSize => ({ width: height, height: width });

/** From stored pixels to the way the picture is shown. */
export const orientationMatrix = (orientation: Orientation, { width: w, height: h }: ImageSize): Matrix => {
  switch (orientation) {
    case 2: return [-1, 0, 0, 1, w, 0];
    case 3: return [-1, 0, 0, -1, w, h];
    case 4: return [1, 0, 0, -1, 0, h];
    case 5: return [0, 1, 1, 0, 0, 0];
    case 6: return [0, 1, -1, 0, h, 0];
    case 7: return [0, -1, -1, 0, h, w];
    case 8: return [0, -1, 1, 0, 0, w];
    default: return [1, 0, 0, 1, 0, 0];
  }
};

/** Exact for quarter turns, where Math.cos(Math.PI / 2) is not quite zero. */
const cosAndSin = (degrees: number): [number, number] => {
  const quarter = ((degrees / 90) % 4 + 4) % 4;
  if (Number.isInteger(quarter)) return ([[1, 0], [0, 1], [-1, 0], [0, -1]] as [number, number][])[quarter];
  const radians = (degrees * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
};

/** Size of the box that holds a picture after turning it. A cropper needs this to place its frame. */
export const turnedSize = ({ width, height }: ImageSize, degrees: number): ImageSize => {
  const [cos, sin] = cosAndSin(degrees).map(Math.abs);
  return { width: Math.max(1, Math.round(width * cos + height * sin)), height: Math.max(1, Math.round(width * sin + height * cos)) };
};

/** Turns around the center, into the box from `turnedSize`. */
export const turnMatrix = (size: ImageSize, degrees: number): Matrix => {
  const [cos, sin] = cosAndSin(degrees);
  const box = turnedSize(size, degrees);
  return chain(translation(box.width / 2, box.height / 2), [cos, sin, -sin, cos, 0, 0], translation(-size.width / 2, -size.height / 2));
};
