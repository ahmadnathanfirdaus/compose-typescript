/**
 * Internal: the icons that controls bring along, as paths for SvgIcon on 24 by 24. They were drawn for this package. What is cut out of a
 * shape goes around in the other direction.
 */
const BOX = "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z";
export const BOX_EMPTY = `${BOX}M5 5v14h14V5z`;
export const BOX_CHECKED = `${BOX}M10 17l9-9-1.4-1.4-7.6 7.6-3.6-3.6L5 12z`;
export const BOX_PARTLY = `${BOX}M7 11v2h10v-2z`;
export const RADIO_RING = "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16z";
export const RADIO_DOT = "M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z";
export const DROP_DOWN = "M7 10h10l-5 5z";
export const UP = "M12 8.6l6 6-1.4 1.4-4.6-4.6L7.4 16 6 14.6z";
export const DOWN = "M12 15.4l-6-6L7.4 8l4.6 4.6L16.6 8 18 9.4z";
export const PLUS = "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z";
export const MINUS = "M5 11h14v2H5z";

/** The points of a star with five corners, one after the other. */
const starPoints = (outer: number, inner: number, backwards = false): string => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI * i) / 5;
    const radius = i % 2 ? inner : outer;
    return `${(12 + radius * Math.sin(angle)).toFixed(2)} ${(12.6 - radius * Math.cos(angle)).toFixed(2)}`;
  });
  return `M${(backwards ? points.reverse() : points).join("L")}z`;
};
export const STAR = starPoints(10.5, 4.7);
export const STAR_EMPTY = `${STAR}${starPoints(6.6, 2.95, true)}`;
