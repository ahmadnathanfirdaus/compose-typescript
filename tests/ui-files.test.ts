import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Element, flushSync, mutableStateOf, renderComposable, renderToString, type Composition, type Content } from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import {
  checkFiles, createUploadManager, onPasteFiles, rememberFilePicker, type FilePickerOptions, type PickedFiles, type PlainUpload,
} from "../src/files/index.ts";
import {
  FileDropZone, FileThumbnail, UploadItem, UploadList, UploadSummary, type FileDropZoneProps, type UploadLabels,
} from "../src/ui/files/index.ts";
import { TransferRate, secondsLeft } from "../src/files/transfer-rate.ts";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
  URL.createObjectURL = vi.fn(() => "blob:picture");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement>(sel: string) => box.querySelector<E>(sel)!;
const settle = async () => {
  await new Promise((done) => setTimeout(done, 0));
  flushSync();
};

const png = new File(["1234"], "a.png", { type: "image/png" });
const big = new File(["123456789"], "big.png", { type: "image/png" });
const pdf = new File(["1"], "b.pdf", { type: "application/pdf" });
const summary = ({ files, rejected }: PickedFiles) => [files.map((f) => f.name), rejected.map((r) => `${r.file.name}:${r.reason}`)];

it("checkFiles sorts out what cannot be used, with the reason", () => {
  expect(summary(checkFiles([png, big, pdf, png, png], { accept: "image/*", maxBytes: 5, maxFiles: 2 })))
    .toEqual([["a.png", "a.png"], ["big.png:size", "b.pdf:type", "a.png:count"]]);
});

describe("rememberFilePicker", () => {
  const setup = (options: Partial<FilePickerOptions> = {}) => {
    const onPick = vi.fn<(picked: PickedFiles) => void>();
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    show(() => {
      const picker = rememberFilePicker({ onPick, ...options });
      Element("button", { on: { click: picker.open } });
    });
    $("button").click();
    const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
    const choose = (...files: File[]) => {
      Object.defineProperty(input, "files", { value: files });
      input.dispatchEvent(new Event("change"));
    };
    return { onPick, click, input, choose };
  };

  it("asks for what was requested and cleans up after the answer", () => {
    const { onPick, click, input, choose } = setup({ accept: ["image/*", ".pdf"], multiple: true, capture: "environment", maxBytes: 5 });
    expect([click.mock.calls.length, input.accept, input.multiple, input.getAttribute("capture"), input.hidden]).toEqual([1, "image/*,.pdf", true, "environment", true]);
    choose(png, big);
    expect(summary(onPick.mock.calls[0][0])).toEqual([["a.png"], ["big.png:size"]]);
    expect(document.querySelector("input")).toBeNull();
  });

  it("takes one file by default, and is silent when nothing is chosen", () => {
    const { onPick, input, choose } = setup();
    expect(input.multiple).toBe(false);
    choose(png, pdf);
    expect(summary(onPick.mock.calls[0][0])).toEqual([["a.png"], ["b.pdf:count"]]);
    $("button").click();
    document.querySelector("input")!.dispatchEvent(new Event("cancel"));
    expect([onPick.mock.calls.length, document.querySelector("input")]).toEqual([1, null]);
  });

  it("leaves out hidden files of a folder, and its input goes with the page", () => {
    const { onPick, input, choose } = setup({ folder: true });
    expect([input.webkitdirectory, input.multiple]).toEqual([true, true]);
    choose(new File([], ".DS_Store"), png, pdf);
    expect(summary(onPick.mock.calls[0][0])).toEqual([["a.png", "b.pdf"], []]);
    $("button").click();
    app!.dispose();
    app = undefined;
    expect(document.querySelector("input")).toBeNull();
  });
});

const dragEvent = (type: string, data: object, init: object = {}) =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer: { dropEffect: "none", types: ["Files"], items: [], files: [], ...data }, relatedTarget: null, ...init });
const itemOf = (file: File, entry: object | null = null) => ({ kind: "file", type: file.type, getAsFile: () => file, webkitGetAsEntry: () => entry });
const drop = async (target: EventTarget, ...files: File[]) => {
  const e = dragEvent("drop", { files, items: files.map((f) => itemOf(f)) });
  target.dispatchEvent(e);
  await settle();
  return e;
};

describe("FileDropZone", () => {
  const setup = (props: Partial<FileDropZoneProps> = {}) => {
    const onPick = vi.fn<(picked: PickedFiles) => void>();
    show(() => FileDropZone({ onPick, label: "Drop here", hint: "Pictures", dropLabel: "Let go", refusedLabel: "Not this", accept: "image/*", multiple: true, ...props }));
    return onPick;
  };
  const hold = (file: File, target: EventTarget = $("button")) => {
    const e = dragEvent("dragover", { items: [itemOf(file)] });
    target.dispatchEvent(e);
    flushSync();
    return e;
  };
  const state = () => $("[data-k-drop]").dataset.kDrop;

  it("shows whether files can be dropped, and takes them", async () => {
    const onPick = setup();
    expect($("button").textContent).toBe("Drop herePictures");
    const e = hold(png);
    expect([state(), $("button").textContent, e.defaultPrevented, e.dataTransfer.dropEffect]).toEqual(["over", "Let go", true, "copy"]);
    $("button").dispatchEvent(Object.assign(dragEvent("dragleave", {}), { relatedTarget: $("svg") }));
    flushSync();
    expect(state()).toBe("over");
    $("button").dispatchEvent(dragEvent("dragleave", {}));
    flushSync();
    expect(state()).toBe("idle");
    expect([hold(pdf).dataTransfer.dropEffect, state(), $("button").textContent]).toEqual(["none", "refused", "Not this"]);
    await drop($("button"), png, pdf);
    expect([state(), summary(onPick.mock.calls[0][0])]).toEqual(["idle", [["a.png"], ["b.pdf:type"]]]);
  });

  it("leaves dragged text alone, and stops near misses from replacing the page", async () => {
    const onPick = setup();
    const text = dragEvent("dragover", { types: ["text/plain"] });
    $("button").dispatchEvent(text);
    const missed = await drop(document.body, png);
    expect([text.defaultPrevented, missed.defaultPrevented, onPick.mock.calls.length]).toEqual([false, true, 0]);
  });

  it("can take files from anywhere on the page", async () => {
    const onPick = setup({ wholePage: true, multiple: false });
    hold(png, document.body);
    expect($("div[aria-hidden=true]").textContent).toBe("Let go");
    await drop(document.body, png, png);
    expect(summary(onPick.mock.calls[0][0])).toEqual([["a.png"], ["a.png:count"]]);
  });

  it("opens folders when asked, and reports them otherwise", async () => {
    const fileEntry = (file: File, path: string) => ({ isFile: true, isDirectory: false, name: file.name, fullPath: path, file: (ok: (f: File) => void) => ok(file) });
    const folderEntry = (name: string, batches: object[][]) => ({
      isFile: false, isDirectory: true, name, fullPath: `/${name}`,
      createReader: () => ({ readEntries: (ok: (entries: object[]) => void) => ok(batches.shift() ?? []) }),
    });
    const folder = () => folderEntry("trip", [[fileEntry(png, "/trip/a.png"), fileEntry(new File([], ".DS_Store"), "/x")], [folderEntry("day 1", [[fileEntry(big, "/trip/day 1/big.png")]])]]);
    const dropFolder = async () => {
      $("button").dispatchEvent(dragEvent("drop", { items: [itemOf(new File([], "trip"), folder())] }));
      await settle();
    };
    const onPick = setup({ folder: true });
    await dropFolder();
    const [{ files }] = onPick.mock.calls[0];
    expect(files.map((f) => f.webkitRelativePath)).toEqual(["trip/a.png", "trip/day 1/big.png"]);
    app!.dispose();
    const other = setup();
    await dropFolder();
    expect(summary(other.mock.calls[0][0])).toEqual([[], ["trip:folder"]]);
  });

  it("works with other content, and not at all when turned off", async () => {
    const enabled = mutableStateOf(true);
    const onPick = vi.fn();
    show(() => FileDropZone({ onPick, label: "x", enabled: enabled.value }, (zone) => {
      Element("button", { text: zone.dropState, on: { click: zone.open } });
    }));
    hold(png);
    expect($("button").textContent).toBe("over");
    enabled.value = false;
    flushSync();
    await drop($("button"), png);
    expect([onPick.mock.calls.length, $("button").textContent]).toEqual([0, "idle"]);
  });
});

it("onPasteFiles takes pictures and leaves text alone", () => {
  const onPick = vi.fn<(picked: PickedFiles) => void>();
  show(() => Element("textarea", { modifier: onPasteFiles(onPick, { accept: "image/*" }) }));
  const paste = (files: File[], types: string[]) => {
    const e = Object.assign(new Event("paste", { bubbles: true, cancelable: true }), { clipboardData: { files, types } });
    $("textarea").dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect([paste([png], ["Files"]), paste([], ["text/plain"]), paste([png], ["text/plain", "Files"])]).toEqual([true, false, false]);
  expect(onPick.mock.calls.map(([picked]) => summary(picked))).toEqual([[["a.png"], []]]);
});

it("FileThumbnail shows the picture, or an icon when it cannot", () => {
  const file = mutableStateOf(png);
  show(() => FileThumbnail({ file: file.value }));
  flushSync();
  expect($("img").getAttribute("src")).toBe("blob:picture");
  $("img").dispatchEvent(new Event("error"));
  flushSync();
  expect([$("img"), $("svg") !== null]).toEqual([null, true]);
  file.value = pdf;
  flushSync();
  expect($("img")).toBeNull();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:picture");
  expect(renderToString(() => FileThumbnail({ file: png })).html).not.toContain("<img");
});

it("TransferRate measures the last seconds only", () => {
  const rate = new TransferRate();
  rate.add(0, 0);
  rate.add(100, 500);
  expect(rate.bytesPerSecond).toBeNull();
  rate.add(1000, 1000);
  expect(rate.bytesPerSecond).toBe(1000);
  for (let t = 2000; t <= 12_000; t += 1000) rate.add(1000 + (t - 1000) / 10, t);
  expect(rate.bytesPerSecond).toBe(100);
  rate.add(0, 13_000);
  expect(rate.bytesPerSecond).toBeNull();
  expect([secondsLeft(1000, 300), secondsLeft(1000, null)]).toEqual([4, null]);
});

const labels: UploadLabels = {
  waiting: "Waiting", offline: "No connection", paused: "Paused", done: "Done", cancelled: "Cancelled", failed: (e) => `Failed: ${e?.message}`,
  remaining: (s) => `${s} s left`,
  pause: (n) => `Pause ${n}`, resume: (n) => `Resume ${n}`, retry: (n) => `Retry ${n}`, cancel: (n) => `Cancel ${n}`, remove: (n) => `Remove ${n}`,
};

describe("uploads", () => {
  const setup = () => {
    const calls: { onProgress: (n: number) => void; done: () => void; fail: (e: Error) => void }[] = [];
    const upload: PlainUpload<string> = (_file, { signal, onProgress }) => new Promise((done, fail) => {
      calls.push({ onProgress, done: () => done("ok"), fail });
      signal.addEventListener("abort", () => fail(signal.reason));
    });
    const manager = createUploadManager<string>({ upload, progressIntervalMillis: 0, records: null, retries: 0 });
    show(() => {
      UploadSummary({ manager, label: "All", text: (t) => `${t.done}/${t.files} ${t.failed} failed ${t.sentBytes}/${t.totalBytes}` });
      UploadList({ uploads: manager.uploads, label: "Uploads", labels, onRemove: (u) => manager.remove(u) });
    });
    return { calls, manager };
  };
  const fileOf = (size: number, name: string) => new File([new Uint8Array(size)], name);
  const press = async (label: string) => {
    box.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
    await settle();
  };
  const buttons = () => [...box.querySelectorAll("li button")].map((b) => b.getAttribute("aria-label"));

  it("shows nothing without uploads", () => {
    setup();
    expect(box.textContent).toBe("");
  });

  it("shows progress and offers what is possible at every moment", async () => {
    // Nothing shrinks first, so what is gone is gone.
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduced-motion: reduce"), addEventListener() {}, removeEventListener() {} }));
    const { calls, manager } = setup();
    manager.add(fileOf(2048, "a.bin"));
    await settle();
    calls[0].onProgress(1024);
    flushSync();
    expect($("li").textContent).toContain("1\u00a0KB / 2\u00a0KB");
    expect([$("li progress").getAttribute("value"), buttons()]).toEqual(["0.5", ["Pause a.bin", "Cancel a.bin"]]);
    const main = $("li button");
    main.focus();
    await press("Pause a.bin");
    expect([$("li").textContent!.includes("Paused"), buttons(), document.activeElement === main]).toEqual([true, ["Resume a.bin", "Cancel a.bin"], true]);
    await press("Resume a.bin");
    calls[1].onProgress(2048);
    flushSync();
    expect([$("li progress").hasAttribute("value"), buttons()]).toEqual([false, ["Cancel a.bin"]]);
    calls[1].done();
    await settle();
    expect([$("li progress"), buttons(), $("li [role=status]").textContent]).toEqual([null, ["Remove a.bin"], "a.bin: Done"]);
    await press("Remove a.bin");
    expect(box.textContent).toBe("");
  });

  it("explains a failure in the words of the app, and sums everything up", async () => {
    const { calls, manager } = setup();
    manager.addAll([fileOf(100, "a"), fileOf(300, "b"), fileOf(50, "c")]);
    await settle();
    calls[0].done();
    calls[1].fail(new Error("too large"));
    await settle();
    await press("Cancel c");
    expect($("span").textContent).toBe("1/2 1 failed 100/400");
    const [, b, c] = box.querySelectorAll("li");
    expect([b.textContent!.includes("Failed: too large"), c.textContent!.includes("Cancelled")]).toEqual([true, true]);
    expect(b.querySelector("[role=status]")!.textContent).toBe("b: Failed: too large");
    await press("Retry b");
    expect(calls).toHaveLength(4);
  });

  it("tells speed and time once they are known", async () => {
    vi.useFakeTimers();
    const sent = mutableStateOf(0);
    const handle = { id: "1", file: fileOf(10_240, "a"), status: "uploading", get sentBytes() { return sent.value; }, get progress() { return sent.value / 10_240; }, error: null };
    show(() => UploadItem({ upload: handle as never, labels, canPause: false }));
    for (let i = 1; i <= 4; i++) {
      await vi.advanceTimersByTimeAsync(1000);
      sent.value = i * 1024;
      flushSync();
    }
    expect(box.textContent).toContain("4\u00a0KB / 10\u00a0KB · 1\u00a0KB/s · 6 s left");
    expect(box.querySelectorAll("button")).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(5000);
    flushSync();
    expect(box.textContent).not.toContain("/s");
  });

  it("lets the app draw its own picture", () => {
    const handle = { id: "1", file: png, status: "waiting", sentBytes: 0, progress: 0, error: null };
    show(() => UploadItem({ upload: handle as never, labels, isOffline: true, thumbnail: () => Text("mine") }));
    expect([box.textContent!.startsWith("mine"), box.textContent!.includes("No connection")]).toEqual([true, true]);
  });
});
