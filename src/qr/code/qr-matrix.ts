import { encodeQR, _BYTES as CODEWORDS, _ECC_BLOCKS as BLOCKS, _WORDS_PER_BLOCK as CHECK_WORDS } from "qr";

/** How much of a code may be missing or dirty: about 7, 15, 25, and 30%. */
export type ErrorCorrection = "low" | "medium" | "quartile" | "high";

export interface QrMatrix {
  /** Squares along one side, without the quiet zone. */
  size: number;
  isDark(x: number, y: number): boolean;
  /** Width in squares of the empty place in the middle, for a picture. 0 without one. */
  hole: number;
}
const LAST_VERSION = 40;
const sizeOf = (version: number) => 17 + 4 * version;

/** The empty place, as wide as the picture and lying on whole squares. */
const holeOf = (size: number, share: number): number => {
  const width = Math.max(1, Math.round(size * share));
  // The sides of a code are odd, so only an odd number lies in the middle.
  return width % 2 ? width : width - 1;
};

/**
 * Whether the error correction makes up for the empty place, with as much again left for dirt and bad light. A codeword is 2 squares
 * wide and 4 high, and the ones at the border of the place are lost too.
 */
const canMiss = (hole: number, version: number, level: ErrorCorrection): boolean => {
  const lost = (hole / 2 + 1) * (hole / 4 + 1);
  const repairable = BLOCKS[level][version - 1] * Math.floor(CHECK_WORDS[level][version - 1] / 2);
  return lost <= repairable / 2 && repairable < CODEWORDS[version - 1];
};

export class QrTextTooLong extends RangeError {
  constructor(text: string, level: ErrorCorrection) {
    super(`This text has ${text.length} characters, which is too much for a QR code with the error correction "${level}". Make it shorter, for example with a link to a page, or check it before with fitsQrCode().`);
    this.name = "QrTextTooLong";
  }
}

const encode = (text: string, level: ErrorCorrection, version?: number): boolean[][] | null => {
  try {
    // The library insists on a border. It is cut off again, because QrCode draws its own.
    return encodeQR(text, "raw", { ecc: level, border: 1, version });
  } catch {
    return null;
  }
};

/** @param pictureShare Width of the picture in the middle, as a part of the width of the code. 0 without one. */
export const createQrMatrix = (text: string, level: ErrorCorrection, pictureShare = 0): QrMatrix => {
  let rows = encode(text, level);
  if (rows && pictureShare) {
    let version = (rows.length - 2 - 17) / 4;
    while (version < LAST_VERSION && !canMiss(holeOf(sizeOf(version), pictureShare), version, level)) version++;
    rows = encode(text, level, version);
  }
  if (!rows) throw new QrTextTooLong(text, level);
  const size = rows.length - 2;
  const hole = pictureShare ? holeOf(size, pictureShare) : 0;
  const from = (size - hole) / 2;
  const isInHole = (at: number) => at >= from && at < from + hole;
  return { size, hole, isDark: (x, y) => rows[y + 1]?.[x + 1] === true && !(isInHole(x) && isInHole(y)) };
};

/** Whether QrCode can show this text. For text that people type. */
export const fitsQrCode = (text: string, errorCorrection: ErrorCorrection = "medium"): boolean => encode(text, errorCorrection) !== null;
