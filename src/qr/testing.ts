/**
 * Scanning without a camera, for tests of apps. The app itself does not have to change:
 *
 *   const camera = createFakeQrCamera();
 *   afterEach(restoreBrowser);
 *
 *   button("Scan").click();
 *   await camera.show("https://example.com/menu");
 */
import { createFakeMediaDevices, type FakeMediaDevices, type FakeMediaOptions } from "../device/testing.ts";
import { ImageError } from "../image/image-error.ts";
import { replaceInBrowser } from "../permissions/replace-browser.ts";
import { codeReaders, type CodeReader } from "./reader/code-reader.ts";
import type { CodeCorners, CodeFormat, DetectedCode } from "./types.ts";

export { restoreBrowser } from "../permissions/testing.ts";
export { createFakePermissions } from "../permissions/testing.ts";

/** Only a text for a QR code in the middle of the picture. */
export type FakeCode = string | (Pick<DetectedCode, "text"> & Partial<DetectedCode>);

export interface FakeQrCameraOptions extends FakeMediaOptions {
  /** What this browser can read. Default: ["qr_code"] */
  formats?: readonly CodeFormat[];
}
export interface FakeQrCamera extends FakeMediaDevices {
  /** Holds these codes in front of the camera, until the next call. Nothing takes them away. Done once a scanner has looked at them. */
  show(...codes: FakeCode[]): Promise<void>;
  /** What scanImage() and scanQrImage() find in a file. Without this, a file has no code. */
  putInto(image: Blob, ...codes: FakeCode[]): void;
  /** As if it is damaged, or no picture at all. */
  damage(image: Blob): void;
}

const PATIENCE_MILLIS = 2000;
/** A tenth of the picture, around its middle. */
const cornersIn = ({ width, height }: { width: number; height: number }): CodeCorners => {
  const [x, y, half] = [width / 2, height / 2, Math.min(width, height) / 10];
  return [{ x: x - half, y: y - half }, { x: x + half, y: y - half }, { x: x + half, y: y + half }, { x: x - half, y: y + half }];
};

export const createFakeQrCamera = ({ formats = ["qr_code"], ...options }: FakeQrCameraOptions = {}): FakeQrCamera => {
  const media = createFakeMediaDevices(options);
  const size = options.resolution ?? { width: 1280, height: 720 };
  const complete = (code: FakeCode): DetectedCode => ({ format: "qr_code", corners: cornersIn(size), ...(typeof code === "string" ? { text: code } : code) });
  const images = new WeakMap<object, DetectedCode[] | "damaged">();
  let shown: DetectedCode[] = [];
  let waiting: (() => void)[] = [];

  const open = async (wanted: readonly CodeFormat[]): Promise<CodeReader | null> => {
    const readable = formats.filter((format) => wanted.includes(format));
    if (!readable.length) return null;
    const known = (codes: DetectedCode[]) => codes.filter(({ format }) => readable.includes(format));
    return {
      formats: readable,
      readFrame: async () => {
        // The scanner gets the answer first, and then the test goes on.
        for (const done of waiting.splice(0)) setTimeout(done);
        return known(shown);
      },
      readPicture: async (image) => {
        const found = images.get(image) ?? [];
        if (found === "damaged") throw new ImageError("decode");
        return known(found);
      },
    };
  };
  replaceInBrowser(codeReaders, "open", open);

  return Object.assign(media, {
    show: (...codes: FakeCode[]) => {
      shown = codes.map(complete);
      return new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          waiting = waiting.filter((one) => one !== done);
          reject(new Error("No scanner looked at the camera. Start it before show(), and check that it is not paused."));
        }, PATIENCE_MILLIS);
        const done = () => {
          clearTimeout(timer);
          resolve();
        };
        waiting.push(done);
      });
    },
    putInto: (image: Blob, ...codes: FakeCode[]) => void images.set(image, codes.map(complete)),
    damage: (image: Blob) => void images.set(image, "damaged"),
  });
};
