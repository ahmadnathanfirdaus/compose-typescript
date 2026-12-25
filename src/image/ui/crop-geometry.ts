import { turnedSize } from "../processing/matrix.ts";
import type { ImageRect, ImageSize } from "../types.ts";

export interface Point {
  x: number;
  y: number;
}
export type QuarterTurn = 0 | 90 | 180 | 270;

/** What is cut out, in pixels of the picture after turning it: exactly what processImage() expects. */
export interface Crop {
  rotate: QuarterTurn;
  rect: ImageRect;
}
export interface CropRules {
  /** Size of the upright picture before turning. */
  picture: ImageSize;
  /** Width divided by height, or null for any shape. */
  ratio: number | null;
  /** Shortest side that may be cut out, in pixels of the picture. */
  minSide: number;
}
/** Which side or corner is being moved: -1 is left or top, 1 is right or bottom, 0 stays. */
export interface Handle {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

/** Zooming in further only shows pixels. */
const MAX_ZOOM = 10;

const between = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

export const boundsOf = ({ picture }: CropRules, { rotate }: Pick<Crop, "rotate">): ImageSize => turnedSize(picture, rotate);

/** The largest frame of this shape that fits. */
const largest = ({ width, height }: ImageSize, ratio: number): ImageSize =>
  width / height > ratio ? { width: height * ratio, height } : { width, height: width / ratio };

const centeredOn = (center: Point, { width, height }: ImageSize): ImageRect => ({ x: center.x - width / 2, y: center.y - height / 2, width, height });
const centerOf = (r: ImageRect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

const keepInside = (rect: ImageRect, bounds: ImageSize): ImageRect =>
  ({ ...rect, x: between(rect.x, 0, bounds.width - rect.width), y: between(rect.y, 0, bounds.height - rect.height) });

/** As much of the picture as possible, from the middle. */
export const startCrop = (rules: CropRules, rotate: QuarterTurn = 0): Crop => {
  const bounds = boundsOf(rules, { rotate });
  const size = rules.ratio === null ? bounds : largest(bounds, rules.ratio);
  return { rotate, rect: centeredOn({ x: bounds.width / 2, y: bounds.height / 2 }, size) };
};

/** Moves the frame over the picture, in pixels of the picture. */
export const moveCrop = (rules: CropRules, crop: Crop, by: Point): Crop =>
  ({ ...crop, rect: keepInside({ ...crop.rect, x: crop.rect.x + by.x, y: crop.rect.y + by.y }, boundsOf(rules, crop)) });

/** 1 shows as much as possible. */
export const zoomOf = (rules: CropRules, { rect, rotate }: Crop): number => {
  const most = largest(boundsOf(rules, { rotate }), rect.width / rect.height);
  return most.width / rect.width;
};
export const maxZoomOf = (rules: CropRules, { rect, rotate }: Crop): number => {
  const most = largest(boundsOf(rules, { rotate }), rect.width / rect.height);
  return Math.max(1, Math.min(MAX_ZOOM, Math.min(most.width, most.height) / rules.minSide));
};

/** Zooms so that the point `at` of the picture stays under the finger or mouse. Defaults to the middle of the frame. */
export const zoomCrop = (rules: CropRules, crop: Crop, factor: number, at: Point = centerOf(crop.rect)): Crop => {
  const { rect } = crop;
  const zoom = zoomOf(rules, crop);
  const by = between(zoom * factor, 1, maxZoomOf(rules, crop)) / zoom;
  if (by === 1) return crop;
  const next = { x: at.x - (at.x - rect.x) / by, y: at.y - (at.y - rect.y) / by, width: rect.width / by, height: rect.height / by };
  return { ...crop, rect: keepInside(next, boundsOf(rules, crop)) };
};

/** Moves one side or corner; the opposite one stays where it is. Only for frames of any shape. */
export const resizeCrop = (rules: CropRules, crop: Crop, handle: Handle, by: Point): Crop => {
  const { rect } = crop;
  const bounds = boundsOf(rules, crop);
  const along = (side: -1 | 0 | 1, start: number, length: number, delta: number, limit: number): [number, number] => {
    const least = Math.min(rules.minSide, limit);
    const end = start + length;
    if (side < 0) {
      const from = between(start + delta, 0, end - least);
      return [from, end - from];
    }
    return side > 0 ? [start, between(end + delta, start + least, limit) - start] : [start, length];
  };
  const [x, width] = along(handle.x, rect.x, rect.width, by.x, bounds.width);
  const [y, height] = along(handle.y, rect.y, rect.height, by.y, bounds.height);
  return { ...crop, rect: { x, y, width, height } };
};

/** Turns the picture under the frame. The same spot stays in the middle, as far as the new shape allows. */
export const turnCrop = (rules: CropRules, crop: Crop, direction: 1 | -1): Crop => {
  const before = boundsOf(rules, crop);
  const rotate = ((crop.rotate + direction * 90 + 360) % 360) as QuarterTurn;
  const after = boundsOf(rules, { rotate });
  const old = centerOf(crop.rect);
  const center = direction > 0 ? { x: before.height - old.y, y: old.x } : { x: old.y, y: before.width - old.x };
  // A fixed shape keeps its frame, a free one turns along with the picture.
  const most = largest(after, rules.ratio ?? crop.rect.height / crop.rect.width);
  const zoom = Math.min(zoomOf(rules, crop), maxZoomOf(rules, { rotate, rect: centeredOn(center, most) }));
  return { rotate, rect: keepInside(centeredOn(center, { width: most.width / zoom, height: most.height / zoom }), after) };
};

/** How the picture lies in a part of the page: `scale` is px on the page per pixel of the picture. */
export interface CropView {
  scale: number;
  /** Where the top left corner of the turned picture is. */
  left: number;
  top: number;
}
/** Puts the frame in the middle, as large as `padding` allows. */
export const fitView = (rect: ImageRect, area: ImageSize, padding: number): CropView => {
  const scale = Math.max(0.0001, Math.min((area.width - padding * 2) / rect.width, (area.height - padding * 2) / rect.height));
  return {
    scale,
    left: (area.width - rect.width * scale) / 2 - rect.x * scale,
    top: (area.height - rect.height * scale) / 2 - rect.y * scale,
  };
};

/** CSS for an `<img>` of `base` size whose top left corner is the origin. Written from the last step to the first. */
export const pictureTransform = ({ rotate }: Crop, { scale, left, top }: CropView, picture: ImageSize, base: ImageSize): string => {
  // Turning around the corner moves the picture out of view; this brings it back.
  const [x, y] = { 0: [0, 0], 90: [base.height, 0], 180: [base.width, base.height], 270: [0, base.width] }[rotate];
  return `translate(${left}px,${top}px) scale(${(scale * picture.width) / base.width}) translate(${x}px,${y}px) rotate(${rotate}deg)`;
};
