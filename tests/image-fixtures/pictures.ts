import { deflateSync } from "node:zlib";
import type { Orientation } from "../../src/image/types";

export const bytes = (...parts: (number | string | Uint8Array | number[])[]): Uint8Array<ArrayBuffer> =>
  new Uint8Array(parts.flatMap((part) =>
    typeof part === "number" ? [part] : typeof part === "string" ? [...part].map((char) => char.charCodeAt(0)) : [...part]));
export const u16 = (value: number) => [value >> 8, value & 255];
export const u32 = (value: number) => [value >>> 24, (value >> 16) & 255, (value >> 8) & 255, value & 255];
const le32 = (value: number) => u32(value).reverse();
const le24 = (value: number) => le32(value).slice(0, 3);

/** A color per pixel: red, green, blue. Bytes stay below 255, so a JPEG scan needs no escaping. */
export type Pixels = [number, number, number][];

interface ExifOptions {
  orientation?: Orientation;
  gps?: boolean;
  camera?: string;
  little?: boolean;
}

export const GPS_MARK = "SECRETGPS";
export const CAMERA = "SecretPhone";

export const tiff = ({ orientation = 1, gps = false, camera, little = false }: ExifOptions): Uint8Array<ArrayBuffer> => {
  const n16 = (value: number) => (little ? u16(value).reverse() : u16(value));
  const n32 = (value: number) => (little ? le32(value) : u32(value));
  const entries: number[][] = [];
  const count = 1 + (camera ? 1 : 0) + (gps ? 1 : 0);
  const after = 8 + 2 + count * 12 + 4;
  const text = camera ? [...bytes(camera, 0)] : [];
  if (camera) entries.push([...n16(0x010f), ...n16(2), ...n32(text.length), ...n32(after)]);
  entries.push([...n16(0x0112), ...n16(3), ...n32(1), ...n16(orientation), 0, 0]);
  if (gps) entries.push([...n16(0x8825), ...n16(4), ...n32(1), ...n32(after + text.length)]);
  const gpsDirectory = gps ? [...n16(2), ...n16(0), ...n16(1), ...n32(4), 2, 3, 0, 0, ...n16(2), ...n16(5), ...n32(3), ...n32(0), ...bytes(GPS_MARK)] : [];
  return bytes(little ? "II" : "MM", n16(42), n32(8), n16(count), entries.flat(), n32(0), text, gpsDirectory);
};

export const XMP_WITH_GPS = `<x:xmpmeta exif:GPSLatitude="6,12.5S" by="${CAMERA}"/>`;

const segment = (marker: number, ...content: Parameters<typeof bytes>) => {
  const body = bytes(...content);
  return bytes(0xff, marker, u16(body.length + 2), body);
};

interface JpegOptions extends ExifOptions {
  width: number;
  height: number;
  pixels?: Pixels;
  exif?: boolean;
  /** Extra segments before the frame header. */
  extra?: Uint8Array[];
  icc?: boolean;
  trailer?: Uint8Array;
}

/** Real structure, but the scan holds plain pixels that only the test backend understands. */
export const jpeg = ({ width, height, pixels = [], exif = true, extra = [], icc = false, trailer = bytes(), ...metadata }: JpegOptions): File =>
  new File([
    bytes(0xff, 0xd8), segment(0xe0, "JFIF\0", 1, 1, 0, 0, 1, 0, 1, 0, 0),
    ...(exif ? [segment(0xe1, "Exif\0\0", tiff(metadata))] : []),
    ...(icc ? [segment(0xe2, "ICC_PROFILE\0", 1, 1, "Display P3")] : []),
    ...(extra as Uint8Array<ArrayBuffer>[]),
    segment(0xdb, 0, new Uint8Array(64).fill(1)),
    segment(0xc0, 8, u16(height), u16(width), 1, 1, 0x11, 0),
    segment(0xda, 1, 1, 0, 0, 63, 0), bytes(pixels.flat()), bytes(0xff, 0xd9), trailer as Uint8Array<ArrayBuffer>,
  ], "IMG_0001.JPG", { type: "image/jpeg", lastModified: 1000 });

export const jpegSegment = segment;

export const pngChunk = (name: string, ...content: Parameters<typeof bytes>) => {
  const body = bytes(...content);
  return bytes(u32(body.length), name, body, 0, 0, 0, 0);
};

export const png = ({ width, height, colorType = 6, chunks = [], after = [], pixels }: {
  width: number; height: number; colorType?: number; chunks?: Uint8Array[]; after?: Uint8Array[]; pixels?: number[];
}): File => {
  const rows = pixels ? Array.from({ length: height }, (_, y) => [0, ...pixels.slice(y * width * 4, (y + 1) * width * 4)]).flat() : [0];
  return new File([
    bytes(0x89, "PNG\r\n\x1a\n"), pngChunk("IHDR", u32(width), u32(height), 8, colorType, 0, 0, 0),
    ...(chunks as Uint8Array<ArrayBuffer>[]), pngChunk("IDAT", new Uint8Array(deflateSync(new Uint8Array(rows)))), ...(after as Uint8Array<ArrayBuffer>[]), pngChunk("IEND"),
  ], "shot.png", { type: "image/png" });
};

export const webpChunk = (name: string, ...content: Parameters<typeof bytes>) => {
  const body = bytes(...content);
  return bytes(name, le32(body.length), body, body.length % 2 ? [0] : []);
};
export const webp = (...chunks: Uint8Array[]): File => {
  const body = bytes("WEBP", ...chunks);
  return new File([bytes("RIFF", le32(body.length), body)], "sticker.webp", { type: "image/webp" });
};
export const vp8x = (flags: number, width: number, height: number) => webpChunk("VP8X", flags, 0, 0, 0, le24(width - 1), le24(height - 1));
export const vp8 = (width: number, height: number) =>
  webpChunk("VP8 ", 0, 0, 0, 0x9d, 0x01, 0x2a, u16(width).reverse(), u16(height).reverse(), 1, 2, 3);
export const vp8l = (width: number, height: number, alpha: boolean) =>
  webpChunk("VP8L", 0x2f, le32(((width - 1) | ((height - 1) << 14) | (alpha ? 1 << 28 : 0)) >>> 0), 9, 9, 9, 9, 9, 9);

const gifFrame = (transparent: boolean) =>
  bytes(0x21, 0xf9, 4, transparent ? 1 : 0, 10, 0, 0, 0, 0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x4c, 1, 0);
export const gif = ({ width, height, frames = 1, transparent = false, extra = bytes() }: {
  width: number; height: number; frames?: number; transparent?: boolean; extra?: Uint8Array;
}): File => new File([
  bytes("GIF89a", u16(width).reverse(), u16(height).reverse(), 0x80, 0, 0, 1, 2, 3, 4, 5, 6),
  bytes(0x21, 0xff, 11, "NETSCAPE2.0", 3, 1, 0, 0, 0), extra as Uint8Array<ArrayBuffer>,
  ...Array.from({ length: frames }, () => gifFrame(transparent)), bytes(0x3b),
], "wave.gif", { type: "image/gif" });

const box = (type: string, ...content: Parameters<typeof bytes>) => {
  const body = bytes(...content);
  return bytes(u32(body.length + 8), type, body);
};

interface HeifOptions extends ExifOptions {
  brand?: string;
  compatible?: string[];
  /** Stored size. */
  width: number;
  height: number;
  /** Counterclockwise quarter turns. */
  turns?: number;
  mirror?: 0 | 1;
  alpha?: boolean;
  /** Keep the metadata inside `meta` instead of at the end of the file. */
  inline?: boolean;
}

export const heif = ({ brand = "heic", compatible = ["mif1", "heic"], width, height, turns, mirror, alpha = false, inline = false, ...metadata }: HeifOptions): File => {
  const exif = bytes(u32(6), "Exif\0\0", tiff(metadata));
  const xmp = bytes(XMP_WITH_GPS);
  const pixels = bytes("PIXELS");
  const fileType = box("ftyp", brand, 0, 0, 0, 0, ...compatible);
  const infe = (id: number, type: string) => box("infe", 2, 0, 0, 0, u16(id), 0, 0, type, 0);
  const properties = [
    box("ispe", 0, 0, 0, 0, u32(width), u32(height)),
    ...(turns === undefined ? [] : [box("irot", turns)]),
    ...(mirror === undefined ? [] : [box("imir", mirror)]),
  ];
  const auxiliary = alpha ? [box("auxC", 0, 0, 0, 0, "urn:mpeg:mpegB:cicp:systems:auxiliary:alpha", 0)] : [];
  // A thumbnail of another size comes first, so picking the wrong item shows.
  const ipco = box("ipco", box("ispe", 0, 0, 0, 0, u32(160), u32(120)), ...properties, ...auxiliary);
  const ipma = box("ipma", 0, 0, 0, 0, u32(2), u16(9), 1, 1, u16(1), properties.length, properties.map((_, i) => 0x80 | (i + 2)));
  const build = (dataAt: number, inlineAt: number) => {
    const items = [
      { id: 1, method: 0, offset: dataAt, length: pixels.length },
      { id: 2, method: inline ? 1 : 0, offset: inline ? inlineAt : dataAt + pixels.length, length: exif.length },
      { id: 3, method: 0, offset: dataAt + pixels.length + (inline ? 0 : exif.length), length: xmp.length },
    ];
    return box("meta", 0, 0, 0, 0, box("hdlr", 0, 0, 0, 0, 0, 0, 0, 0, "pict"), box("pitm", 0, 0, 0, 0, u16(1)),
      box("iinf", 0, 0, 0, 0, u16(3), infe(1, "hvc1"), infe(2, "Exif"), infe(3, "mime")),
      box("iloc", 1, 0, 0, 0, 0x44, 0, u16(items.length), items.flatMap(({ id, method, offset, length }) =>
        [...u16(id), ...u16(method), ...u16(0), ...u16(1), ...u32(offset), ...u32(length)])),
      box("iprp", ipco, ipma), ...(inline ? [box("idat", exif)] : []));
  };
  const dataAt = fileType.length + build(0, 0).length + 8;
  return new File([fileType, build(dataAt, 0), box("mdat", pixels, inline ? [] : exif, xmp)], "IMG_0002.HEIC", { type: "" });
};

export const contentOf = async (file: Blob): Promise<string> => Buffer.from(await file.arrayBuffer()).toString("latin1");
