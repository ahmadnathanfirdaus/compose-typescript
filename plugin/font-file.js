import { brotliDecompressSync, inflateSync } from "node:zlib";
import { axesOf, widening } from "./font-variations.js";

/** Tables that woff2 names by number, in this order. */
const KNOWN_TABLES = ("cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx " +
  "BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill")
  .match(/.{4}(?: |$)/g).map((name) => name.slice(0, 4));

/** How often letters come up in ordinary text, in languages with Latin letters. */
const FREQUENCIES = { " ": 17, a: 10, e: 9, n: 7, i: 7, t: 6, r: 5, s: 5, o: 5, u: 4, l: 4, d: 4, m: 3, h: 3, k: 2, g: 2, p: 2, c: 2, b: 2, y: 2, f: 1, w: 1, v: 1 };

const tablesOfSfnt = (file) => {
  const tables = {};
  for (let i = 0; i < file.readUInt16BE(4); i++) {
    const at = 12 + i * 16;
    const start = file.readUInt32BE(at + 8);
    tables[file.toString("latin1", at, at + 4)] = file.subarray(start, start + file.readUInt32BE(at + 12));
  }
  return tables;
};

const tablesOfWoff = (file) => {
  const tables = {};
  for (let i = 0; i < file.readUInt16BE(12); i++) {
    const at = 44 + i * 20;
    const [start, packed, size] = [4, 8, 12].map((offset) => file.readUInt32BE(at + offset));
    const data = file.subarray(start, start + packed);
    tables[file.toString("latin1", at, at + 4)] = packed < size ? inflateSync(data) : data;
  }
  return tables;
};

const tablesOfWoff2 = (file) => {
  let at = 48;
  /** Numbers of a varying number of bytes, seven bits in each. */
  const readNumber = () => {
    let value = 0;
    for (;;) {
      const byte = file[at++];
      value = value * 128 + (byte & 127);
      if (byte < 128) return value;
    }
  };
  const directory = [];
  for (let i = 0; i < file.readUInt16BE(12); i++) {
    const flags = file[at++];
    let name = KNOWN_TABLES[flags & 63];
    if ((flags & 63) === 63) {
      name = file.toString("latin1", at, at + 4);
      at += 4;
    }
    const size = readNumber();
    // For these two, version 3 means that the table is as it was; for all others that is version 0.
    const isChanged = name === "glyf" || name === "loca" ? flags >> 6 !== 3 : flags >> 6 !== 0;
    directory.push({ name, isChanged, size: isChanged ? readNumber() : size });
  }
  const data = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20)));
  const tables = {};
  let start = 0;
  for (const { name, isChanged, size } of directory) {
    // A changed hmtx has one byte in front, and the widths come first in a row instead of in pairs.
    tables[name] = Object.assign(data.subarray(start, start + size), { isChanged });
    start += size;
  }
  return tables;
};

const readTables = (file) => {
  const kind = file.toString("latin1", 0, 4);
  if (kind === "wOF2") {
    if (file.toString("latin1", 4, 8) === "ttcf") throw new Error("it holds several fonts");
    return tablesOfWoff2(file);
  }
  if (kind === "wOFF") return tablesOfWoff(file);
  if (kind === "OTTO" || kind === "true" || kind === "\0\x01\0\0") return tablesOfSfnt(file);
  throw new Error("it is not a woff2, woff, ttf, or otf file");
};

/** Number of the picture for a letter, 0 when the font does not have it. */
const glyphFinder = (cmap) => {
  const offsets = Array.from({ length: cmap.readUInt16BE(2) }, (_, i) => cmap.readUInt32BE(8 + i * 8));
  const byFormat = (format) => offsets.find((offset) => cmap.readUInt16BE(offset) === format);
  const segments = byFormat(4);
  if (segments !== undefined) {
    const length = cmap.readUInt16BE(segments + 6);
    return (code) => {
      for (let i = 0; i < length; i += 2) {
        const end = segments + 14 + i;
        if (cmap.readUInt16BE(end) < code) continue;
        const [start, delta, range] = [1, 2, 3].map((n) => end + 2 + length * n);
        const first = cmap.readUInt16BE(start);
        if (first > code) return 0;
        const offset = cmap.readUInt16BE(range);
        const glyph = offset ? cmap.readUInt16BE(range + offset + (code - first) * 2) : code;
        return glyph && (glyph + cmap.readUInt16BE(delta)) & 0xffff;
      }
      return 0;
    };
  }
  const groups = byFormat(12);
  return (code) => {
    for (let i = 0; groups !== undefined && i < cmap.readUInt32BE(groups + 12); i++) {
      const [first, last, glyph] = [0, 4, 8].map((n) => cmap.readUInt32BE(groups + 16 + i * 12 + n));
      if (first <= code && code <= last) return glyph + code - first;
    }
    return 0;
  };
};

/** `change` is how much a glyph differs from the width in the table. */
const averageWidth = ({ cmap, hhea, hmtx }, change = () => 0) => {
  if (!cmap || !hmtx) return undefined;
  const glyphOf = glyphFinder(cmap);
  const count = hhea.readUInt16BE(34);
  const widthOf = (glyph) => {
    const i = Math.min(glyph, count - 1);
    return hmtx.readUInt16BE(hmtx.isChanged ? 1 + i * 2 : i * 4);
  };
  let [width, total] = [0, 0];
  for (const [letter, frequency] of Object.entries(FREQUENCIES)) {
    const glyph = glyphOf(letter.charCodeAt(0));
    // Files with only part of the letters, such as Greek, say nothing about this.
    if (!glyph) return undefined;
    width += (widthOf(glyph) + change(glyph)) * frequency;
    total += frequency;
  }
  return Math.round((width / total) * 100) / 100;
};

/** What a stand-in needs to take the same room as this font, and what @font-face needs to know. */
export const readFontFile = (file) => {
  const tables = readTables(file);
  const { head, hhea, fvar, "OS/2": os2 } = tables;
  if (!head || !hhea) throw new Error("it has no sizes in it");
  const flags = os2 ? os2.readUInt16BE(62) : 0;
  // Fonts can ask for the other set of numbers, and then every browser uses those.
  const [ascent, descent, lineGap] = flags & 128 ? [68, 70, 72].map((at) => os2.readInt16BE(at)) : [4, 6, 8].map((at) => hhea.readInt16BE(at));
  const range = axesOf(fvar).find(({ tag }) => tag === "wght");
  const bold = range && widening(tables, 700);
  return {
    weight: range ? `${Math.round(range.min)} ${Math.round(range.max)}` : String(os2 ? os2.readUInt16BE(4) : 400),
    style: flags & 1 ? "italic" : "normal",
    metrics: {
      unitsPerEm: head.readUInt16BE(18), ascent, descent: -descent, lineGap,
      letterWidth: averageWidth(tables, range && widening(tables, 400)), ...(bold && { boldLetterWidth: averageWidth(tables, bold) }),
    },
  };
};
