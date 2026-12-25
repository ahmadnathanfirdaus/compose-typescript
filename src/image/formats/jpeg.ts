import type { ImageInfo, Orientation } from "../types";
import { asciiAt, asciiBytes, joinBytes, viewOf } from "./bytes";
import { EXIF_PREFIX, orientationTiff, readExif, xmpHasLocation } from "./exif";
import type { FileReaderWindow } from "./file-reader";

const APP0 = 0xe0;
const APP1 = 0xe1;
const APP2 = 0xe2;
const APP14 = 0xee;
const START_OF_SCAN = 0xda;
const END_OF_IMAGE = 0xd9;

/** C4, C8 and CC share the range but mean something else. */
const isFrameHeader = (marker: number) => marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
/** Markers without a length or content. */
const isStandalone = (marker: number) => marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8);

export const readJpeg = async (file: FileReaderWindow): Promise<Omit<ImageInfo, "type"> | null> => {
  let size: { width: number; height: number } | null = null;
  let orientation: Orientation | null = null;
  let hasLocation = false;
  try {
    for (let offset = 2; ;) {
      const header = await file.read(offset, 2);
      if (header[0] !== 0xff) break;
      const marker = header[1];
      if (marker === 0xff || isStandalone(marker)) {
        offset += marker === 0xff ? 1 : 2;
        continue;
      }
      if (marker === START_OF_SCAN || marker === END_OF_IMAGE) break;
      const length = viewOf(await file.read(offset + 2, 2)).getUint16(0);
      if (length < 2) break;
      if (marker === APP1) {
        const segment = await file.read(offset + 4, length - 2);
        if (asciiAt(segment, 0, 6) === EXIF_PREFIX) {
          const exif = readExif(segment.subarray(6));
          orientation ??= exif.orientation;
          hasLocation ||= exif.hasLocation;
        } else hasLocation ||= xmpHasLocation(segment);
      }
      if (isFrameHeader(marker) && !size) {
        const frame = viewOf(await file.read(offset + 5, 4));
        size = { width: frame.getUint16(2), height: frame.getUint16(0) };
      }
      offset += 2 + length;
    }
  } catch (error) {
    // A cut-off file still has a size when the frame header came through.
    if (!(error instanceof RangeError)) throw error;
  }
  if (!size) return null;
  orientation ??= 1;
  const shown = orientation >= 5 ? { width: size.height, height: size.width } : size;
  return { ...shown, orientation, animated: false, hasLocation, hasAlpha: false };
};

const orientationSegment = (orientation: Orientation): Uint8Array =>
  joinBytes([new Uint8Array([0xff, APP1, 0, 34]), asciiBytes(EXIF_PREFIX), orientationTiff(orientation)]);

const changesHowItLooks = (segment: Uint8Array): boolean => {
  const marker = segment[1];
  if (marker < APP0) return true; // Tables, frames, and scans.
  if (marker === APP0) return asciiAt(segment, 4, 5) === "JFIF\0"; // JFXX holds a thumbnail instead.
  if (marker === APP2) return asciiAt(segment, 4, 12) === "ICC_PROFILE\0";
  return marker === APP14; // Tells how Adobe stored the colors.
};

/** End of the compressed pixels: the next marker that is neither a stuffed byte nor a restart. */
const endOfScan = (bytes: Uint8Array, start: number): number => {
  for (let at = bytes.indexOf(0xff, start); at !== -1 && at + 1 < bytes.length; at = bytes.indexOf(0xff, at + 1)) {
    const next = bytes[at + 1];
    if (next !== 0 && next !== 0xff && !(next >= 0xd0 && next <= 0xd7)) return at;
  }
  return bytes.length;
};

export const stripJpeg = (bytes: Uint8Array, keepOrientation: boolean): Uint8Array[] => {
  const view = viewOf(bytes);
  const parts = [bytes.subarray(0, 2)];
  let orientationSeen = false;
  let offset = 2;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1];
    if (marker === END_OF_IMAGE) break;
    if (marker === 0xff || isStandalone(marker)) {
      offset += marker === 0xff ? 1 : 2;
      continue;
    }
    const end = Math.min(offset + 2 + Math.max(view.getUint16(offset + 2), 2), bytes.length);
    const segment = bytes.subarray(offset, end);
    if (changesHowItLooks(segment)) parts.push(segment);
    else if (marker === APP1 && !orientationSeen && asciiAt(segment, 4, 6) === EXIF_PREFIX) {
      orientationSeen = true;
      const { orientation } = readExif(segment.subarray(10));
      if (keepOrientation && orientation > 1) parts.push(orientationSegment(orientation));
    }
    offset = end;
    if (marker !== START_OF_SCAN) continue;
    offset = endOfScan(bytes, end);
    parts.push(bytes.subarray(end, offset));
  }
  // Phones append a second picture or a short video after the end, with metadata of its own.
  parts.push(new Uint8Array([0xff, END_OF_IMAGE]));
  return parts;
};
