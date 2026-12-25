import type { ImageInfo, Orientation } from "../types";
import { asciiAt, joinBytes, viewOf } from "./bytes";
import { orientationTiff, readExif, xmpHasLocation } from "./exif";
import type { FileReaderWindow } from "./file-reader";

/** AVIF and HEIC share this container: nested boxes, with the picture described in `meta` and stored elsewhere. */
interface Box {
  type: string;
  /** Where the box itself starts, and where its content starts and ends. */
  start: number;
  content: number;
  end: number;
}

export type HeifType = "avif" | "heic";

const HEIC_BRANDS = ["heic", "heix", "heim", "heis", "hevc", "hevx", "hevm", "hevs"];
const SEQUENCE_BRANDS = ["avis", "hevc", "hevx", "hevm", "hevs", "msf1"];

/** null when the file is not a picture, for example an MP4, which starts the same way. */
export const heifTypeOf = (fileType: Uint8Array): HeifType | null => {
  const brands: string[] = [];
  for (let offset = 8; offset + 4 <= fileType.length; offset += 4) if (offset !== 12) brands.push(asciiAt(fileType, offset, 4));
  if (brands.some((brand) => brand === "avif" || brand === "avis")) return "avif";
  if (brands.some((brand) => HEIC_BRANDS.includes(brand))) return "heic";
  // The generic brand says nothing about how the pixels are compressed. In practice it is HEIC.
  return brands[0] === "mif1" || brands[0] === "msf1" ? "heic" : null;
};

const readBoxHeader = (bytes: Uint8Array, at: number, limit: number, start = at): Box | null => {
  if (at + 8 > bytes.length) return null;
  const view = viewOf(bytes);
  let size = view.getUint32(at);
  let header = 8;
  if (size === 1) {
    if (at + 16 > bytes.length) return null;
    size = Number(view.getBigUint64(at + 8));
    header = 16;
  }
  const end = size === 0 ? limit : Math.min(start + size, limit);
  return end < start + header ? null : { type: asciiAt(bytes, at + 4, 4), start, content: start + header, end };
};

const childBoxes = (bytes: Uint8Array, from: number, to: number): Box[] => {
  const boxes: Box[] = [];
  for (let at = from; at < to;) {
    const box = readBoxHeader(bytes, at, to);
    if (!box) break;
    boxes.push(box);
    at = box.end;
  }
  return boxes;
};

interface Extent {
  /** Counted from the start of the file. */
  offset: number;
  length: number;
}
interface PrivateItem {
  kind: "exif" | "xmp";
  extents: Extent[];
}
interface HeifMeta {
  width: number;
  height: number;
  /** What the decoder applies by itself. EXIF repeats it and has to be ignored. */
  orientation: Orientation;
  hasAlpha: boolean;
  privateItems: PrivateItem[];
}

/** Rotation (counterclockwise quarter turns) and then mirroring, as one EXIF value. */
const heifOrientation = (turns: number, mirror: number | null): Orientation => {
  if (mirror === null) return ([1, 8, 3, 6] as const)[turns];
  return (mirror ? ([2, 7, 4, 5] as const) : ([4, 5, 2, 7] as const))[turns];
};

/** `bytes` holds the whole `meta` box; `fileOffset` is where it sits in the file. */
export const parseHeifMeta = (bytes: Uint8Array, fileOffset: number): HeifMeta | null => {
  const view = viewOf(bytes);
  const meta = readBoxHeader(bytes, 0, bytes.length);
  if (!meta) return null;
  const boxes = childBoxes(bytes, meta.content + 4, meta.end);
  const find = (type: string) => boxes.find((box) => box.type === type);
  const versionOf = (box: Box) => bytes[box.content];
  const uint = (at: number, size: number) => (size === 0 ? 0 : size === 2 ? view.getUint16(at) : size === 8 ? Number(view.getBigUint64(at)) : view.getUint32(at));

  const primaryBox = find("pitm");
  const primary = primaryBox ? uint(primaryBox.content + 4, versionOf(primaryBox) ? 4 : 2) : null;

  const kinds = new Map<number, PrivateItem["kind"]>();
  const infos = find("iinf");
  if (infos) {
    for (const entry of childBoxes(bytes, infos.content + (versionOf(infos) ? 8 : 6), infos.end)) {
      const version = versionOf(entry);
      if (entry.type !== "infe" || version < 2) continue;
      const idSize = version === 2 ? 2 : 4;
      const id = uint(entry.content + 4, idSize);
      const type = asciiAt(bytes, entry.content + 6 + idSize, 4);
      if (type === "Exif") kinds.set(id, "exif");
      if (type === "mime") kinds.set(id, "xmp");
    }
  }

  const privateItems: PrivateItem[] = [];
  const locations = find("iloc");
  if (locations && kinds.size) {
    const version = versionOf(locations);
    const itemData = find("idat");
    let at = locations.content + 4;
    const [offsetSize, lengthSize] = [bytes[at] >> 4, bytes[at] & 15];
    const [baseSize, indexSize] = [bytes[at + 1] >> 4, version ? bytes[at + 1] & 15 : 0];
    at += 2;
    const idSize = version < 2 ? 2 : 4;
    const count = uint(at, idSize);
    at += idSize;
    for (let i = 0; i < count; i++) {
      const id = uint(at, idSize);
      at += idSize;
      const method = version ? view.getUint16(at) & 15 : 0;
      at += (version ? 2 : 0) + 2;
      const base = uint(at, baseSize);
      at += baseSize;
      const extents: Extent[] = [];
      const extentCount = view.getUint16(at);
      at += 2;
      for (let j = 0; j < extentCount; j++) {
        at += indexSize;
        const offset = base + uint(at, offsetSize);
        const length = uint(at + offsetSize, lengthSize);
        at += offsetSize + lengthSize;
        if (method === 0) extents.push({ offset, length });
        if (method === 1 && itemData) extents.push({ offset: fileOffset + itemData.content + offset, length });
      }
      const kind = kinds.get(id);
      if (kind) privateItems.push({ kind, extents });
    }
  }

  const properties = find("iprp");
  if (!properties) return null;
  const propertyBoxes = childBoxes(bytes, properties.content, properties.end);
  const container = propertyBoxes.find((box) => box.type === "ipco");
  if (!container) return null;
  const available = childBoxes(bytes, container.content, container.end);
  const primaryProperties: Box[] = [];
  for (const association of propertyBoxes.filter((box) => box.type === "ipma")) {
    const wide = (bytes[association.content + 3] & 1) === 1;
    const idSize = versionOf(association) ? 4 : 2;
    let at = association.content + 8;
    for (let left = view.getUint32(association.content + 4); left > 0; left--) {
      const id = uint(at, idSize);
      const count = bytes[at + idSize];
      at += idSize + 1;
      for (let i = 0; i < count; i++, at += wide ? 2 : 1) {
        const property = available[(wide ? view.getUint16(at) & 0x7fff : bytes[at] & 0x7f) - 1];
        if (property && (id === primary || primary === null)) primaryProperties.push(property);
      }
    }
  }
  const own = (type: string) => primaryProperties.find((box) => box.type === type);
  const size = own("ispe");
  if (!size) return null;
  const [rotation, mirror] = [own("irot"), own("imir")];
  const orientation = heifOrientation(rotation ? bytes[rotation.content] & 3 : 0, mirror ? bytes[mirror.content] & 1 : null);
  const [width, height] = [view.getUint32(size.content + 4), view.getUint32(size.content + 8)];
  return {
    ...(orientation >= 5 ? { width: height, height: width } : { width, height }),
    orientation,
    hasAlpha: available.some((box) => box.type === "auxC" && /alpha|auxid:1\0/.test(asciiAt(bytes, box.content + 4, Math.min(box.end - box.content - 4, 64)))),
    privateItems,
  };
};

/** Content of an Exif item: the distance to the TIFF data, then the data itself. */
const readExifItem = (item: Uint8Array) => (item.length < 8 ? null : readExif(item.subarray(4 + viewOf(item).getUint32(0))));

const MAX_META = 8 * 1024 * 1024;

export const readHeif = async (file: FileReaderWindow): Promise<Omit<ImageInfo, "type"> | null> => {
  let animated = false;
  for (let offset = 0; offset + 8 <= file.size;) {
    const box = readBoxHeader(await file.read(offset, Math.min(16, file.size - offset)), 0, file.size, offset);
    if (!box) return null;
    if (box.type === "ftyp") animated = SEQUENCE_BRANDS.includes(asciiAt(await file.read(box.content, 4), 0, 4));
    if (box.type === "meta") {
      if (box.end - box.start > MAX_META) return null;
      const meta = parseHeifMeta(await file.read(box.start, box.end - box.start), box.start);
      if (!meta) return null;
      const { privateItems, ...shown } = meta;
      let hasLocation = false;
      for (const { kind, extents: [extent] } of privateItems) {
        if (!extent || extent.length > MAX_META || extent.offset + extent.length > file.size) continue;
        const content = await file.read(extent.offset, extent.length);
        hasLocation ||= kind === "xmp" ? xmpHasLocation(content) : (readExifItem(content)?.hasLocation ?? false);
      }
      return { ...shown, animated, hasLocation };
    }
    offset = box.end;
  }
  return null;
};

/** The distance to the TIFF data, then TIFF data that only says "upright". */
const EMPTY_EXIF = joinBytes([new Uint8Array(4), orientationTiff(1)]);

/** Boxes that only exist to hold notes about the file, in pictures and in the video part of moving ones. */
const PRIVATE_BOXES = new Set(["udta", "uuid", "meta"]);
const CONTAINERS = new Set(["moov", "trak"]);

/**
 * Offsets into this kind of file are absolute, so nothing can be cut out.
 * Private parts are overwritten with zeros instead, which keeps every other byte in place.
 */
export const blankHeif = (bytes: Uint8Array): Uint8Array[] => {
  const result = bytes.slice();
  const blankBoxes = (from: number, to: number, nested: boolean) => {
    for (const box of childBoxes(result, from, to)) {
      if (CONTAINERS.has(box.type)) blankBoxes(box.content, box.end, true);
      else if (nested ? PRIVATE_BOXES.has(box.type) : box.type === "uuid") {
        result.set([0x66, 0x72, 0x65, 0x65], box.start + 4); // "free": space that readers skip
        result.fill(0, box.content, box.end);
      }
    }
  };
  for (const box of childBoxes(result, 0, result.length)) {
    if (box.type !== "meta") continue;
    const items = parseHeifMeta(result.subarray(box.start, box.end), box.start)?.privateItems;
    // Without knowing where the metadata is, there is no telling whether it is gone.
    if (!items) throw new RangeError("The structure of the picture file could not be read.");
    for (const { kind, extents } of items) {
      for (const { offset, length } of extents) result.fill(0, offset, offset + length);
      // Strict AVIF decoders refuse the whole picture when its Exif item is not valid, so an empty one stays behind.
      if (kind === "exif" && extents[0]?.length >= EMPTY_EXIF.length) result.set(EMPTY_EXIF, extents[0].offset);
    }
  }
  blankBoxes(0, result.length, false);
  return [result];
};
