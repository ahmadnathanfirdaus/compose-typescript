import type { ImageInfo, Orientation } from "../types";
import { asciiAt, asciiBytes, joinBytes, viewOf } from "./bytes";
import { orientationTiff, readPrefixedExif, xmpHasLocation } from "./exif";
import type { FileReaderWindow } from "./file-reader";

const SIGNATURE_LENGTH = 8;
/** Metadata chunks larger than this are not worth loading just to look for coordinates. */
const MAX_METADATA = 4 * 1024 * 1024;

export const readPng = async (file: FileReaderWindow): Promise<Omit<ImageInfo, "type"> | null> => {
  const header = await file.read(SIGNATURE_LENGTH, 21);
  if (asciiAt(header, 4, 4) !== "IHDR") return null;
  const view = viewOf(header);
  const colorType = header[17];
  const info = {
    width: view.getUint32(8), height: view.getUint32(12), orientation: 1 as Orientation,
    animated: false, hasLocation: false, hasAlpha: colorType === 4 || colorType === 6,
  };
  try {
    for (let offset = SIGNATURE_LENGTH; ;) {
      const chunk = await file.read(offset, 8);
      const length = viewOf(chunk).getUint32(0);
      const name = asciiAt(chunk, 4, 4);
      if (name === "IEND") break;
      if (name === "tRNS") info.hasAlpha = true;
      if (name === "acTL") info.animated = viewOf(await file.read(offset + 8, 4)).getUint32(0) > 1;
      if ((name === "eXIf" || name === "iTXt") && length <= MAX_METADATA) {
        const content = await file.read(offset + 8, length);
        if (name === "iTXt") info.hasLocation ||= xmpHasLocation(content);
        else {
          const exif = readPrefixedExif(content);
          info.orientation = exif.orientation;
          info.hasLocation ||= exif.hasLocation;
        }
      }
      offset += 12 + length;
    }
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
  if (info.orientation >= 5) [info.width, info.height] = [info.height, info.width];
  return info;
};

/** Optional chunks that change how the picture looks. All others are dropped, also ones we do not know. */
const KEPT = new Set([
  "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "cICP", "mDCV", "cLLI", "sBIT", "bKGD", "hIST", "sPLT", "pHYs", "acTL", "fcTL", "fdAT",
]);
/** An uppercase first letter marks chunks a decoder cannot do without. */
const isCritical = (name: string) => /^[A-Z]/.test(name);

const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const createChunk = (name: string, content: Uint8Array): Uint8Array => {
  const chunk = joinBytes([new Uint8Array(4), asciiBytes(name), content, new Uint8Array(4)]);
  viewOf(chunk).setUint32(0, content.length);
  viewOf(chunk).setUint32(chunk.length - 4, crc32(chunk.subarray(4, -4)));
  return chunk;
};

export const stripPng = (bytes: Uint8Array, keepOrientation: boolean): Uint8Array[] => {
  const view = viewOf(bytes);
  const parts = [bytes.subarray(0, SIGNATURE_LENGTH)];
  let end: Uint8Array | null = null;
  let orientation: Orientation = 1;
  for (let offset = SIGNATURE_LENGTH; offset + 12 <= bytes.length && !end;) {
    const length = view.getUint32(offset);
    const name = asciiAt(bytes, offset + 4, 4);
    const chunk = bytes.subarray(offset, offset + 12 + length);
    if (name === "IEND") end = chunk;
    else if (name === "eXIf") orientation = readPrefixedExif(chunk.subarray(8, -4)).orientation;
    else if (isCritical(name) || KEPT.has(name)) parts.push(chunk);
    offset += 12 + length;
  }
  // Allowed anywhere before the end, and there it cannot come between chunks that belong together.
  if (keepOrientation && orientation > 1) parts.push(createChunk("eXIf", orientationTiff(orientation)));
  if (end) parts.push(end);
  return parts;
};
