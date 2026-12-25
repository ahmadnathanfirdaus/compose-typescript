import type { ImageInfo, Orientation } from "../types";
import { asciiAt, asciiBytes, joinBytes, viewOf } from "./bytes";
import { orientationTiff, readPrefixedExif, xmpHasLocation } from "./exif";
import type { FileReaderWindow } from "./file-reader";

const ANIMATION = 0x02;
const XMP = 0x04;
const EXIF = 0x08;
const ALPHA = 0x10;
const MAX_METADATA = 4 * 1024 * 1024;
/** Chunks are padded to an even length. */
const padded = (length: number) => length + (length % 2);

export const readWebp = async (file: FileReaderWindow): Promise<Omit<ImageInfo, "type"> | null> => {
  const head = await file.read(12, 18);
  const view = viewOf(head);
  const plain = { orientation: 1 as Orientation, animated: false, hasLocation: false };
  const uint24 = (offset: number) => view.getUint16(offset, true) | (head[offset + 2] << 16);
  switch (asciiAt(head, 0, 4)) {
    case "VP8 ":
      if (head[11] !== 0x9d || head[12] !== 0x01 || head[13] !== 0x2a) return null;
      return { ...plain, width: view.getUint16(14, true) & 0x3fff, height: view.getUint16(16, true) & 0x3fff, hasAlpha: false };
    case "VP8L": {
      if (head[8] !== 0x2f) return null;
      const bits = view.getUint32(9, true);
      return { ...plain, width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1, hasAlpha: ((bits >>> 28) & 1) === 1 };
    }
    case "VP8X":
      break;
    default:
      return null;
  }
  const info = { ...plain, width: uint24(12) + 1, height: uint24(15) + 1, hasAlpha: (head[8] & ALPHA) !== 0, animated: (head[8] & ANIMATION) !== 0 };
  if (!(head[8] & (EXIF | XMP))) return info;
  try {
    for (let offset = 12; offset + 8 <= file.size;) {
      const chunk = await file.read(offset, 8);
      const length = viewOf(chunk).getUint32(4, true);
      const name = asciiAt(chunk, 0, 4);
      if ((name === "EXIF" || name === "XMP ") && length <= MAX_METADATA) {
        const content = await file.read(offset + 8, length);
        if (name === "XMP ") info.hasLocation ||= xmpHasLocation(content);
        else {
          const exif = readPrefixedExif(content);
          info.orientation = exif.orientation;
          info.hasLocation ||= exif.hasLocation;
        }
      }
      offset += 8 + padded(length);
    }
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
  if (info.orientation >= 5) [info.width, info.height] = [info.height, info.width];
  return info;
};

const KEPT = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);

export const stripWebp = (bytes: Uint8Array, keepOrientation: boolean): Uint8Array[] => {
  const view = viewOf(bytes);
  const header = bytes.slice(0, 12);
  const parts: Uint8Array[] = [header];
  let extended: Uint8Array | null = null;
  let orientation: Orientation = 1;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const name = asciiAt(bytes, offset, 4);
    const end = offset + 8 + padded(view.getUint32(offset + 4, true));
    if (name === "EXIF") orientation = readPrefixedExif(bytes.subarray(offset + 8, end)).orientation;
    if (name === "VP8X") {
      extended = bytes.slice(offset, end);
      extended[8] &= ~(EXIF | XMP);
      parts.push(extended);
    } else if (KEPT.has(name)) parts.push(bytes.subarray(offset, end));
    offset = end;
  }
  if (keepOrientation && orientation > 1 && extended) {
    extended[8] |= EXIF;
    const tiff = orientationTiff(orientation);
    parts.push(joinBytes([asciiBytes("EXIF"), new Uint8Array([tiff.length, 0, 0, 0]), tiff]));
  }
  viewOf(header).setUint32(4, parts.reduce((sum, part) => sum + part.length, 0) - 8, true);
  return parts;
};
