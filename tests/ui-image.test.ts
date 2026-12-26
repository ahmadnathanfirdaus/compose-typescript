import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createManualFrameClock, flushSync, mutableStateOf, renderComposable, renderToString, setFrameClock,
  type Composition, type Content, type ManualFrameClock,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";

const estimateSize = vi.hoisted(() => vi.fn());
vi.mock("../src/image/estimate-size.ts", () => ({ estimateSize }));

import { ImageCropperState, readImageQuality } from "../src/image/index.ts";
import {
  ImageCropper, ImageQualityPicker, ImageViewer, type ImageCropperProps,
  type ImageViewerProps, type ViewerItem,
} from "../src/ui/image/index.ts";
import { planImage } from "../src/image/processing/plan.ts";
import { fitView, pictureTransform, type CropView } from "../src/image/crop-geometry.ts";
import { pageAfterSwipe } from "../src/ui/image/viewer-gestures.ts";
import { fittedSize, zoomAround, zoomRules } from "../src/ui/image/viewer-zoom.ts";

let box: HTMLElement;
let app: Composition | undefined;
let clock: ManualFrameClock;
const AREA = { width: 400, height: 300 };
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class {
    constructor(private readonly report: (entries: object[]) => void) {}
    observe() { this.report([{ borderBoxSize: [{ inlineSize: AREA.width, blockSize: AREA.height }] }]); }
    disconnect() {}
  });
  URL.createObjectURL = vi.fn(() => "blob:picture");
  URL.revokeObjectURL = vi.fn();
  clock = createManualFrameClock();
  setFrameClock(clock);
  localStorage.clear();
  estimateSize.mockReset();
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  // Browsers send a click after a drag, which the gestures wait for to drop it.
  window.dispatchEvent(new MouseEvent("click"));
  setFrameClock(null);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
const byLabel = (label: string) => box.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
const settle = async () => {
  await new Promise((done) => setTimeout(done, 0));
  flushSync();
};
const loadPicture = (img: globalThis.Element, width: number, height: number) => {
  Object.defineProperties(img, { naturalWidth: { value: width, configurable: true }, naturalHeight: { value: height, configurable: true } });
  img.dispatchEvent(new Event("load"));
  flushSync();
};
const press = (el: globalThis.Element, key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(e);
  flushSync();
  return e;
};
const pointer = (el: EventTarget, type: string, x: number, y: number, pointerId = 1) => {
  el.dispatchEvent(new PointerEvent(`pointer${type}`, { bubbles: true, cancelable: true, isPrimary: pointerId === 1, pointerId, button: 0, clientX: x, clientY: y, pointerType: "touch" }));
};

describe("ImageCropperState", () => {
  const ready = (width = 4000, height = 3000, options = {}) => {
    const state = new ImageCropperState(options);
    state.onPictureLoaded("a", { width, height });
    return state;
  };
  const rect = (s: ImageCropperState) => Object.values(s.crop!.rect).map(Math.round);

  it("starts with as much as possible from the middle", () => {
    expect(new ImageCropperState().toOptions()).toBeNull();
    expect(ready().toOptions()).toEqual({ crop: { x: 0, y: 0, width: 4000, height: 3000 } });
    expect(rect(ready(4000, 3000, { aspectRatio: 1 }))).toEqual([500, 0, 3000, 3000]);
    expect(rect(ready(3000, 4000, { aspectRatio: 2 }))).toEqual([0, 1250, 3000, 1500]);
  });

  it("zooms around a point and never leaves the picture", () => {
    const state = ready(4000, 3000, { aspectRatio: 1, minSide: 500 });
    state.zoomBy(2, { x: 500, y: 0 });
    expect([rect(state), state.zoom]).toEqual([[500, 0, 1500, 1500], 2]);
    state.moveBy({ x: -9999, y: 9999 });
    expect(rect(state)).toEqual([0, 1500, 1500, 1500]);
    state.zoomBy(100);
    expect([state.maxZoom, state.crop!.rect.width]).toEqual([6, 500]);
    state.zoomTo(1);
    expect(rect(state)).toEqual([0, 0, 3000, 3000]);
  });

  it("moves one corner and keeps the opposite one", () => {
    const state = ready(1000, 1000, { minSide: 100 });
    state.resizeBy({ x: 1, y: 1 }, { x: -400, y: -200 });
    expect(rect(state)).toEqual([0, 0, 600, 800]);
    state.resizeBy({ x: -1, y: 0 }, { x: 5000, y: 50 });
    expect(rect(state)).toEqual([500, 0, 100, 800]);
    state.resizeBy({ x: -1, y: -1 }, { x: -9999, y: -9999 });
    expect(rect(state)).toEqual([0, 0, 600, 800]);
  });

  it("turns the picture and keeps the same spot in the frame", () => {
    const state = ready(4000, 3000, { aspectRatio: 1 });
    state.zoomBy(3);
    state.moveBy({ x: 700, y: -500 });
    const before = rect(state);
    state.rotateRight();
    expect(state.toOptions()!.rotate).toBe(90);
    state.rotateLeft();
    expect([rect(state), state.toOptions()!.rotate]).toEqual([before, undefined]);
    for (let i = 0; i < 4; i++) state.rotateRight();
    expect(rect(state)).toEqual(before);
    state.reset();
    expect(rect(state)).toEqual([500, 0, 3000, 3000]);
  });

  it("gives options that processImage() cuts without empty corners", () => {
    const limits = { maxPixels: 1e9, maxSide: 1e5, maxSourcePixels: 1e9 };
    for (const aspectRatio of [undefined, 1, 16 / 6]) {
      const state = ready(4032, 3024, { aspectRatio });
      for (let turn = 0; turn < 4; turn++) {
        state.zoomBy(1.7);
        state.moveBy({ x: 333, y: -211 });
        const plan = planImage({ width: 4032, height: 3024 }, 1, state.toOptions()!, limits);
        expect(plan.uncovered).toBe(false);
        if (aspectRatio) expect(plan.output.width / plan.output.height).toBeCloseTo(aspectRatio, 1);
        state.rotateRight();
      }
    }
  });

  it("starts over for another picture or shape, but not for the same one", () => {
    const state = ready(1000, 500, { aspectRatio: 1 });
    state.rotateRight();
    state.onPictureLoaded("a", { width: 1000, height: 500 });
    expect(state.crop!.rotate).toBe(90);
    state.setAspectRatio(null);
    expect(rect(state)).toEqual([0, 0, 500, 1000]);
    state.onPictureChanged("b");
    expect([state.isReady, state.toOptions()]).toEqual([false, null]);
  });

  it("draws the chosen part exactly inside the frame, however it is turned", () => {
    const picture = { width: 1000, height: 600 };
    const base = { width: 400, height: 240 };
    /** Runs the CSS functions on a point, the last one first. */
    const project = (css: string, x: number, y: number) => {
      for (const [, name, args] of [...css.matchAll(/(\w+)\(([^)]*)\)/g)].reverse()) {
        const [a, b] = args.split(",").map(parseFloat);
        if (name === "translate") [x, y] = [x + a, y + b];
        else if (name === "scale") [x, y] = [x * a, y * a];
        else {
          const r = (a * Math.PI) / 180;
          [x, y] = [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
        }
      }
      return [x, y];
    };
    const state = ready(1000, 600);
    for (let turn = 0; turn < 4; turn++) {
      const crop = state.crop!;
      const view: CropView = fitView(crop.rect, AREA, 24);
      const css = pictureTransform(crop, view, picture, base);
      const corners = [[0, 0], [400, 0], [0, 240], [400, 240]].map(([x, y]) => project(css, x, y));
      const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
      expect(Math.min(...xs)).toBeCloseTo(view.left + crop.rect.x * view.scale);
      expect(Math.max(...xs)).toBeCloseTo(view.left + (crop.rect.x + crop.rect.width) * view.scale);
      expect(Math.min(...ys)).toBeCloseTo(view.top + crop.rect.y * view.scale);
      expect(Math.max(...ys)).toBeCloseTo(view.top + (crop.rect.y + crop.rect.height) * view.scale);
      state.rotateRight();
    }
  });
});

describe("ImageCropper", () => {
  const labels = {
    area: "Crop", zoom: "Zoom", rotateLeft: "Left", rotateRight: "Right", reset: "Reset", failed: "Cannot show this",
    corners: { topLeft: "Top left", topRight: "Top right", bottomLeft: "Bottom left", bottomRight: "Bottom right" },
  };
  const setup = async (options = {}, props: Partial<ImageCropperProps> = {}) => {
    const state = new ImageCropperState(options);
    show(() => ImageCropper({ state, src: "/a.jpg", labels, ...props }));
    await settle();
    return state;
  };

  it("works from the keyboard", async () => {
    const state = await setup({ aspectRatio: 1 });
    expect(byLabel("Zoom").hasAttribute("disabled")).toBe(true);
    loadPicture($("img"), 1000, 1000);
    const area = byLabel("Crop");
    expect(press(area, "+").defaultPrevented).toBe(true);
    const { x } = state.crop!.rect;
    press(area, "ArrowRight");
    expect(state.crop!.rect.x).toBeGreaterThan(x);
    press(area, "]");
    expect(state.crop!.rotate).toBe(90);
    press(area, "0");
    expect([state.crop!.rotate, state.zoom]).toEqual([0, 1]);
    expect(press(area, "a").defaultPrevented).toBe(false);
    byLabel("Left").click();
    expect(state.crop!.rotate).toBe(270);
    const slider = byLabel("Zoom") as HTMLInputElement;
    slider.value = "100";
    slider.dispatchEvent(new Event("input"));
    flushSync();
    expect([state.zoom, slider.getAttribute("aria-valuetext")]).toEqual([expect.closeTo(state.maxZoom), "1000%"]);
  });

  it("moves what was pressed to the middle, for people who cannot drag", async () => {
    const state = await setup({ aspectRatio: 1 });
    loadPicture($("img"), 1000, 1000);
    state.zoomBy(2);
    state.moveBy({ x: -999, y: -999 });
    const click = (x: number, y: number) => byLabel("Crop").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x, clientY: y }));
    click(9999, 9999);
    expect([state.crop!.rect.x, state.crop!.rect.y]).toEqual([500, 500]);
    click(-9999, 200);
    expect(state.crop!.rect.x).toBe(0);
  });

  it("follows the finger and the wheel", async () => {
    const state = await setup({ aspectRatio: 1 });
    loadPicture($("img"), 1000, 1000);
    const area = byLabel("Crop");
    // The test DOM leaves the position out of wheel events.
    area.dispatchEvent(Object.assign(new WheelEvent("wheel", { deltaY: -500, bubbles: true, cancelable: true }), { clientX: 200, clientY: 150 }));
    expect(state.zoom).toBeCloseTo(Math.exp(60 / 250));
    const { x } = state.crop!.rect;
    pointer(area, "down", 100, 100);
    pointer(area, "move", 110, 100);
    pointer(area, "move", 130, 100);
    pointer(area, "up", 130, 100);
    // The picture goes to the right, so the frame ends up further to the left on it.
    expect(state.crop!.rect.x).toBeLessThan(x);
  });

  it("offers corners only when the shape is free", async () => {
    const state = await setup();
    loadPicture($("img"), 1000, 1000);
    press(byLabel("Bottom right"), "ArrowLeft", { shiftKey: true });
    expect([state.crop!.rect.width < 1000, state.crop!.rect.height]).toEqual([true, 1000]);
    app!.dispose();
    await setup({ aspectRatio: 1 });
    loadPicture($("img"), 1000, 1000);
    expect(byLabel("Bottom right")).toBeNull();
  });

  it("accepts a file, and says when it cannot be shown", async () => {
    await setup({}, { src: new File(["x"], "a.heic") });
    expect($("img").getAttribute("src")).toBe("blob:picture");
    $("img").dispatchEvent(new Event("error"));
    flushSync();
    expect($("[role=alert]").textContent).toBe("Cannot show this");
  });
});

describe("ImageQualityPicker", () => {
  const files = [new Blob(["1"]), new Blob(["2"])];
  const labels = { original: "Original", high: "High", small: "Small" };
  const estimate = { original: { bytes: 4096 }, high: { bytes: 2048 }, medium: { bytes: 1024 }, small: { bytes: 512 } };
  const rows = () => [...box.querySelectorAll("label")].map((l) => l.textContent);

  it("adds up the sizes of all pictures", async () => {
    estimateSize.mockResolvedValue(estimate);
    const value = mutableStateOf<"original" | "high" | "medium" | "small">("high");
    show(() => ImageQualityPicker({ files, value: value.value, onValueChange: (v) => (value.value = v), label: "Quality", labels, sizeText: (s) => `about ${s}` }));
    expect([rows(), box.querySelectorAll("[data-k-skeleton]").length]).toEqual([["Original", "High", "Small"], 3]);
    await settle();
    expect(rows()).toEqual(["Originalabout 8\u00a0KB", "Highabout 4\u00a0KB", "Smallabout 1\u00a0KB"]);
    const small = $<HTMLInputElement>("input[value=small]");
    small.checked = true;
    small.dispatchEvent(new Event("change"));
    flushSync();
    expect([value.value, estimateSize.mock.calls.length]).toEqual(["small", 2]);
  });

  it("remembers the last choice when asked", async () => {
    estimateSize.mockResolvedValue(estimate);
    const onValueChange = vi.fn();
    const App = () => ImageQualityPicker({ files: [], value: "high", onValueChange, label: "Quality", labels, storageKey: "quality" });
    show(App);
    expect(onValueChange).not.toHaveBeenCalled();
    $("input[value=small]").dispatchEvent(new Event("change"));
    expect(readImageQuality("quality")).toBe("small");
    app!.dispose();
    onValueChange.mockClear();
    show(App);
    expect(onValueChange).toHaveBeenCalledWith("small");
    app!.dispose();
    localStorage.setItem("quality", "medium"); // Has no label here, so it is not offered.
    onValueChange.mockClear();
    show(App);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("still lets people choose when a size cannot be estimated", async () => {
    estimateSize.mockRejectedValue(new Error("unsupported"));
    show(() => ImageQualityPicker({ files, value: "high", onValueChange: () => {}, label: "Quality", labels }));
    await settle();
    expect([rows(), $("[data-k-skeleton]")]).toEqual([["Original", "High", "Small"], null]);
  });
});

describe("viewer zoom", () => {
  it("fits large pictures and leaves small ones alone", () => {
    expect(fittedSize({ width: 4000, height: 2000 }, AREA)).toEqual({ width: 400, height: 200 });
    expect(fittedSize({ width: 100, height: 50 }, AREA)).toEqual({ width: 100, height: 50 });
    expect([zoomRules({ width: 4000, height: 2000 }, AREA).maxScale, zoomRules({ width: 100, height: 50 }, AREA).maxScale]).toEqual([10, 4]);
  });

  it("keeps the point under the pointer, until an edge is reached", () => {
    const rules = zoomRules({ width: 4000, height: 3000 }, AREA);
    const view = zoomAround(rules, { scale: 1, x: 0, y: 0 }, 2, { x: 100, y: -50 });
    expect(view).toEqual({ scale: 2, x: -100, y: 50 });
    expect(Object.values(zoomAround(rules, view, 0.1, { x: 0, y: 0 })).map(Math.abs)).toEqual([1, 0, 0]);
    expect(zoomAround(rules, view, 99, { x: 0, y: 0 }).scale).toBe(10);
  });

  it("a swipe needs half a page or a flick, and a flick back cancels it", () => {
    expect([pageAfterSwipe(1, 5, 0.6, 0), pageAfterSwipe(1, 5, 0.4, 0), pageAfterSwipe(1, 5, 0.1, -900), pageAfterSwipe(1, 5, 0.6, 900)]).toEqual([2, 1, 2, 1]);
    expect([pageAfterSwipe(0, 5, -0.9, 900), pageAfterSwipe(4, 5, 0.9, -900)]).toEqual([0, 4]);
  });
});

describe("ImageViewer", () => {
  const items: ViewerItem[] = [
    { id: 1, src: "/1.jpg", contentDescription: "One", caption: "First", width: 4000, height: 3000 },
    { id: 2, src: "/2.jpg", contentDescription: "Two", width: 4000, height: 3000 },
    { id: 3, src: "/3.mp4", contentDescription: "Three", isCustom: true },
  ];
  const labels = {
    viewer: "Photos", close: "Close", previous: "Previous", next: "Next", position: (i: number, n: number) => `${i} of ${n}`,
    zoomIn: "Zoom in", zoomOut: "Zoom out", loading: "Loading", failed: "Failed", download: "Download",
  };
  const setup = (props: Partial<ImageViewerProps> = {}) => {
    const open = mutableStateOf(true);
    const index = mutableStateOf(props.index ?? 0);
    const App = () => ImageViewer({
      items, labels, customItem: (item, isCurrent) => Text(`${item.src} ${isCurrent}`), ...props,
      open: open.value, index: index.value, onIndexChange: (i) => (index.value = i), onDismissRequest: () => (open.value = false),
    });
    show(App);
    flushSync();
    return { open, index };
  };
  const stage = () => {
    const el = $("[data-k-viewer-stage]");
    Object.defineProperties(el, { offsetWidth: { value: AREA.width, configurable: true }, offsetHeight: { value: AREA.height, configurable: true } });
    return el;
  };
  const sources = () => [...box.querySelectorAll("[data-k-viewer-stage] img")].map((img) => img.getAttribute("src"));

  it("opens as a dialog, loads the neighbours, and gives the focus back to Escape", () => {
    const { open } = setup();
    const dialog = $<HTMLDialogElement>("dialog");
    expect([dialog.open, dialog.getAttribute("aria-label"), sources(), box.textContent!.includes("First")]).toEqual([true, "Photos", ["/1.jpg", "/2.jpg"], true]);
    expect($("dialog [role=status]").textContent).toBe("1 of 3. One");
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    flushSync();
    expect([open.value, dialog.open, dialog.textContent]).toEqual([false, false, ""]);
  });

  it("moves with keys and buttons, and stops at the ends", () => {
    const { index } = setup();
    press(byLabel("Close"), "ArrowLeft");
    expect([index.value, byLabel("Previous").getAttribute("aria-disabled")]).toEqual([0, "true"]);
    press(byLabel("Close"), "ArrowRight");
    byLabel("Next").click();
    flushSync();
    expect([index.value, box.textContent!.includes("/3.mp4 true"), byLabel("Zoom in")]).toEqual([2, true, null]);
    byLabel("Next").click();
    press(byLabel("Close"), "Home");
    expect(index.value).toBe(0);
    press(byLabel("Close"), "End");
    expect(index.value).toBe(2);
  });

  it("zooms with keys, and then the arrows look around", async () => {
    const { index } = setup();
    const close = byLabel("Close");
    press(close, "+");
    clock.advanceBy(2000);
    // graphicsLayer() writes in a microtask.
    await settle();
    const img = () => $("[data-k-viewer-stage] img");
    expect([byLabel("Zoom out") !== null, img().style.transform]).toEqual([true, expect.stringContaining("scale(1.5")]);
    press(close, "ArrowRight");
    clock.advanceBy(2000);
    await settle();
    expect([index.value, img().style.transform]).toEqual([0, expect.stringContaining("translate(-80px")]);
    press(close, "PageDown");
    expect([index.value, byLabel("Zoom in") !== null]).toEqual([1, true]);
  });

  it("a swipe goes to the next picture, and pulling down closes", () => {
    const { index, open } = setup();
    const el = stage();
    const drag = (...points: [number, number][]) => {
      pointer(el, "down", 300, 100);
      for (const [x, y] of points) pointer(el, "move", x, y);
      pointer(el, "up", ...points.at(-1)!);
      flushSync();
    };
    drag([290, 100], [200, 100], [50, 100]);
    expect(index.value).toBe(1);
    clock.advanceBy(2000);
    drag([300, 110], [300, 180], [300, 290]);
    expect(open.value).toBe(false);
  });

  it("leaves the pointer to a video", () => {
    const { index } = setup({ index: 2 });
    stage();
    const video = [...box.querySelectorAll("span")].find((el) => el.textContent === "/3.mp4 true")!;
    pointer(video, "down", 300, 100);
    pointer(video, "move", 200, 100);
    pointer(video, "move", 20, 100);
    pointer(video, "up", 20, 100);
    flushSync();
    expect(index.value).toBe(2);
  });

  it("downloads, takes extra buttons, and shows small pictures", async () => {
    const onDownload = vi.fn();
    const { index } = setup({ onDownload, thumbnails: true, actions: (item) => Text(`like ${item.id}`) });
    byLabel("Download").click();
    expect([onDownload.mock.calls[0][0], box.textContent!.includes("like 1")]).toEqual([items[0], true]);
    byLabel("2 of 3. Two").click();
    flushSync();
    expect([index.value, byLabel("2 of 3. Two").getAttribute("aria-current")]).toEqual([1, "true"]);
  });

  it("saves the file itself, or opens it when another site refuses", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("x")));
    setup();
    byLabel("Download").click();
    await settle();
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe("1.jpg");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("CORS"); }));
    byLabel("Download").click();
    await settle();
    expect((click.mock.contexts[1] as HTMLAnchorElement).target).toBe("_blank");
  });

  it("says when a picture cannot be loaded", () => {
    setup();
    $("[data-k-viewer-stage] img").dispatchEvent(new Event("error"));
    flushSync();
    expect($("[data-k-viewer-stage]").textContent).toContain("Failed");
  });

  it("is only an empty dialog in exported HTML", () => {
    const { html } = renderToString(() => ImageViewer({ open: false, items, index: 0, labels, onIndexChange: () => {}, onDismissRequest: () => {} }));
    expect(html).toMatch(/^<dialog[^>]*><\/dialog>$/);
  });
});
