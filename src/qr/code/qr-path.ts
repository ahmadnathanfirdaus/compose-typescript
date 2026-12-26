import type { QrMatrix } from "./qr-matrix.ts";

export type QrDots = "square" | "rounded";

/** Of a square. More would leave too little of the ones that stand alone. */
const RADIUS = 0.4;

/** One corner of a run. The line goes around it clockwise and ends this much to the right and further down. */
const corner = (isRound: boolean, dx: number, dy: number): string => (isRound ? `a${RADIUS} ${RADIUS} 0 0 1 ${dx * RADIUS} ${dy * RADIUS}` : "");

/**
 * All dark squares as one path, with one piece for every run in a row. That is short, and has no thin lines between squares, which
 * some screens show between many small shapes.
 */
export const qrPath = ({ size, isDark }: QrMatrix, dots: QrDots, offset: number): string => {
  const pieces: string[] = [];
  const isRounded = dots === "rounded";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!isDark(x, y)) continue;
      const start = x;
      while (isDark(x + 1, y)) x++;
      const width = x - start + 1;
      if (!isRounded) {
        pieces.push(`M${start + offset} ${y + offset}h${width}v1h-${width}z`);
        continue;
      }
      // Round where nothing is next to it. The ends of a run have nothing beside them already.
      const [topLeft, topRight, bottomRight, bottomLeft] = [[start, y - 1], [x, y - 1], [x, y + 1], [start, y + 1]].map(([cx, cy]) => !isDark(cx, cy));
      const cut = (...round: boolean[]) => Math.round((round.filter(Boolean).length * RADIUS) * 100) / 100;
      const [top, right, bottom, left] = [width - cut(topLeft, topRight), 1 - cut(topRight, bottomRight), width - cut(bottomRight, bottomLeft), 1 - cut(bottomLeft, topLeft)];
      pieces.push([
        `M${start + offset + (topLeft ? RADIUS : 0)} ${y + offset}h${fixed(top)}`, corner(topRight, 1, 1), `v${fixed(right)}`, corner(bottomRight, -1, 1),
        `h${fixed(-bottom)}`, corner(bottomLeft, -1, -1), `v${fixed(-left)}`, corner(topLeft, 1, -1), "z",
      ].join(""));
    }
  }
  // .4 means the same as 0.4, and a rounded code has a thousand of them.
  return pieces.join("").replace(/(?<![\d.])0\./g, ".");
};
/** 0.6 and not 0.6000000000000001. */
const fixed = (value: number): number => Math.round(value * 100) / 100;
