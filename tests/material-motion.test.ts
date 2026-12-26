import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BasicCheckbox, Element, flushSync, Modifier, mutableStateOf, type Content } from "../src/framework.ts";
import { Button, Collapse, Fade, Grow, IconButton, Paper, ripple, Slide, SvgIcon, Typography, Zoom } from "../src/material/index.ts";
import { fakeAnimations, type FakeAnimations } from "./fake-animations.ts";
import { disposeAll, render, show } from "./material-looks.ts";

let animations: FakeAnimations;
beforeEach(() => { animations = fakeAnimations(); });
afterEach(() => { disposeAll(); animations.restore(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const SHOWN = "data-m-pressed";
const save = () => Typography("Save");
const lessMotion = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduced-motion"), addEventListener: () => {}, removeEventListener: () => {} }));

describe("ripple()", () => {
  const pointer = (type: string, target: Element, o: PointerEventInit = {}) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0, pointerType: "mouse", ...o }));
  const button = (content = () => Button({}, save)) => show(content).querySelector("button")!;

  it("costs an attribute until somebody presses", () => {
    const { html, css } = render(() => Button({}, save));
    expect(html).toContain('data-m-ripple=""');
    expect(html).not.toContain(SHOWN);
    expect(css).toContain(`[${SHOWN}]::before`);
    button();
    expect(animations.all).toHaveLength(0);
  });
  it("starts at the pointer, fades when it is released, and leaves nothing", async () => {
    const el = button();
    el.getBoundingClientRect = () => new DOMRect(10, 20, 60, 40);
    pointer("pointerdown", el, { clientX: 20, clientY: 30 });
    expect(el.hasAttribute(SHOWN)).toBe(true);
    const [grow] = animations.all;
    expect(grow.options).toMatchObject({ pseudoElement: "::before", duration: 550 });
    expect(grow.frames.map((frame) => frame.clipPath)).toEqual(["circle(0px at 10px 10px)", `circle(${Math.hypot(50, 30) + 1}px at 10px 10px)`]);
    pointer("pointerup", el);
    expect(animations.all[1].frames.at(-1)).toMatchObject({ opacity: 0 });
    await animations.finish();
    expect(el.hasAttribute(SHOWN)).toBe(false);
  });
  it("starts in the middle of an icon button", () => {
    const el = button(() => IconButton({ contentDescription: "Delete" }, () => SvgIcon("M1 1z")));
    el.getBoundingClientRect = () => new DOMRect(0, 0, 40, 40);
    pointer("pointerdown", el, { clientX: 1, clientY: 1 });
    expect(animations.all[0].frames[1].clipPath).toBe("circle(20px at 20px 20px)");
  });
  it.each([[" ", "Space"], ["Enter", "Enter"]])("works with the key %j", (key) => {
    const el = button();
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, repeat: true }));
    expect(animations.all).toHaveLength(1);
    el.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
    expect(animations.all).toHaveLength(2);
  });
  it("is not shown for another key, another button of the mouse, or something that is off", () => {
    const el = button();
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    pointer("pointerdown", el, { button: 2 });
    disposeAll();
    pointer("pointerdown", button(() => Button({ enabled: false }, save)));
    disposeAll();
    pointer("pointerdown", button(() => Button({ loading: true }, save)));
    expect(animations.all).toHaveLength(0);
  });
  it("belongs to the button inside of a card, and not to both", () => {
    const box = show(() => Paper({ modifier: Modifier.clickable(() => {}).then(ripple()) }, () => { Element("i"); Button({}, save); Element("input"); }));
    pointer("pointerdown", box.querySelector("button")!);
    pointer("pointerdown", box.querySelector("input")!);
    expect(animations.all.map(({ target }) => target.localName)).toEqual(["button"]);
    pointer("pointerdown", box.querySelector("i")!);
    expect(animations.all.at(-1)!.target).toBe(box.firstElementChild);
  });
  it("goes around a checkbox that is inside of its element", () => {
    const box = show(() => Element("span", { modifier: ripple({ centered: true, color: "teal" }) }, () => BasicCheckbox({ checked: false, onCheckedChange: () => {} })));
    pointer("pointerdown", box.querySelector("input")!);
    expect(animations.all[0].target).toBe(box.querySelector("[data-m-ripple]"));
  });
  it("waits for a finger that may be about to scroll, but shows a short tap", () => {
    vi.useFakeTimers();
    const el = button();
    // Presses of other tests that nobody ended are over now, too.
    const own = () => animations.all.filter(({ target }) => target === el);
    pointer("pointerdown", el, { pointerType: "touch" });
    pointer("pointercancel", el);
    vi.advanceTimersByTime(200);
    expect(own()).toHaveLength(0);
    pointer("pointerdown", el, { pointerType: "touch" });
    pointer("pointerup", el);
    expect(own()).toHaveLength(2);
  });
  it("stays while the button is composed again", () => {
    const n = mutableStateOf(0);
    const el = button(() => Button({ onClick: () => { n.value++; } }, () => Typography(n.value)));
    pointer("pointerdown", el);
    el.click();
    flushSync();
    expect([el.textContent, el.hasAttribute(SHOWN)]).toEqual(["1", true]);
  });
  it("is not there for people who asked for less motion", () => {
    lessMotion();
    const el = button();
    pointer("pointerdown", el);
    expect([animations.all.length, el.hasAttribute(SHOWN)]).toEqual([0, false]);
  });
});

describe.each<[string, (open: boolean, content: Content) => void, properties: string[]]>([
  ["Fade", Fade, ["opacity"]], ["Grow", Grow, ["opacity", "scale"]], ["Zoom", Zoom, ["scale"]], ["Slide", Slide, ["translate"]], ["Collapse", Collapse, ["height", "opacity"]],
])("%s", (_, transition, properties) => {
  const setUp = (isOpen: boolean) => {
    const open = mutableStateOf(isOpen);
    const box = show(() => transition(open.value, () => Typography("Inside")));
    const turn = async (value: boolean) => { open.value = value; flushSync(); await Promise.resolve(); };
    return { box, turn };
  };
  it("is there from the start without moving, also in exported HTML, and nothing is there while it is closed", () => {
    expect(render(() => transition(true, () => Typography("Inside"))).html).toContain("Inside");
    expect(render(() => transition(false, () => Typography("Inside"))).html).toBe("");
    setUp(true);
    expect(animations.all).toHaveLength(0);
  });
  it("moves in and out, cannot be used while it leaves, and is gone after that", async () => {
    const { box, turn } = setUp(false);
    await turn(true);
    expect(animations.all.flatMap(({ frames }) => Object.keys(frames[0])).filter((name) => ["opacity", "scale", "translate", "height"].includes(name)).sort()).toEqual(properties);
    await animations.finish();
    await turn(false);
    expect(box.firstElementChild!.hasAttribute("inert")).toBe(true);
    await animations.finish();
    flushSync();
    expect(box.textContent).toBe("");
  });
});

describe("the speed of transitions", () => {
  const durationsOf = async (content: (open: boolean) => void) => {
    const open = mutableStateOf(false);
    show(() => content(open.value));
    open.value = true;
    flushSync();
    await Promise.resolve();
    return animations.all.map(({ options }) => options.duration);
  };
  it("comes from the theme around it", async () => {
    const faster = Modifier.style({ "--material-motion-enteringScreen": "90ms" });
    expect(await durationsOf((open) => Fade(open, save, { modifier: faster }))).toEqual([90]);
  });
  it("can be given for each way", async () => expect(await durationsOf((open) => Zoom(open, save, { timeout: { enter: 40, exit: 80 } }))).toEqual([40]));
  it("grows with the height for Grow", async () => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100);
    // 4 + 15 * (100 / 36) ^ 0.25 + 100 / 36 / 5, times 10. The size is there after two thirds of it.
    expect(await durationsOf((open) => Grow(open, save))).toEqual([239, 239 * 0.666]);
    vi.restoreAllMocks();
  });
});
