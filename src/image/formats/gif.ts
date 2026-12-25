import type { ImageInfo } from "../types";
import { asciiAt, viewOf } from "./bytes";
import type { FileReaderWindow } from "./file-reader";

const IMAGE = 0x2c;
const EXTENSION = 0x21;
const GRAPHIC_CONTROL = 0xf9;
const COMMENT = 0xfe;
const APPLICATION = 0xff;

/** Bytes taken by the color table that a flags byte announces. */
const colorTableLength = (flags: number) => (flags & 0x80 ? 3 << ((flags & 7) + 1) : 0);

export const readGif = async (file: FileReaderWindow): Promise<Omit<ImageInfo, "type"> | null> => {
  const header = await file.read(6, 7);
  const view = viewOf(header);
  const info = {
    width: view.getUint16(0, true), height: view.getUint16(2, true), orientation: 1 as const,
    animated: false, hasLocation: false, hasAlpha: false,
  };
  const skipBlocks = async (offset: number): Promise<number> => {
    for (;;) {
      const [length] = await file.read(offset, 1);
      offset += 1 + length;
      if (!length) return offset;
    }
  };
  try {
    let frames = 0;
    for (let offset = 13 + colorTableLength(header[4]); ;) {
      const [kind] = await file.read(offset, 1);
      if (kind === EXTENSION) {
        const [label, , flags] = await file.read(offset + 1, 3);
        if (label === GRAPHIC_CONTROL && flags & 1) info.hasAlpha = true;
        offset = await skipBlocks(offset + 2);
      } else if (kind === IMAGE) {
        // There is no frame count. A second frame is what makes it move.
        if (++frames === 2) {
          info.animated = true;
          break;
        }
        const flags = (await file.read(offset + 9, 1))[0];
        offset = await skipBlocks(offset + 11 + colorTableLength(flags));
      } else break;
    }
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
  return info;
};

/** Loop count and color profile. Other application blocks hold XMP and the like. */
const KEPT_APPLICATIONS = new Set(["NETSCAPE2.0", "ANIMEXTS1.0", "ICCRGBG1012"]);

export const stripGif = (bytes: Uint8Array): Uint8Array[] => {
  let offset = 13 + colorTableLength(bytes[10] ?? 0);
  const parts = [bytes.subarray(0, offset)];
  const blocksEnd = (at: number): number => {
    while (at < bytes.length && bytes[at]) at += 1 + bytes[at];
    return at + 1;
  };
  while (offset < bytes.length) {
    const kind = bytes[offset];
    let end: number;
    let keep = true;
    if (kind === EXTENSION) {
      const label = bytes[offset + 1];
      end = blocksEnd(offset + 2);
      keep = label !== COMMENT && (label !== APPLICATION || KEPT_APPLICATIONS.has(asciiAt(bytes, offset + 3, 11)));
    } else if (kind === IMAGE) end = blocksEnd(offset + 11 + colorTableLength(bytes[offset + 9] ?? 0));
    else break;
    if (keep) parts.push(bytes.subarray(offset, end));
    offset = end;
  }
  parts.push(new Uint8Array([0x3b]));
  return parts;
};
