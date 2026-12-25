import { asciiAt, viewOf } from "./formats/bytes";
import { createFileWindow, type FileReaderWindow } from "./formats/file-reader";
import { readGif } from "./formats/gif";
import { heifTypeOf, readHeif } from "./formats/heif";
import { readJpeg } from "./formats/jpeg";
import { readPng } from "./formats/png";
import { readWebp } from "./formats/webp";
import type { ImageInfo, ImageType } from "./types";

type Read = (file: FileReaderWindow) => Promise<Omit<ImageInfo, "type"> | null>;

const READERS: Record<ImageType, Read> = { jpeg: readJpeg, png: readPng, webp: readWebp, gif: readGif, avif: readHeif, heic: readHeif };

/** `head` needs the first 12 bytes, and more to recognize every AVIF and HEIC. */
export const detectImageType = (head: Uint8Array): ImageType | null => {
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "jpeg";
  if (asciiAt(head, 0, 8) === "\x89PNG\r\n\x1a\n") return "png";
  if (/^GIF8[79]a$/.test(asciiAt(head, 0, 6))) return "gif";
  if (asciiAt(head, 0, 4) === "RIFF" && asciiAt(head, 8, 4) === "WEBP") return "webp";
  if (asciiAt(head, 4, 4) === "ftyp") return heifTypeOf(head.subarray(0, viewOf(head).getUint32(0)));
  return null;
};

/**
 * Size, type, and a few properties of a picture, from the start of the file only.
 * null when it is not a picture we know, or when it is too damaged to have a size.
 */
export const readImageInfo = async (file: Blob): Promise<ImageInfo | null> => {
  if (file.size < 16) return null;
  const window = createFileWindow(file);
  try {
    const type = detectImageType(await window.read(0, Math.min(file.size, 256)));
    const found = type && (await READERS[type](window));
    return found && found.width > 0 && found.height > 0 ? { type, ...found } : null;
  } catch (error) {
    // Reading past the end means the file is cut off.
    if (error instanceof RangeError) return null;
    throw error;
  }
};
