import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, Modifier, mutableStateOf, renderToString, type ModifierChain } from "../src/framework.ts";
import { rememberQrScanner, type QrScannerState } from "../src/qr/index.ts";
import { createFakePermissions, createFakeQrCamera, type FakeQrCamera, type FakeQrCameraOptions } from "../src/qr/testing.ts";
import { createFakeVibration } from "../src/device/testing.ts";
import { STYLE_ID } from "../src/style/css-registry.ts";
import { ComposeUiTheme } from "../src/ui/index.ts";
import { QrScanner, QrScannerDefaults, QrScannerDialog, type QrScannerProps } from "../src/ui/qr/index.ts";
import { cleanUp, settle, show } from "./device-screen.ts";

const { labels } = QrScannerDefaults;
let rules: string[] = [];
let camera!: FakeQrCamera;
let scanner!: QrScannerState;
beforeEach(() => {
  vi.spyOn(CSSStyleSheet.prototype, "insertRule").mockImplementation((rule) => rules.push(rule));
});
afterEach(() => {
  cleanUp();
  vi.restoreAllMocks();
});

const PHONE: FakeQrCameraOptions = { cameras: [{ label: "Back", facing: "back", torch: true, zoom: { min: 1, max: 8, step: 0.1 } }, { label: "Front", facing: "front" }] };
type State = "off" | "refused" | "on" | "paused";
const draw = async (look: Partial<QrScannerProps> = {}, state: State = "off", { fake = PHONE, around = (content: () => void) => content() }: { fake?: FakeQrCameraOptions; around?: (content: () => void) => void } = {}) => {
  document.getElementById(STYLE_ID)?.remove();
  rules = [];
  camera = createFakeQrCamera({ ...fake, ...(state === "refused" && { permissions: createFakePermissions({ camera: "denied" }) }) });
  const box = await show(() => {
    scanner = rememberQrScanner({ framesPerSecond: 60, onScan: () => {} });
    around(() => QrScanner({ scanner, ...look }));
  });
  if (state === "off") return box;
  button(box, labels.start).click();
  await vi.waitFor(() => expect(scanner.isActive || scanner.error).toBeTruthy());
  await settle();
  if (state === "refused") return box;
  await camera.show("https://example.com");
  if (state === "paused") scanner.pause();
  await settle();
  return box;
};
const button = (box: ParentNode, name: string): HTMLButtonElement =>
  [...box.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === name) ?? expect.fail(`There is no button "${name}"`);
const spoken = (box: ParentNode) => [...box.querySelectorAll("[role=status]")].map((el) => el.textContent).filter(Boolean);

const CASES: Record<State, { colors: string[]; parts: string[] }> = {
  off: { colors: ["container", "content", "icon"], parts: ["icon", "text", "startButton", "imageButton"] },
  refused: { colors: ["container", "error", "icon"], parts: ["icon", "text", "startButton", "imageButton"] },
  on: { colors: ["frame", "scrim", "mark", "controls"], parts: ["frame", "mark", "status", "controls", "button"] },
  paused: { colors: ["frame", "scrim", "mark", "controls"], parts: ["startButton", "frame", "mark", "status", "controls", "button"] },
};
const colorOf = (i: number) => `rgb(11 22 ${i + 100})`;
const marked = (name: string): ModifierChain => Modifier.attr("data-own", name).background("rgb(9 8 7)");
const lookOf = ({ colors, parts }: (typeof CASES)[State]) => ({
  shape: 3, textStyle: { fontFamily: "Own" }, contentPadding: 7,
  colors: Object.fromEntries(colors.map((name, i) => [name, colorOf(i)])), parts: Object.fromEntries(parts.map((name) => [name, Modifier.attr("data-own", name)])),
});
const missing = (state: State): string[] => {
  const css = rules.join("\n");
  const { colors, parts } = CASES[state];
  return [
    ...colors.filter((_, i) => !css.includes(colorOf(i))).map((name) => `color ${name}`), ...parts.filter((name) => !document.querySelector(`[data-own="${name}"]`)).map((name) => `part ${name}`),
    ...(css.includes("border-radius:3px") ? [] : ["shape"]), ...(css.includes("font-family:Own") ? [] : ["textStyle"]), ...(state === "on" || state === "paused" || /padding[\w-]*:7px/.test(css) ? [] : ["contentPadding"]),
  ];
};
const declarationsOf = (el: Element): string[] =>
  [...el.classList].flatMap((name) => rules.filter((rule) => rule.includes(`.${name}`)).map((rule) => /\{([\w-]+:[^{}]*)\}+$/.exec(rule)?.[1] ?? ""));
const meaningOf = (box: HTMLElement): string[] => [...box.querySelectorAll("*")].map((el) =>
  [el.tagName, ...[...el.attributes].filter((a) => /^(role|type|tabindex|disabled|for|aria-(?!controls|labelledby|describedby).*)$/.test(a.name)).map((a) => `${a.name}=${a.value}`).sort()].join(" "));

describe.each(Object.keys(CASES) as State[])("QrScanner, %s", (state) => {
  it("takes corners, text, distances, colors, and parts", async () => {
    await draw(lookOf(CASES[state]), state);
    expect(missing(state)).toEqual([]);
  });

  it("takes them from ComposeUiTheme({ components }) as well", async () => {
    await draw({}, state, { around: (content) => ComposeUiTheme({ components: { qrScanner: lookOf(CASES[state]) } }, content) });
    expect(missing(state)).toEqual([]);
  });

  it("lets what is given win in every state", async () => {
    const { parts } = CASES[state];
    await draw({ parts: Object.fromEntries(parts.map((name) => [name, marked(name)])) }, state);
    const own = document.querySelectorAll("[data-own]");
    expect(own.length).toBeGreaterThanOrEqual(parts.length);
    for (const el of own) expect(declarationsOf(el).filter((d) => /^background(-color)?:/.test(d) && d !== "background:rgb(9 8 7)"), el.getAttribute("data-own")!).toEqual([]);
  });

  it("gives `modifier` to its outermost element, and keeps names and roles", async () => {
    const before = meaningOf(await draw({}, state));
    cleanUp();
    const box = await draw({ ...lookOf(CASES[state]), modifier: Modifier.id("outermost") }, state);
    expect(box.firstElementChild!.id).toBe("outermost");
    expect(meaningOf(box)).toEqual(before);
  });

  it("has no color, duration, or corner of its own", async () => {
    await draw({}, state);
    const css = rules.filter((rule) => !rule.startsWith("@layer k.reset") && !/forced-colors/.test(rule)).join("\n").replace(/rgb\(0 0 0\s?\/\s?[\d.]+\)|#000\b/g, "");
    expect(css.match(/#[0-9a-f]{3,8}\b(?![^{]*\{)|\brgba?\([^)]*\)|\bhsla?\([^)]*\)|(?<=[:, (])(white|black|red|orange|gr[ae]y|silver)(?=[;,) }])/gi) ?? []).toEqual([]);
    const corners = [...css.matchAll(/border-radius:([^;}]+)/g)].map((m) => m[1]).filter((v) => !/var\(|^(0|0px|50%|inherit|1px|4px|none)$/.test(v));
    const times = [...css.matchAll(/transition(?:-duration)?:([^;}]+)/g)].map((m) => m[1]).filter((v) => /\b\d*\.?\d+m?s\b/.test(v));
    expect([corners, times]).toEqual([[], []]);
  });
});

describe("QrScanner", () => {
  it("is the same in exported HTML and in the browser", async () => {
    const { html } = renderToString(() => QrScanner({ scanner: rememberQrScanner({ onScan: () => {} }) }));
    const box = document.createElement("div");
    box.innerHTML = html;
    expect(box.textContent).toContain(labels.start);
    expect(box.querySelector("video")).toBeNull();
    expect(box.querySelector("[role=group]")!.getAttribute("aria-label")).toBe(labels.scanner);
  });

  it("says what happens, once, for people who do not see the picture", async () => {
    const box = await draw({}, "off");
    expect(spoken(box)).toEqual([]);
    button(box, labels.start).click();
    await vi.waitFor(() => expect(scanner.isActive).toBe(true));
    await camera.show();
    await settle();
    await vi.waitFor(() => expect(spoken(box)).toEqual([labels.aim]));
    // The button that was pressed is gone, and the focus is not lost with it.
    expect(document.activeElement?.getAttribute("aria-label")).toBe(labels.scanner);
    await camera.show("https://example.com");
    await settle();
    await settle();
    expect(spoken(box)).toEqual([labels.found]);
    // The words on the picture say the same, and are not read twice.
    expect(box.querySelector("video")!.getAttribute("aria-label")).toBe(labels.picture);
    expect([...box.querySelectorAll("[aria-hidden=true]")].some((el) => el.textContent === labels.found)).toBe(true);
  });

  it("explains why the camera is off, and leaves the way with a picture", async () => {
    const box = await draw({}, "refused");
    expect(box.textContent).toContain(labels.error.denied);
    expect(spoken(box)).toEqual([labels.error.denied]);
    button(box, labels.retry);
    button(box, labels.chooseImage);
  });

  it("offers no button that cannot work: on a page without https only pictures are left", async () => {
    camera = createFakeQrCamera();
    Object.defineProperty(window, "isSecureContext", { value: false, configurable: true });
    const box = await show(() => QrScanner({ scanner: rememberQrScanner({ onScan: () => {} }) }));
    expect(box.textContent).toContain(labels.error.insecure);
    expect([...box.querySelectorAll("button")].map((b) => b.textContent)).toEqual([labels.chooseImage]);
  });

  it("shows what this camera can do: light, zoom, and another camera", async () => {
    const box = await draw({}, "on");
    const light = button(box, labels.light);
    light.click();
    await settle();
    expect([scanner.camera.isTorchOn, light.getAttribute("aria-pressed")]).toEqual([true, "true"]);
    const zoom = box.querySelector<HTMLInputElement>(`input[aria-label="${labels.zoom}"]`)!;
    expect([zoom.min, zoom.max, zoom.getAttribute("aria-valuetext")]).toEqual(["1", "8", "1×"]);
    button(box, labels.otherCamera).click();
    await vi.waitFor(() => expect(scanner.camera.facing).toBe("front"));
    await settle();
    expect(box.querySelector(`[aria-label="${labels.light}"]`)).toBeNull();
    cleanUp();
    const plain = await draw({ imagePicker: false }, "on", { fake: { cameras: [{ label: "Webcam" }] } });
    expect(plain.querySelectorAll("button, select, input")).toHaveLength(0);
    cleanUp();
    const many = await draw({}, "on", { fake: { cameras: ["Back", "Wide", "Front"].map((label, i) => ({ label, facing: i < 2 ? "back" as const : "front" as const })) } });
    const list = many.querySelector("select")!;
    expect([list.getAttribute("aria-label"), [...list.options].map((o) => o.text)]).toEqual([labels.cameras, ["Back", "Wide", "Front"]]);
  });

  it("reads a picture, and says when there is no code in it", async () => {
    const box = await draw({}, "off");
    const empty = new File(["x"], "empty.jpg", { type: "image/jpeg" });
    button(box, labels.chooseImage).click();
    const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
    expect(input.accept).toBe("image/*");
    Object.defineProperty(input, "files", { value: [empty] });
    input.dispatchEvent(new Event("change"));
    await vi.waitFor(() => expect(scanner.imageProblem).toBe("no-code"));
    await settle();
    expect(box.textContent).toContain(labels.noCodeInImage);
  });

  it("vibrates for a code, unless it should not", async () => {
    const vibration = createFakeVibration();
    await draw({}, "on");
    expect(vibration.patterns).toHaveLength(1);
    cleanUp();
    const silent = createFakeVibration();
    await draw({ haptics: false }, "on");
    expect(silent.patterns).toHaveLength(0);
  });

  it("goes on after a pause, and stops the camera when it leaves", async () => {
    const box = await draw({}, "paused");
    button(box, labels.resume).click();
    await settle();
    expect(scanner.isPaused).toBe(false);
    expect(box.querySelector("video")).toBeTruthy();
    expect(camera.running).toHaveLength(1);
    cleanUp();
    expect(camera.running).toEqual([]);
  });

  it("takes other words", async () => {
    const box = await draw({ labels: { start: "Los", chooseImage: "Bild" } }, "off");
    expect([...box.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Los", "Bild"]);
  });
});

describe("QrScannerDialog", () => {
  it("turns the camera on when it opens, and off when it closes", async () => {
    camera = createFakeQrCamera(PHONE);
    const open = mutableStateOf(false);
    await show(() => {
      scanner = rememberQrScanner({ framesPerSecond: 60, onScan: () => {} });
      QrScannerDialog({ open: open.value, onDismissRequest: () => { open.value = false; }, scanner });
    });
    expect([scanner.isActive, document.querySelector("video")]).toEqual([false, null]);
    open.value = true;
    flushSync();
    await vi.waitFor(() => expect(scanner.isActive).toBe(true));
    await settle();
    const dialog = document.querySelector("dialog")!;
    expect(dialog.getAttribute("aria-label")).toBe(labels.scanner);
    button(dialog, labels.close).click();
    flushSync();
    expect([open.value, scanner.isActive, camera.running]).toEqual([false, false, []]);
    open.value = true;
    flushSync();
    await vi.waitFor(() => expect(scanner.isActive).toBe(true));
  });
});
