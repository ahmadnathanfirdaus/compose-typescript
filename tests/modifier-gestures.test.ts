import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AnchoredDraggableState, Box, Element, Modifier, MutableInteractionSource, anchoredDraggable, combinedClickable, detectTapGestures, draggable, draggable2D,
  flushSync, mutableStateOf, pointerInput, renderComposable, renderToString, transformable, type Composition, type TransformChange,
} from "../src/framework.ts";

let app: Composition | undefined;
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box.firstElementChild as HTMLElement;
};
const pointer = (el: globalThis.Element, type: string, x = 0, y = 0, { at, ...init }: PointerEventInit & { at?: number } = {}) => {
  const e = new PointerEvent(`pointer${type}`, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: y, ...init });
  if (at !== undefined) Object.defineProperty(e, "timeStamp", { value: at });
  el.dispatchEvent(e);
  return e;
};
const key = (el: globalThis.Element, k: string) => {
  const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};
const selection = () => document.documentElement.style.getPropertyValue("user-select");
const counts = (...mocks: { mock: { calls: unknown[] } }[]) => mocks.map((m) => m.mock.calls.length);

describe("combinedClickable", () => {
  const setup = () => {
    const [click, long] = [vi.fn(), vi.fn()];
    return { click, long, el: mount(() => Box({ modifier: combinedClickable({ onClick: click, onLongClick: long }) })) };
  };

  it("long press fires once, and drops the click and the menu that follow", () => {
    const { el, click, long } = setup();
    pointer(el, "down");
    vi.advanceTimersByTime(600);
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    el.dispatchEvent(menu);
    pointer(el, "up");
    el.click();
    expect([...counts(long, click), menu.defaultPrevented]).toEqual([1, 0, true]);
    vi.advanceTimersByTime(100);
    el.click();
    expect(click).toHaveBeenCalledOnce();
  });

  it("moving away cancels it, and the menu key works every time", () => {
    const { el, long } = setup();
    pointer(el, "down");
    pointer(el, "move", 30);
    vi.advanceTimersByTime(600);
    pointer(el, "up", 30);
    expect(long).not.toHaveBeenCalled();
    for (let i = 0; i < 2; i++) el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(long).toHaveBeenCalledTimes(2);
  });

  it("a waiting click is dropped when the element goes away", () => {
    const [click, shown] = [vi.fn(), mutableStateOf(true)];
    const el = mount(() => {
      if (shown.value) Box({ modifier: combinedClickable({ onClick: click, onDoubleClick: () => {} }) });
    });
    el.click();
    shown.value = false;
    flushSync();
    vi.advanceTimersByTime(1000);
    expect(click).not.toHaveBeenCalled();
  });
});

it("pointerInput restarts on a new key only, stops its listeners, and detects taps", () => {
  const [k, other, taps, starts, ends] = [mutableStateOf(1), mutableStateOf(0), [] as string[], vi.fn(), vi.fn()];
  const el = mount(() => {
    const n = other.value;
    Box({
      modifier: pointerInput(k.value, (scope) => {
        starts(n);
        detectTapGestures(scope, { onTap: () => taps.push("one"), onDoubleTap: () => taps.push("two"), onLongPress: () => taps.push("long") });
        return ends;
      }),
    });
  });
  for (let i = 0; i < 3; i++) el.click();
  vi.advanceTimersByTime(400);
  expect(taps).toEqual(["two", "one"]);
  other.value++;
  flushSync();
  expect(starts).toHaveBeenCalledOnce();
  k.value = 2;
  flushSync();
  expect(counts(starts, ends)).toEqual([2, 1]);
  el.click();
  vi.advanceTimersByTime(400);
  expect(taps.length).toBe(3);
});

describe("draggable", () => {
  it("starts after the slop, reports movement and speed, and drops the click", () => {
    const [deltas, stopped, click] = [[] as number[], vi.fn(), vi.fn()];
    const source = new MutableInteractionSource();
    const el = mount(() => Box({
      modifier: Modifier.clickable(click).then(draggable({ orientation: "horizontal", onDelta: (d) => deltas.push(d), onDragStopped: stopped, interactionSource: source })),
    }));
    pointer(el, "down", 0, 0, { at: 0 });
    pointer(el, "move", 2, 0, { at: 10 });
    expect([deltas.length, selection()]).toEqual([0, ""]);
    pointer(el, "move", 13, 0, { at: 20 });
    expect([source.collectIsDraggedAsState().value, selection()]).toEqual([true, "none"]);
    pointer(el, "move", 33, 5, { at: 40 });
    pointer(el, "up", 33, 5, { at: 40 });
    el.click();
    expect(deltas).toEqual([10, 20]);
    expect(stopped).toHaveBeenCalledWith(1000);
    expect(click).not.toHaveBeenCalled();
    expect([source.collectIsDraggedAsState().value, selection()]).toEqual([false, ""]);
    vi.advanceTimersByTime(100);
    el.click();
    expect(click).toHaveBeenCalledOnce();
  });

  it("leaves the other direction to the page, text fields to themselves, and stops on pointercancel", () => {
    const [onDelta, onDragStopped] = [vi.fn(), vi.fn()];
    const el = mount(() => Box({ modifier: draggable({ orientation: "horizontal", onDelta, onDragStopped }) }, () => Element("input", {})));
    const touch = { pointerType: "touch" };
    pointer(el, "down", 0, 0, touch);
    pointer(el, "move", 5, 30, touch);
    pointer(el, "move", 90, 30, touch);
    pointer(el, "up", 90, 30, touch);
    pointer(el.querySelector("input")!, "down");
    pointer(el, "move", 90);
    pointer(el, "up", 90);
    expect(onDelta).not.toHaveBeenCalled();
    pointer(el, "down", 0, 0, touch);
    pointer(el, "move", 40, 0, touch);
    pointer(el, "cancel", 40, 0, touch);
    expect(onDragStopped).toHaveBeenCalledWith(0);
    expect(selection()).toBe("");
    pointer(el, "move", 80, 0, touch);
    expect(onDelta).toHaveBeenCalledOnce();
  });

  it("only the inner one of two follows the pointer", () => {
    const [outer, inner] = [vi.fn(), vi.fn()];
    const el = mount(() => Box({ modifier: draggable2D({ onDelta: outer }) }, () => Box({ modifier: draggable2D({ onDelta: inner }) })));
    pointer(el.firstElementChild!, "down");
    for (const x of [20, 40]) pointer(el.firstElementChild!, "move", x);
    pointer(el.firstElementChild!, "up", 40);
    expect(counts(outer, inner)).toEqual([0, 2]);
  });

  it("works with arrow keys, and ends cleanly when removed halfway", () => {
    const [deltas, stopped, on] = [[] as number[], vi.fn(), mutableStateOf(true)];
    const el = mount(() => Box({ modifier: draggable({ orientation: "vertical", reverseDirection: true, enabled: on.value, keyboardStep: 10, onDelta: (d) => deltas.push(d), onDragStopped: stopped }) }));
    expect(el.tabIndex).toBe(0);
    expect(key(el, "ArrowDown").defaultPrevented).toBe(true);
    expect(key(el, "ArrowRight").defaultPrevented).toBe(false);
    expect(deltas).toEqual([-10]);
    pointer(el, "down");
    pointer(el, "move", 0, 40);
    on.value = false;
    flushSync();
    expect(stopped).toHaveBeenCalledTimes(2);
    expect([selection(), el.hasAttribute("tabindex")]).toEqual(["", false]);
  });
});

describe("anchoredDraggable", () => {
  type Value = "closed" | "half" | "open";
  const make = (extra = {}) => new AnchoredDraggableState<Value>({ initialValue: "closed", anchors: { closed: 0, half: 100, open: 300 }, ...extra });

  it("settles by distance, or by speed", async () => {
    const s = make();
    const letGo = async (delta: number, velocity = 0) => {
      s.startDrag();
      s.dispatchRawDelta(delta);
      void s.settle(velocity);
      await vi.advanceTimersByTimeAsync(400);
      return [s.currentValue, s.offset];
    };
    expect(await letGo(40)).toEqual(["closed", 0]);
    expect(await letGo(60)).toEqual(["half", 100]);
    expect(await letGo(20, 500)).toEqual(["open", 300]);
    expect(await letGo(-20, -500)).toEqual(["half", 100]);
    s.startDrag();
    s.dispatchRawDelta(9999);
    expect([s.offset, s.targetValue, s.progress("closed", "open")]).toEqual([300, "open", 1]);
  });

  it("resolves animateTo when it arrives", async () => {
    const s = make();
    const arrived = vi.fn();
    void s.animateTo("open").then(arrived);
    await vi.advanceTimersByTimeAsync(100);
    expect(arrived).not.toHaveBeenCalled();
    expect(s.offset).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(300);
    expect(arrived).toHaveBeenCalledOnce();
  });

  it("asks first, follows new anchors, and is right in exported HTML", async () => {
    const s = make({ initialValue: "half", confirmValueChange: (v: Value) => v !== "open" });
    expect(renderToString(() => Box({ modifier: Modifier.graphicsLayer(() => ({ translationX: s.offset })) })).html).toContain("translate(100px,0px)");
    s.startDrag();
    s.dispatchRawDelta(150);
    void s.settle(0);
    await vi.advanceTimersByTimeAsync(400);
    expect(s.currentValue).toBe("half");
    s.updateAnchors({ closed: 0, half: 50, open: 80 });
    expect(s.offset).toBe(50);
  });

  it("goes from value to value with the keyboard, and with a drag on the element", async () => {
    const s = make();
    const el = mount(() => Box({ modifier: anchoredDraggable(s, { orientation: "horizontal" }) }));
    key(el, "ArrowRight");
    expect([s.targetValue, s.isAnimationRunning]).toEqual(["half", true]);
    key(el, "ArrowRight");
    await vi.advanceTimersByTimeAsync(400);
    expect(s.currentValue).toBe("open");
    key(el, "Home");
    await vi.advanceTimersByTimeAsync(400);
    expect([s.currentValue, s.isAnimationRunning]).toEqual(["closed", false]);
    pointer(el, "down", 0, 0, { at: 0 });
    pointer(el, "move", 83, 0, { at: 1000 });
    pointer(el, "up", 83, 0, { at: 2000 });
    await vi.advanceTimersByTimeAsync(400);
    expect(s.currentValue).toBe("half");
  });
});

describe("transformable", () => {
  const setup = (canPan = true) => {
    const [changes, ends] = [[] as TransformChange[], vi.fn()];
    const el = mount(() => Box({ modifier: transformable({ canPan, onTransform: (c) => changes.push(c), onEnd: ends }) }));
    return { changes, ends, el };
  };

  it("pinches, turns, and moves with two fingers", () => {
    const { el, changes, ends } = setup();
    const second = { pointerId: 2, pointerType: "touch", isPrimary: false };
    pointer(el, "down", 0, 0, { pointerType: "touch" });
    pointer(el, "down", 100, 0, second);
    pointer(el, "move", 200, 0, second);
    expect(changes[0]).toEqual({ zoom: 2, pan: { x: 50, y: 0 }, rotation: 0, centroid: { x: 100, y: 0 } });
    pointer(el, "move", 0, 200, second);
    expect([changes[1].zoom, Math.round(changes[1].rotation)]).toEqual([1, 90]);
    pointer(el, "up", 0, 200, second);
    pointer(el, "up");
    expect(ends).toHaveBeenCalledOnce();
  });

  it("one finger moves only when allowed", () => {
    for (const allowed of [true, false]) {
      const { el, changes } = setup(allowed);
      pointer(el, "down");
      for (const x of [20, 30]) pointer(el, "move", x);
      pointer(el, "up", 30);
      expect(changes.map((c) => c.pan.x)).toEqual(allowed ? [10] : []);
      app!.dispose();
    }
  });

  it("zooms with ctrl + wheel and with keys, and leaves the plain wheel to the page", () => {
    const { el, changes } = setup();
    const wheel = (ctrlKey: boolean) => {
      const e = new WheelEvent("wheel", { deltaY: -10, cancelable: true });
      Object.defineProperty(e, "ctrlKey", { value: ctrlKey });
      el.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect([wheel(true), wheel(false)]).toEqual([true, false]);
    expect(changes[0].zoom).toBeCloseTo(Math.exp(0.1));
    key(el, "-");
    key(el, "ArrowLeft");
    expect([changes[1].zoom, changes[2].pan]).toEqual([1 / 1.2, { x: 40, y: 0 }]);
  });
});
