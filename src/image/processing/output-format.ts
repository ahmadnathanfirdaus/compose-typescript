import type { EncodableType, ImageInfo, ProcessImageOptions } from "../types";

/** Types to try in order. Browsers that cannot write a type return PNG, so every list ends there. */
export const formatCandidates = (first: EncodableType, transparent: boolean): EncodableType[] => {
  const rest: EncodableType[] = first === "avif" ? ["webp"] : [];
  if (first !== "png") rest.push(...(transparent ? [] : (["jpeg"] as const)), "png");
  return [...new Set([first, ...rest])];
};

/** The type to aim for. GIF and HEIC cannot be written by any browser. */
export const wantedFormat = ({ type, hasAlpha }: Pick<ImageInfo, "type" | "hasAlpha">, format: ProcessImageOptions["format"] = "keep"): EncodableType => {
  if (format === "auto") return "webp";
  if (format !== "keep") return format;
  if (type === "gif") return "png";
  if (type === "heic") return hasAlpha ? "webp" : "jpeg";
  return type;
};
