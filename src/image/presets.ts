import type { ProcessImageOptions } from "./types";

const within = (side: number) => ({ maxWidth: side, maxHeight: side });

/** Choices for "how large should this photo be sent". Pass one to `processImage`. */
export const IMAGE_PRESETS = {
  /** Untouched pixels, only without private metadata. */
  original: {},
  /** Sharp on any screen, and enough to zoom in. */
  high: { resize: within(2560), format: "auto", quality: 0.85 },
  /** Fills a phone or laptop screen. */
  medium: { resize: within(1600), format: "auto", quality: 0.78 },
  /** For chats and slow connections. */
  small: { resize: within(1024), format: "auto", quality: 0.7 },
} as const satisfies Record<string, ProcessImageOptions>;

export type ImagePresetName = keyof typeof IMAGE_PRESETS;
