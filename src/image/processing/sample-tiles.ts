import type { ImageRect, ImageSize } from "../types";

/** Multiples of 16 line up with the blocks that JPEG and WebP compress separately. */
const TILE = 256;
const PER_SIDE = 3;

export interface SampleTile {
  /** Part of the output this tile shows. */
  from: ImageRect;
  /** Where it goes on the sample. */
  x: number;
  y: number;
}
export interface SampleSheet extends ImageSize {
  tiles: SampleTile[];
}

/** Below this many pixels, encoding the whole result is quick and gives the exact size. */
export const SMALL_OUTPUT_PIXELS = 600_000;

const spread = (length: number): { size: number; at: number[] } => {
  const count = Math.min(PER_SIDE, Math.max(1, Math.floor(length / TILE)));
  const size = Math.min(TILE, length);
  return { size, at: Array.from({ length: count }, (_, i) => Math.round(((length - size) * (i + 0.5)) / count)) };
};

/**
 * Pieces from all over the picture at their final scale, side by side.
 * A shrunk copy would not do: it packs more detail into each pixel than the real result.
 */
export const sampleTiles = ({ width, height }: ImageSize): SampleSheet => {
  const [columns, rows] = [spread(width), spread(height)];
  const tiles = rows.at.flatMap((top, row) => columns.at.map((left, column) => ({
    from: { x: left, y: top, width: columns.size, height: rows.size }, x: column * columns.size, y: row * rows.size,
  })));
  return { width: columns.at.length * columns.size, height: rows.at.length * rows.size, tiles };
};

/** Headers and tables, which do not grow with the picture. */
const OVERHEAD: Partial<Record<string, number>> = { jpeg: 620, avif: 300 };

export const scaleSample = (sampleBytes: number, type: string, sample: ImageSize, output: ImageSize): number => {
  const overhead = Math.min(OVERHEAD[type] ?? 60, sampleBytes);
  return Math.round(overhead + ((sampleBytes - overhead) * output.width * output.height) / (sample.width * sample.height));
};
