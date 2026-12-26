import { brotliCompressSync, deflateSync } from "node:zlib";

const u16 = (...values: number[]) => Buffer.concat(values.map((v) => { const b = Buffer.alloc(2); b.writeUInt16BE(v & 0xffff); return b; }));
const u32 = (...values: number[]) => Buffer.concat(values.map((v) => { const b = Buffer.alloc(4); b.writeUInt32BE(v >>> 0); return b; }));
const f16 = (v: number) => u16(Math.round(v * 16384));

export interface MadeFont {
  /** Width of every letter, of 1000 units. */
  width: number;
  /** Letters it has, one run. Default: the ASCII ones */
  letters?: [first: number, last: number];
  weight?: number;
  isItalic?: boolean;
  /** Makes it variable from 100 to 900, and this much wider at 900. */
  widerAtMost?: number;
}
type Tables = Record<string, Buffer>;

/** The tables that the plugin reads, without any drawings. */
const tables = ({ width, letters: [first, last] = [32, 126], weight = 400, isItalic, widerAtMost }: MadeFont): Tables => {
  const glyphs = last - first + 2;
  const head = Buffer.alloc(54);
  head.writeUInt16BE(1000, 18);
  const hhea = Buffer.alloc(36);
  [[900, 4], [-250, 6], [50, 8], [glyphs, 34]].forEach(([v, at]) => hhea.writeInt16BE(v, at));
  const os2 = Buffer.alloc(96);
  os2.writeUInt16BE(weight, 4);
  os2.writeUInt16BE(isItalic ? 1 : 64, 62);
  const segments = Buffer.concat([u16(4, 4, 0, 0, 0), u16(last, 0xffff), u16(0), u16(first, 0xffff), u16(1 - first, 1), u16(0, 0)]);
  segments.writeUInt16BE(4, 6); // two segments
  segments.writeUInt16BE(4, 0);
  const cmap4 = Buffer.concat([u16(4, 0, 0, 4, 0, 0, 0), segments.subarray(10)]);
  const made: Tables = {
    cmap: Buffer.concat([u16(0, 1, 3, 1), u32(12), cmap4]), head, hhea,
    hmtx: Buffer.concat(Array.from({ length: glyphs }, () => u16(width, 0))), "OS/2": os2,
  };
  if (widerAtMost === undefined) return made;
  const axis = Buffer.concat([Buffer.from("wght"), u32(100 * 65536, 400 * 65536, 900 * 65536), u16(0, 0)]);
  const regions = Buffer.concat([u16(1, 1), f16(0), f16(1), f16(1)]);
  const data = Buffer.concat([u16(glyphs, 1, 1, 0), ...Array.from({ length: glyphs }, () => u16(widerAtMost))]);
  return {
    ...made, fvar: Buffer.concat([u16(1, 0, 16, 2, 1, 20, 0, 0), axis]),
    HVAR: Buffer.concat([u16(1, 0), u32(20, 0, 0, 0), u16(1), u32(12), u16(1), u32(12 + regions.length), regions, data]),
  };
};

export const makeTtf = (font: MadeFont): Buffer => {
  const all = Object.entries(tables(font));
  let at = 12 + all.length * 16;
  const directory = all.map(([name, data]) => {
    const entry = Buffer.concat([Buffer.from(name), u32(0, at, data.length)]);
    at += data.length;
    return entry;
  });
  return Buffer.concat([u32(0x10000), u16(all.length, 0, 0, 0), ...directory, ...all.map(([, data]) => data)]);
};

export const makeWoff = (font: MadeFont): Buffer => {
  const all = Object.entries(tables(font)).map(([name, data]) => ({ name, data, packed: deflateSync(data) }));
  let at = 44 + all.length * 20;
  const directory = all.map(({ name, data, packed }) => {
    const body = packed.length < data.length ? packed : data;
    const entry = Buffer.concat([Buffer.from(name), u32(at, body.length, data.length, 0)]);
    at += body.length;
    return { entry, body };
  });
  return Buffer.concat([Buffer.from("wOFF"), Buffer.alloc(8), u16(all.length), Buffer.alloc(30), ...directory.map((d) => d.entry), ...directory.map((d) => d.body)]);
};

const NUMBERS: Record<string, number> = { cmap: 0, head: 1, hhea: 2, hmtx: 3, "OS/2": 6, fvar: 47 };
const varied = (n: number) => { const bytes = [n & 127]; for (let rest = n >> 7; rest; rest >>= 7) bytes.unshift((rest & 127) | 128); return Buffer.from(bytes); };

/** Tools leave out part of hmtx when it can be worked out. `isShort` does the same. */
export const makeWoff2 = (font: MadeFont, isShort = true): Buffer => {
  const entries = Object.entries(tables(font)).map(([name, data]) => {
    const own = isShort && name === "hmtx" ? Buffer.concat([Buffer.from([3]), ...Array.from({ length: data.length / 4 }, (_, i) => data.subarray(i * 4, i * 4 + 2))]) : data;
    const number = NUMBERS[name] ?? 63;
    return { own, entry: Buffer.concat([Buffer.from([number | (own === data ? 0 : 64)]), ...(number === 63 ? [Buffer.from(name)] : []), varied(data.length), ...(own === data ? [] : [varied(own.length)])]) };
  });
  const packed = brotliCompressSync(Buffer.concat(entries.map((e) => e.own)));
  return Buffer.concat([Buffer.from("wOF2"), u32(0x10000, 0), u16(entries.length, 0), u32(0, packed.length), Buffer.alloc(24), ...entries.map((e) => e.entry), packed]);
};
