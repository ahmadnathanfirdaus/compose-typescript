import { describe, expect, it } from "vitest";
import { readImageInfo, removeMetadata } from "../src/image";
import { stripImage } from "../src/image/remove-metadata";
import {
  bytes, CAMERA, contentOf, gif, GPS_MARK, heif, jpeg, jpegSegment, png, pngChunk, tiff, vp8, vp8x, webp, webpChunk, XMP_WITH_GPS,
} from "./image-fixtures/pictures";

const SECRETS = new RegExp(`${GPS_MARK}|${CAMERA}|GPSLatitude|Secret`);
const pixels: [number, number, number][] = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12]];

describe("removeMetadata", () => {
  it("cleans a JPEG and keeps pixels, orientation, and color profile", async () => {
    const photo = jpeg({
      width: 2, height: 2, pixels, orientation: 6, gps: true, camera: CAMERA, icc: true,
      extra: [
        jpegSegment(0xe1, "http://ns.adobe.com/xap/1.0/\0", XMP_WITH_GPS), jpegSegment(0xe0, "JFXX\0SecretThumbnail"),
        jpegSegment(0xed, "Photoshop 3.0\0Secret"), jpegSegment(0xfe, "Secret comment"), jpegSegment(0xe2, "MPF\0Secret"), jpegSegment(0xee, "Adobe\0dcolor"),
      ],
      trailer: bytes("SecretVideo"),
    });
    const clean = await removeMetadata(photo);
    const content = await contentOf(clean);
    expect(content).not.toMatch(SECRETS);
    expect(content).toContain("Display P3");
    expect(content).toContain("Adobe\0dcolor");
    expect(content).toContain(String.fromCharCode(...pixels.flat()));
    expect(content.endsWith("\xff\xd9")).toBe(true);
    expect(await readImageInfo(clean)).toEqual({ ...(await readImageInfo(photo)), hasLocation: false });
    expect(clean).toMatchObject({ name: "IMG_0001.JPG", type: "image/jpeg", lastModified: 1000 });
    expect(photo.size).toBeGreaterThan(clean.size);
  });

  it("copies progressive scans with stuffed bytes and restart markers whole", async () => {
    const scan = bytes(1, 0xff, 0, 2, 0xff, 0xd3, 3, 0xff, 0xff, 0xc4, 0, 4, 9, 9, 0xff, 0xda, 0, 3, 1, 5, 6, 0xff, 0, 0xff, 0xd9);
    const head = jpeg({ width: 2, height: 2, exif: false });
    const withoutEnd = new Blob([head.slice(0, head.size - 2), scan]);
    expect(await contentOf(await removeMetadata(withoutEnd))).toBe(await contentOf(withoutEnd));
  });

  it("cleans a PNG, also of chunks it does not know", async () => {
    const image = png({
      width: 4, height: 3, chunks: [pngChunk("iCCP", "Display P3"), pngChunk("tEXt", "Author\0Secret"), pngChunk("prVt", "Secret")],
      after: [pngChunk("eXIf", tiff({ orientation: 8, gps: true, camera: CAMERA })), pngChunk("iTXt", XMP_WITH_GPS)],
    });
    const clean = await removeMetadata(new Blob([image, bytes("SecretTail")]));
    const content = await contentOf(clean);
    expect(content).not.toMatch(SECRETS);
    expect(content).toContain("Display P3");
    expect(await readImageInfo(clean)).toMatchObject({ width: 3, height: 4, orientation: 8, hasLocation: false });
    expect(clean.name).toBe("image.png");
  });

  it("writes PNG chunks with the right checksum", async () => {
    const clean = await contentOf(await removeMetadata(png({ width: 4, height: 3, chunks: [pngChunk("eXIf", tiff({ orientation: 3 }))] })));
    const { crc32 } = await import("node:zlib");
    const at = clean.indexOf("eXIf");
    const chunk = Buffer.from(clean.slice(at, at + 4 + 26), "latin1");
    expect(Buffer.from(clean.slice(at + 30, at + 34), "latin1").readUInt32BE()).toBe(crc32(chunk));
  });

  it("cleans a WebP and fixes its header", async () => {
    const image = webp(vp8x(0x0c, 40, 30), webpChunk("ICCP", "Display P3"), vp8(40, 30), webpChunk("EXIF", tiff({ orientation: 6, camera: CAMERA })), webpChunk("XMP ", XMP_WITH_GPS), webpChunk("PRIV", "Secret"));
    const clean = await removeMetadata(image);
    const content = await contentOf(clean);
    expect(content).not.toMatch(SECRETS);
    expect(content).toContain("Display P3");
    expect(new DataView(await clean.arrayBuffer()).getUint32(4, true)).toBe(clean.size - 8);
    expect(await readImageInfo(clean)).toMatchObject({ width: 30, height: 40, orientation: 6 });
    // Without an orientation to keep, the announcement goes too.
    const upright = await removeMetadata(webp(vp8x(0x0c, 40, 30), vp8(40, 30), webpChunk("EXIF", tiff({ camera: CAMERA }))));
    expect(new Uint8Array(await upright.arrayBuffer())[20]).toBe(0);
  });

  it("cleans a GIF without touching frames or the loop count", async () => {
    const extra = bytes(0x21, 0xfe, 6, "Secret", 0, 0x21, 0xff, 11, "XMP DataXMP", 6, "Secret", 0);
    const clean = await removeMetadata(gif({ width: 9, height: 9, frames: 2, extra }));
    expect(await contentOf(clean)).toBe(await contentOf(gif({ width: 9, height: 9, frames: 2 })));
  });

  it("blanks HEIC and AVIF metadata in place", async () => {
    for (const inline of [false, true]) {
      const photo = heif({ width: 40, height: 30, turns: 3, orientation: 6, gps: true, camera: CAMERA, inline });
      const clean = await removeMetadata(photo);
      expect(await contentOf(photo)).toMatch(SECRETS);
      expect(await contentOf(clean)).not.toMatch(SECRETS);
      expect(await contentOf(clean)).toContain("PIXELS");
      expect(await contentOf(clean)).toContain("\0\0\0\0MM\0*"); // Strict decoders want a valid Exif item.
      expect(clean.size).toBe(photo.size);
      expect(await readImageInfo(clean)).toMatchObject({ width: 30, height: 40, orientation: 6, hasLocation: false });
      expect(clean).toMatchObject({ name: "IMG_0002.HEIC", type: "image/heic" });
    }
  });

  it("can leave the orientation out for decoding", async () => {
    for (const image of [jpeg({ width: 4, height: 3, orientation: 6 }), png({ width: 4, height: 3, chunks: [pngChunk("eXIf", tiff({ orientation: 6 }))] })]) {
      expect(await readImageInfo(await stripImage(image, false))).toMatchObject({ width: 4, height: 3, orientation: 1 });
    }
  });

  it("refuses files it cannot clean instead of returning them as they are", async () => {
    await expect(removeMetadata(new Blob([bytes("<svg>.....................")]))).rejects.toMatchObject({ name: "ImageError", kind: "unsupported" });
  });

  it("does not copy the unreadable rest of a damaged file", async () => {
    const photo = jpeg({ width: 2, height: 2, pixels });
    const broken = new Blob([photo.slice(0, 20), bytes(0x12, "Secret"), photo]);
    expect(await contentOf(await removeMetadata(broken))).not.toMatch(SECRETS);
  });
});
