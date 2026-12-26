import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Column, Element as UiElement, Modifier, createManualFrameClock, flushSync, key, mutableStateListOf, mutableStateOf, renderComposable, renderToString,
  setFrameClock, type Composition, type ManualFrameClock,
} from "../src/framework.ts";
import { PullToRefreshBox, SwipeToDismissBox, Text, type SwipeToDismissState } from "../src/ui/index.ts";
import { pullIntent, pullOffset } from "../src/ui/gesture/pull-distance.ts";
import { isAtTop } from "../src/ui/gesture/pull-to-refresh.ts";
import { limitSwipe, releaseSwipe, type SwipeRelease } from "../src/ui/gesture/swipe-rules.ts";

let app: Composition | undefined;
let clock: ManualFrameClock;
const { animate } = Element.prototype;
beforeEach(() => {
  // Transitions of the browser take real time, so they are left out: things then change at once.
  Element.prototype.animate = undefined!;
  setFrameClock((clock = createManualFrameClock()));
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  Element.prototype.animate = animate;
  setFrameClock(null);
  vi.unstubAllGlobals();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box.firstElementChild as HTMLElement;
};
/** Lets promises go on between frames. */
const pass = async (millis: number) => {
  for (let t = 0; t < millis; t += 50) {
    clock.advanceBy(50);
    for (let i = 0; i < 4; i++) await Promise.resolve();
  }
  flushSync();
};
const buttonNamed = (name: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === name)!;

describe("pull distance", () => {
  it("follows at half speed, then slower, and never past twice the threshold", () => {
    expect([-50, 0, 80, 160].map((d) => pullOffset(d, 80))).toEqual([0, 0, 40, 80]);
    expect(pullOffset(320, 80)).toBe(120);
    expect(pullOffset(1e9, 80)).toBeLessThanOrEqual(160);
  });
  it("only takes a movement that goes down", () => {
    expect([pullIntent(1, 2), pullIntent(0, 10), pullIntent(0, -10), pullIntent(10, 9), pullIntent(2, 10)])
      .toEqual(["undecided", "pull", "scroll", "scroll", "pull"]);
  });
});

describe("PullToRefreshBox", () => {
  const labels = { refresh: "Refresh", refreshing: "Refreshing", refreshed: "Up to date" };
  const touch = (el: Element, type: string, y = 0, x = 0) => {
    const e = new Event(`touch${type}`, { bubbles: true, cancelable: true });
    Object.assign(e, { touches: type === "end" ? [] : [{ clientX: x, clientY: y }] });
    el.dispatchEvent(e);
    return e;
  };
  const setup = () => {
    const isRefreshing = mutableStateOf(false);
    const onRefresh = vi.fn(() => { isRefreshing.value = true; });
    const seen: number[] = [];
    mount(() => PullToRefreshBox({
      isRefreshing: isRefreshing.value, onRefresh, labels, indicator: (state) => { seen.push(state.distanceFraction); },
    }, () => Text("content")));
    const el = document.querySelector("[data-k-pull-button]")!.parentElement!;
    return { el, isRefreshing, onRefresh, fraction: () => { flushSync(); return seen.at(-1)!; } };
  };

  it("ignores a finger in a dialog that lies above the page", () => {
    const onRefresh = vi.fn();
    mount(() => PullToRefreshBox({ isRefreshing: false, onRefresh, labels }, () => UiElement("dialog", {}, () => Text("photo"))));
    const photo = document.querySelector("dialog")!.firstElementChild!;
    touch(photo, "start", 0);
    touch(photo, "move", 10);
    expect(touch(photo, "move", 400).defaultPrevented).toBe(false);
    touch(photo, "end");
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("refreshes when pulled far enough, and stays down until that is done", async () => {
    const { el, onRefresh, isRefreshing, fraction } = setup();
    touch(el, "start");
    expect(touch(el, "move", 10).defaultPrevented).toBe(true);
    touch(el, "move", 160);
    expect(fraction()).toBeGreaterThan(1);
    touch(el, "end");
    expect(onRefresh).toHaveBeenCalledOnce();
    await pass(1500);
    expect(fraction()).toBe(1);
    expect([el.getAttribute("aria-busy"), document.querySelector("[role=status]")!.textContent]).toEqual(["true", "Refreshing"]);
    isRefreshing.value = false;
    flushSync();
    await pass(1500);
    expect(fraction()).toBe(0);
    expect(document.querySelector("[role=status]")!.textContent).toBe("Up to date");
  });

  it("goes back when let go too early, and leaves scrolling to the page", async () => {
    const { el, onRefresh, fraction } = setup();
    touch(el, "start");
    touch(el, "move", 10);
    touch(el, "move", 60);
    touch(el, "end");
    await pass(1500);
    expect([onRefresh.mock.calls.length, fraction()]).toEqual([0, 0]);
    touch(el, "start", 100);
    expect(touch(el, "move", 80).defaultPrevented).toBe(false);
    expect(touch(el, "move", 300).defaultPrevented).toBe(false);
    const inner = el.querySelector("span")!;
    Object.defineProperty(inner, "scrollTop", { value: 5 });
    expect([isAtTop(inner), isAtTop(el)]).toEqual([false, true]);
    touch(inner, "start");
    expect(touch(inner, "move", 50).defaultPrevented).toBe(false);
  });

  it("keeps the browser from reloading for as long as it is there, and has a button for everyone else", () => {
    const { onRefresh } = setup();
    const { style } = document.documentElement;
    expect(style.getPropertyValue("overscroll-behavior-y")).toBe("contain");
    buttonNamed("Refresh").click();
    flushSync();
    buttonNamed("Refresh").click();
    expect(onRefresh).toHaveBeenCalledOnce();
    app!.dispose();
    app = undefined;
    expect(style.getPropertyValue("overscroll-behavior-y")).toBe("");
  });

  it("exports without touching the page", () => {
    expect(renderToString(() => PullToRefreshBox({ isRefreshing: false, onRefresh: () => {}, labels }, () => Text("a"))).html).toContain("Refresh");
  });
});

describe("swipe rules", () => {
  const release = (change: Partial<SwipeRelease>) => releaseSwipe({
    offset: 0, velocity: 0, width: 300, positionalThreshold: 0.4, velocityThreshold: 700, allowed: { startToEnd: true, endToStart: true }, ...change,
  });
  it("decides by distance or by speed, and a throw back always counts", () => {
    expect([release({ offset: 119 }), release({ offset: 120 }), release({ offset: -120 })]).toEqual([null, "startToEnd", "endToStart"]);
    expect([release({ offset: 20, velocity: 800 }), release({ offset: -20, velocity: 800 }), release({ offset: 250, velocity: -800 })]).toEqual(["startToEnd", null, null]);
    expect(release({ offset: 200, allowed: { startToEnd: false, endToStart: true } })).toBeNull();
  });
  it("does not move toward a side without an action", () => {
    const allowed = { startToEnd: false, endToStart: true };
    expect([limitSwipe(0, 20, 300, allowed), limitSwipe(-10, 30, 300, allowed), limitSwipe(-290, -50, 300, allowed)]).toEqual([0, 0, -300]);
  });
});

describe("SwipeToDismissBox", () => {
  const pointer = (el: Element, type: string, x: number, at: number, y = 0) => {
    const e = new PointerEvent(`pointer${type}`, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: "touch", button: 0, clientX: x, clientY: y });
    Object.defineProperty(e, "timeStamp", { value: at });
    el.dispatchEvent(e);
  };
  const swipe = (el: Element, to: number) => {
    pointer(el, "down", 0, 0);
    // Slowly, so only the distance counts.
    for (let i = 1; i <= 10; i++) pointer(el, "move", (to * i) / 10, i * 100);
    pointer(el, "up", to, 2000);
  };
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    // A swipe drops the click that comes right after it.
    await new Promise((resolve) => setTimeout(resolve, 60));
  });
  const setup = (confirm?: () => boolean | Promise<boolean>) => {
    const items = mutableStateListOf("a", "b", "c");
    const state: { current?: SwipeToDismissState } = {};
    mount(() => Column(() => {
      for (const id of items) key(id, () => SwipeToDismissBox({
        endToStart: { label: `Delete ${id}`, background: (s) => { state.current = s; Text(`bin ${id}`); }, confirm, onDismiss: () => items.remove(id) },
      }, () => Text(`row ${id}`)));
    }));
    const row = (id: string) => buttonNamed(`Delete ${id}`).closest("[data-k-swipe]")!.querySelector<HTMLElement>("span")!;
    return { items, row, state };
  };

  it("dismisses after a swipe, and goes back after a short one", async () => {
    const { items, row, state } = setup();
    swipe(row("a"), -80);
    flushSync();
    expect(document.body.textContent).toContain("bin a");
    expect(state.current!.offset).toBeLessThan(0);
    await pass(1500);
    expect([items.length, state.current!.offset, document.body.textContent!.includes("bin")]).toEqual([3, 0, false]);
    swipe(row("a"), 200);
    await pass(1500);
    expect(items.length).toBe(3);
    swipe(row("a"), -200);
    await pass(1500);
    expect([...items]).toEqual(["b", "c"]);
  });

  it("can be refused, now or later", async () => {
    let answer: (yes: boolean) => void = () => {};
    const confirm = vi.fn<() => boolean | Promise<boolean>>(() => false);
    const { items, row, state } = setup(confirm);
    swipe(row("a"), -200);
    await pass(1500);
    expect([items.length, confirm.mock.calls.length]).toEqual([3, 1]);
    confirm.mockImplementation(() => new Promise<boolean>((resolve) => { answer = resolve; }));
    swipe(row("a"), -200);
    await pass(1500);
    expect(state.current!.offset).toBe(-300);
    answer(false);
    await pass(1500);
    expect([items.length, state.current!.offset]).toEqual([3, 0]);
  });

  it("does the same with a button, and hands the focus to the next item", async () => {
    const { items } = setup();
    buttonNamed("Delete b").focus();
    buttonNamed("Delete b").click();
    await pass(1500);
    expect([...items]).toEqual(["a", "c"]);
    expect(document.activeElement).toBe(buttonNamed("Delete c"));
  });

  it("follows the finger the other way round from right to left", () => {
    const { row, state } = setup();
    document.documentElement.setAttribute("dir", "rtl");
    const real = window.getComputedStyle.bind(window);
    vi.stubGlobal("getComputedStyle", (el: Element) => new Proxy(real(el), { get: (target, name) => (name === "direction" ? "rtl" : Reflect.get(target, name)) }));
    swipe(row("a"), 80);
    document.documentElement.removeAttribute("dir");
    flushSync();
    expect(state.current!.offset).toBeLessThan(0);
    expect(state.current!.layer().translationX).toBeGreaterThan(0);
  });

  it("keeps an item whose action does not remove it", async () => {
    const read = vi.fn();
    mount(() => SwipeToDismissBox({ startToEnd: { label: "Read", background: () => Text("ok"), onDismiss: read, removes: false }, modifier: Modifier.testTag("box") }, () => Text("row")));
    buttonNamed("Read").click();
    await pass(1500);
    expect([read.mock.calls.length, document.body.textContent!.includes("row")]).toEqual([1, true]);
  });
});
