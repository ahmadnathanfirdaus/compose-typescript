/** A place on the screen in px, as getBoundingClientRect() gives it. */
export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** How far something is drawn from where it belongs, measured from its top left corner. */
export interface Shift {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
}
export const NO_SHIFT: Shift = { x: 0, y: 0, scaleX: 1, scaleY: 1 };

export const boundsOf = (element: Element): Bounds => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left, y: top, width, height };
};

export const isSameBounds = (a: Bounds, b: Bounds): boolean =>
  Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;

export const isShifted = (s: Shift): boolean =>
  Math.abs(s.x) >= 0.5 || Math.abs(s.y) >= 0.5 || Math.abs(s.scaleX - 1) >= 0.005 || Math.abs(s.scaleY - 1) >= 0.005;

/** Draws something that belongs at `to` as if it were still at `from`. */
export const shiftBetween = (from: Bounds, to: Bounds): Shift => ({
  x: from.x - to.x,
  y: from.y - to.y,
  scaleX: to.width ? from.width / to.width : 1,
  scaleY: to.height ? from.height / to.height : 1,
});

const lerp = (from: number, to: number, fraction: number): number => from + (to - from) * fraction;

/** What is left of a shift once this part of the way has been covered. */
export const remainingShift = (s: Shift, progress: number): Shift => ({
  x: lerp(s.x, 0, progress), y: lerp(s.y, 0, progress), scaleX: lerp(s.scaleX, 1, progress), scaleY: lerp(s.scaleY, 1, progress),
});

export const applyShift = (b: Bounds, s: Shift): Bounds => ({ x: b.x + s.x, y: b.y + s.y, width: b.width * s.scaleX, height: b.height * s.scaleY });

export const mixBounds = (a: Bounds, b: Bounds, fraction: number): Bounds => ({
  x: lerp(a.x, b.x, fraction), y: lerp(a.y, b.y, fraction), width: lerp(a.width, b.width, fraction), height: lerp(a.height, b.height, fraction),
});

export const intersects = (a: Bounds, b: Bounds): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The part of a box that a picture covers, for the object-fit values that leave room around it. */
export const paintedBounds = (box: Bounds, picture: { width: number; height: number }, fit: string): Bounds => {
  if ((fit !== "contain" && fit !== "scale-down") || !picture.width || !picture.height) return box;
  const scale = Math.min(box.width / picture.width, box.height / picture.height, fit === "scale-down" ? 1 : Infinity);
  const [width, height] = [picture.width * scale, picture.height * scale];
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
};
