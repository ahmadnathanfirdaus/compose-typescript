import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakePageVisibility } from "../src/device/testing.ts";
import { QrScannerPreview, rememberQrScanner, scanQrImage, type DetectedCode, type QrScannerOptions, type QrScannerState } from "../src/qr/index.ts";
import { codeReaders } from "../src/qr/reader/code-reader.ts";
import { ScanSizes } from "../src/qr/scanner/scan-sizes.ts";
import { nearestFirst, visibleArea } from "../src/qr/scanner/visible-area.ts";
import { createFakePermissions, createFakeQrCamera, restoreBrowser, type FakeQrCameraOptions } from "../src/qr/testing.ts";
import { cleanUp, duringExport, leave, settle, show } from "./device-screen.ts";

afterEach(cleanUp);

let scanner!: QrScannerState;
const open = async (options: Partial<QrScannerOptions> = {}, fake: FakeQrCameraOptions = {}, preview = true) => {
  const camera = createFakeQrCamera(fake);
  const found: string[] = [];
  const box = await show(() => {
    scanner = rememberQrScanner({ framesPerSecond: 60, onScan: ({ text }) => void found.push(text), ...options });
    if (preview) QrScannerPreview({ scanner, contentDescription: "Camera" });
  });
  return { camera, found, box };
};
const wait = (millis: number) => new Promise((resolve) => setTimeout(resolve, millis));
const at = (text: string, x: number, y = 360) => ({ text, corners: [{ x: x - 5, y: y - 5 }, { x: x + 5, y: y - 5 }, { x: x + 5, y: y + 5 }, { x: x - 5, y: y + 5 }] as const });

describe("rememberQrScanner", () => {
  it("reads nothing until start(), then reports a code once while it stays in view", async () => {
    const { camera, found } = await open();
    expect([scanner.isSupported, scanner.isActive, camera.running]).toEqual([true, false, []]);
    expect(await scanner.start()).toBe(true);
    await settle();
    expect([scanner.isActive, camera.running]).toEqual([true, ["video:Back camera"]]);
    await camera.show("one");
    for (let i = 0; i < 4; i++) await camera.show("one");
    expect(found).toEqual(["one"]);
    expect([scanner.codes[0].text, scanner.lastScan?.text, scanner.frameSize]).toEqual(["one", "one", { width: 1280, height: 720 }]);
    await camera.show("two");
    expect(found).toEqual(["one", "two"]);
  });

  it("reports it again after it was out of view for a while, or after resume()", async () => {
    const { camera, found } = await open({ repeatAfterMillis: 60 });
    await scanner.start();
    await settle();
    await camera.show("one");
    await camera.show();
    await camera.show("one");
    expect(found).toEqual(["one"]);
    await camera.show();
    await wait(90);
    await camera.show("one");
    expect(found).toEqual(["one", "one"]);
    scanner.pause();
    await settle();
    expect([scanner.isPaused, scanner.isActive]).toEqual([true, true]);
    scanner.resume();
    await settle();
    await camera.show("one");
    expect(found).toHaveLength(3);
  });

  it("takes the code nearest to the middle, or all of them", async () => {
    const codes = [at("left", 100), at("middle", 660), at("right", 1100)];
    const { camera, found } = await open();
    await scanner.start();
    await settle();
    await camera.show(...codes);
    await camera.show(...codes);
    expect([found, scanner.codes.map(({ text }) => text)]).toEqual([["middle"], ["middle", "right", "left"]]);
    leave();
    restoreBrowser();
    const all = await open({ multiple: true });
    await scanner.start();
    await settle();
    await all.camera.show(...codes);
    await all.camera.show(...codes);
    expect(all.found).toEqual(["middle", "right", "left"]);
  });

  it("can be stopped from onScan, and nothing comes after that", async () => {
    const { camera, found } = await open({ multiple: true, onScan: ({ text }) => { found.push(text); scanner.stop(); } });
    await scanner.start();
    await settle();
    await camera.show("one", "two");
    await settle();
    expect([found, camera.running, scanner.isActive, scanner.codes]).toEqual([["one"], [], false, []]);
    await expect(camera.show("three")).rejects.toThrow("No scanner looked at the camera");
  });

  it("turns the camera off when the composable leaves, also while it starts", async () => {
    const { camera } = await open();
    await scanner.start();
    await settle();
    await camera.show("one");
    leave();
    expect(camera.running).toEqual([]);
    expect(document.querySelectorAll("video")).toHaveLength(0);
    restoreBrowser();
    const second = await open();
    const starting = scanner.start();
    leave();
    expect([await starting, second.camera.running]).toEqual([false, []]);
  });

  it("does not read while the page is hidden", async () => {
    const page = createFakePageVisibility(true);
    const { camera, found } = await open();
    await scanner.start();
    await settle();
    await camera.show();
    page.setVisible(false);
    await settle();
    await expect(camera.show("one")).rejects.toThrow("No scanner looked");
    expect(found).toEqual([]);
    page.setVisible(true);
    await settle();
    await camera.show("one");
    expect(found).toEqual(["one"]);
  }, 10_000);

  it("works without a preview, with a <video> that is gone afterwards", async () => {
    const { camera, found } = await open({}, {}, false);
    await scanner.start();
    await settle();
    await camera.show("one");
    expect([found, document.querySelectorAll("video[aria-hidden=true]").length]).toEqual([["one"], 1]);
    scanner.stop();
    await settle();
    await wait(30);
    expect(document.querySelectorAll("video")).toHaveLength(0);
  });

  it.each([
    ["denied", { permissions: { camera: "denied" } }], ["not-found", { cameras: [] }], ["in-use", { isBusy: true }],
  ] as const)("says why the camera does not start: %s", async (kind, given) => {
    const permissions = "permissions" in given ? createFakePermissions(given.permissions) : undefined;
    const { camera } = await open({}, { permissions, ...("cameras" in given && { cameras: [] }) });
    if ("isBusy" in given) camera.setBusy(true);
    expect(await scanner.start()).toBe(false);
    await settle();
    expect([scanner.error?.kind, scanner.isActive, scanner.isStarting]).toEqual([kind, false, false]);
  });

  it("says so on a page without https, where pictures still work", async () => {
    const camera = createFakeQrCamera();
    camera.putInto(new Blob(), "never");
    Object.defineProperty(window, "isSecureContext", { value: false, configurable: true });
    const found: string[] = [];
    await show(() => { scanner = rememberQrScanner({ onScan: ({ text }) => void found.push(text) }); });
    expect([scanner.isSupported, scanner.unsupportedReason?.kind]).toEqual([false, "insecure"]);
    const photo = new File(["x"], "photo.jpg");
    camera.putInto(photo, "from a photo");
    await scanner.scanImage(photo);
    expect(found).toEqual(["from a photo"]);
  });

  it("does not leave the camera on when nothing can be read", async () => {
    const { camera } = await open({ formats: ["ean_13"] });
    expect(await scanner.start()).toBe(false);
    expect([scanner.error?.kind, camera.running]).toEqual(["unsupported", []]);
    expect(await scanner.start()).toBe(false);
    expect(scanner.error?.kind).toBe("unsupported");
  });

  it("tries to load the reader again at the next start()", async () => {
    const { camera, found } = await open();
    const { open: works } = codeReaders;
    codeReaders.open = async () => { throw new TypeError("Failed to fetch"); };
    expect(await scanner.start()).toBe(false);
    expect([scanner.error?.kind, camera.running]).toEqual(["unknown", []]);
    codeReaders.open = works;
    expect(await scanner.start()).toBe(true);
    await settle();
    await camera.show("one");
    expect([found, scanner.error]).toEqual([["one"], null]);
  });

  it("goes on after single failures, and gives up after many", async () => {
    const { camera } = await open();
    let failures = 3;
    const { open: works } = codeReaders;
    codeReaders.open = async (formats) => {
      const reader = (await works(formats))!;
      return { ...reader, readFrame: async (shot) => { if (failures-- > 0) throw new Error("Bad frame"); return reader.readFrame(shot); } };
    };
    await scanner.start();
    await settle();
    await camera.show("one");
    expect([scanner.lastScan?.text, scanner.error]).toEqual(["one", null]);
    failures = Infinity;
    await vi.waitFor(() => expect(scanner.isActive).toBe(false));
    expect([scanner.error?.kind, camera.running]).toEqual(["unknown", []]);
  });

  it("reads pictures, and tells what was wrong with one", async () => {
    const { camera, found } = await open();
    const [photo, empty, broken] = ["a", "b", "c"].map((name) => new File([name], name));
    camera.putInto(photo, "one", "two");
    camera.damage(broken);
    expect((await scanner.scanImage(photo)).map(({ text }) => text)).toEqual(["one", "two"]);
    expect([found, scanner.imageProblem]).toEqual([["one"], null]);
    await scanner.scanImage(photo);
    expect(found).toEqual(["one", "one"]);
    await scanner.scanImage(empty);
    expect(scanner.imageProblem).toBe("no-code");
    await scanner.scanImage(broken);
    expect([scanner.imageProblem, scanner.isReadingImage]).toEqual(["not-readable", false]);
  });

  it("is off in exported HTML, without touching the browser", () => {
    vi.stubGlobal("navigator", undefined);
    vi.stubGlobal("document", undefined);
    try {
      expect(duringExport(() => rememberQrScanner({ onScan: () => {} }), (s) => [s.isSupported, s.isActive, s.codes.length])).toEqual([false, false, 0]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("scanQrImage", () => {
  it("gives every code, and an error where nothing can be read", async () => {
    const camera = createFakeQrCamera();
    const photo = new File(["x"], "photo.jpg");
    camera.putInto(photo, "one", { text: "4006381333931", format: "ean_13" });
    expect((await scanQrImage(photo)).map(({ text }) => text)).toEqual(["one"]);
    await expect(scanQrImage(photo, { formats: ["ean_13"] })).rejects.toMatchObject({ kind: "unsupported" });
  });
});

describe("what is looked at", () => {
  it("is what the preview shows of the picture", () => {
    const picture = { width: 1920, height: 1080 };
    expect(visibleArea(picture, null)).toEqual({ x: 0, y: 0, width: 1920, height: 1080 });
    expect(visibleArea(picture, { width: 300, height: 300 })).toEqual({ x: 420, y: 0, width: 1080, height: 1080 });
    expect(visibleArea(picture, { width: 400, height: 100 })).toEqual({ x: 0, y: 300, width: 1920, height: 480 });
    expect(visibleArea(picture, { width: 0, height: 0 }).width).toBe(1920);
  });

  it("comes in the order of the distance to its middle", () => {
    const codes = [at("far", 900), at("near", 520)].map((code) => ({ ...code, format: "qr_code" }) as DetectedCode);
    expect(nearestFirst(codes, { x: 420, y: 0, width: 200, height: 720 }).map(({ text }) => text)).toEqual(["near", "far"]);
  });

  it("gets smaller on a slow phone", () => {
    const sizes = new ScanSizes();
    expect([sizes.next(), sizes.next(), sizes.next(), sizes.next()]).toEqual([1280, 1920, 900, 1280]);
    sizes.took(1920, 400);
    expect(new Set([sizes.next(), sizes.next(), sizes.next()])).toEqual(new Set([1280, 900]));
    sizes.took(1280, 400);
    sizes.took(900, 400);
    expect(sizes.next()).toBe(900);
  });
});
