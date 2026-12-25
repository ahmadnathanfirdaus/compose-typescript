import type { ImageInfo, ProcessImageOptions } from "../types";
import { planImage, type CanvasLimits } from "./plan";

const UNLIMITED: CanvasLimits = { maxPixels: Infinity, maxSide: Infinity, maxSourcePixels: Infinity };

/** A type every browser can show, so `auto` may leave it as it is. */
const isWebType = (type: ImageInfo["type"]) => type !== "heic" && type !== "avif";

/** Whether the original file is an acceptable answer: no visible change was asked for, and its type is fine. */
export const mayKeepOriginal = (info: ImageInfo, options: ProcessImageOptions): boolean => {
  const { format = "keep" } = options;
  // Sizes are known here, but not the canvas limits: those must not force a change on their own.
  const { changes } = planImage(info, 1, options, UNLIMITED);
  if (changes.length || (options.background && info.hasAlpha)) return false;
  return format === "keep" || format === info.type || (format === "auto" && isWebType(info.type));
};

/**
 * - animated: canvas would only keep the first frame, so the file passes through
 * - strip:    nothing about the pixels has to change
 * - render:   the pixels are decoded, drawn, and encoded again
 */
export type WorkKind = "animated" | "strip" | "render";

export const workKind = (info: ImageInfo, bytes: number, options: ProcessImageOptions): WorkKind => {
  if (info.animated) return "animated";
  if (!mayKeepOriginal(info, options)) return "render";
  if (options.quality !== undefined) return "render";
  if (options.targetBytes !== undefined) return bytes <= options.targetBytes ? "strip" : "render";
  return options.format === "auto" ? "render" : "strip";
};
