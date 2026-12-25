import type { ImageType } from "./types";

export const mimeOf = (type: ImageType): string => `image/${type}`;

const EXTENSIONS: Record<ImageType, string[]> = {
  jpeg: ["jpg", "jpeg", "jfif"], png: ["png"], webp: ["webp"], gif: ["gif"], avif: ["avif"], heic: ["heic", "heif"],
};

/** Only changes the extension when it does not fit the type. */
export const fileNameFor = (name: string | undefined, type: ImageType): string => {
  const [, base = "", extension = ""] = /^(.*?)(?:\.([a-z0-9]{1,5}))?$/is.exec(name ?? "") ?? [];
  if (base && EXTENSIONS[type].includes(extension.toLowerCase())) return name!;
  return `${base || "image"}.${EXTENSIONS[type][0]}`;
};
