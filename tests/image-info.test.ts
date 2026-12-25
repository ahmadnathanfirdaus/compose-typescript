import { describe, expect, it, vi } from "vitest";
import { readImageInfo } from "../src/image";
import type { Orientation } from "../src/image";
import { bytes, gif, heif, jpeg, jpegSegment, png, pngChunk, tiff, vp8, vp8l, vp8x, webp, webpChunk, XMP_WITH_GPS } from "./image-fixtures/pictures";

const plain = { orientation: 1, animated: false, hasLocation: false, hasAlpha: false };

describe("readImageInfo", () => {
  it("reads the size of a JPEG the way it is shown", async () => {
    expect(await readImageInfo(jpeg({ width: 4000, height: 3000 }))).toEqual({ ...plain, type: "jpeg", width: 4000, height: 3000 });
    for (const orientation of [2, 3, 4, 5, 6, 7, 8] as Orientation[]) {
      const info = await readImageInfo(jpeg({ width: 4000, height: 3000, orientation, little: orientation % 2 === 0 }));
      expect(info).toMatchObject(orientation >= 5 ? { width: 3000, height: 4000, orientation } : { width: 4000, height: 3000, orientation });
    }
  });

  it("finds coordinates in EXIF and in XMP", async () => {
    expect(await readImageInfo(jpeg({ width: 9, height: 9, gps: true, camera: "X" }))).toMatchObject({ hasLocation: true });
    expect(await readImageInfo(jpeg({ width: 9, height: 9, gps: true, little: true }))).toMatchObject({ hasLocation: true });
    const xmp = jpegSegment(0xe1, "http://ns.adobe.com/xap/1.0/\0", XMP_WITH_GPS);
    expect(await readImageInfo(jpeg({ width: 9, height: 9, exif: false, extra: [xmp] }))).toMatchObject({ hasLocation: true });
    expect(await readImageInfo(png({ width: 9, height: 9, after: [pngChunk("eXIf", tiff({ gps: true }))] }))).toMatchObject({ hasLocation: true });
    expect(await readImageInfo(webp(vp8x(8, 9, 9), vp8(9, 9), webpChunk("EXIF", tiff({ gps: true, orientation: 6 }))))).toMatchObject({ hasLocation: true, orientation: 6 });
  });

  it("does not take a GPS directory without coordinates for a location", async () => {
    const versionOnly = tiff({ gps: true });
    versionOnly[versionOnly.length - 9 - 24 + 1] = 0; // GPSLatitudeRef stays, GPSLatitude becomes the version tag.
    versionOnly[versionOnly.length - 9 - 12 + 1] = 0;
    expect(await readImageInfo(png({ width: 9, height: 9, chunks: [pngChunk("eXIf", versionOnly)] }))).toMatchObject({ hasLocation: false });
  });

  it("reads PNG with transparency and animation", async () => {
    expect(await readImageInfo(png({ width: 20, height: 10, colorType: 2 }))).toEqual({ ...plain, type: "png", width: 20, height: 10 });
    expect(await readImageInfo(png({ width: 20, height: 10 }))).toMatchObject({ hasAlpha: true });
    expect(await readImageInfo(png({ width: 20, height: 10, colorType: 3, chunks: [pngChunk("tRNS", 0)] }))).toMatchObject({ hasAlpha: true });
    expect(await readImageInfo(png({ width: 20, height: 10, chunks: [pngChunk("acTL", 0, 0, 0, 5, 0, 0, 0, 0)] }))).toMatchObject({ animated: true });
    expect(await readImageInfo(png({ width: 20, height: 10, chunks: [pngChunk("acTL", 0, 0, 0, 1, 0, 0, 0, 0)] }))).toMatchObject({ animated: false });
  });

  it("reads the three layouts of WebP", async () => {
    expect(await readImageInfo(webp(vp8(640, 480)))).toEqual({ ...plain, type: "webp", width: 640, height: 480 });
    expect(await readImageInfo(webp(vp8l(16383, 700, true)))).toEqual({ ...plain, type: "webp", width: 16383, height: 700, hasAlpha: true });
    expect(await readImageInfo(webp(vp8l(5, 5, false)))).toMatchObject({ hasAlpha: false });
    expect(await readImageInfo(webp(vp8x(0x12, 70000, 300), vp8(9, 9)))).toEqual({ ...plain, type: "webp", width: 70000, height: 300, hasAlpha: true, animated: true });
  });

  it("only calls a GIF animated when it has a second frame", async () => {
    expect(await readImageInfo(gif({ width: 300, height: 200 }))).toEqual({ ...plain, type: "gif", width: 300, height: 200 });
    expect(await readImageInfo(gif({ width: 300, height: 200, frames: 3, transparent: true }))).toMatchObject({ animated: true, hasAlpha: true });
  });

  it("reads HEIC and AVIF, and ignores the EXIF orientation the decoder has already applied", async () => {
    expect(await readImageInfo(heif({ width: 4032, height: 3024, turns: 3, orientation: 6, gps: true })))
      .toEqual({ type: "heic", width: 3024, height: 4032, orientation: 6, animated: false, hasLocation: true, hasAlpha: false });
    expect(await readImageInfo(heif({ width: 400, height: 300, orientation: 6 }))).toMatchObject({ width: 400, height: 300, orientation: 1 });
    expect(await readImageInfo(heif({ width: 400, height: 300, turns: 1, mirror: 1 }))).toMatchObject({ width: 300, height: 400, orientation: 7 });
    expect(await readImageInfo(heif({ width: 400, height: 300, gps: true, inline: true }))).toMatchObject({ hasLocation: true });
    expect(await readImageInfo(heif({ brand: "avif", compatible: ["mif1", "miaf"], width: 400, height: 300, alpha: true }))).toMatchObject({ type: "avif", hasAlpha: true });
    expect(await readImageInfo(heif({ brand: "avis", compatible: ["avif"], width: 400, height: 300 }))).toMatchObject({ type: "avif", animated: true });
    expect(await readImageInfo(heif({ brand: "mif1", compatible: ["mif1", "avif"], width: 400, height: 300 }))).toMatchObject({ type: "avif" });
  });

  it("goes by the bytes, not by the name or declared type", async () => {
    expect(await readImageInfo(new File([jpeg({ width: 8, height: 6 })], "a.png", { type: "image/png" }))).toMatchObject({ type: "jpeg" });
    const mp4 = bytes(0, 0, 0, 20, "ftyp", "isom", 0, 0, 0, 0, "mp42", new Uint8Array(40));
    for (const other of [mp4, bytes("%PDF-1.7 ........................"), bytes("<svg xmlns='http://www.w3.org/2000/svg'/>")]) {
      expect(await readImageInfo(new Blob([other]))).toBeNull();
    }
  });

  it("reads only the start of a large photo", async () => {
    const photo = jpeg({ width: 8000, height: 6000, trailer: new Uint8Array(12_000_000) });
    const slice = vi.spyOn(photo, "slice");
    const whole = vi.spyOn(photo, "arrayBuffer");
    expect(await readImageInfo(photo)).toMatchObject({ width: 8000 });
    expect(whole).not.toHaveBeenCalled();
    const read = slice.mock.calls.reduce((sum, [from = 0, to = 0]) => sum + to - from, 0);
    expect(read).toBeLessThan(200_000);
  });

  it("never throws on files that are cut off or damaged", async () => {
    const files = [
      jpeg({ width: 40, height: 30, orientation: 6, gps: true, camera: "X" }), png({ width: 40, height: 30, chunks: [pngChunk("eXIf", tiff({ gps: true }))] }),
      webp(vp8x(8, 40, 30), vp8(40, 30), webpChunk("EXIF", tiff({ gps: true }))), gif({ width: 40, height: 30, frames: 2 }), heif({ width: 40, height: 30, turns: 1, gps: true }),
    ];
    // The same sequence every run, so a failure can be repeated.
    let seed = 7;
    const random = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
    for (const file of files) {
      const original = new Uint8Array(await file.arrayBuffer());
      for (let length = 0; length < original.length; length += 3) {
        const info = await readImageInfo(new Blob([original.slice(0, length)]));
        if (info) expect(info.width * info.height).toBe(1200);
      }
      for (let round = 0; round < 150; round++) {
        const damaged = original.slice();
        for (let i = 0; i < 4; i++) damaged[12 + random(damaged.length - 12)] = random(256);
        await readImageInfo(new Blob([damaged]));
      }
    }
  });
});
