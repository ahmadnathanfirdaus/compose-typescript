import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Box, Element, LinearEasing, Modifier, animateColorAsState, animateDpAsState, animateFloatAsState, animateIntAsState, animateValueAsState,
  OffsetConverter, animatedStyle, createManualFrameClock, flushSync, mutableStateOf, rememberInfiniteTransition, renderComposable, renderToString,
  setFrameClock, tween, infiniteRepeatable, updateTransition, type Composition, type ManualFrameClock, type State, type Transition,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { countRuns } from "../src/testing/index.ts";

let clock: ManualFrameClock;
let app: Composition | undefined;
beforeEach(() => setFrameClock((clock = createManualFrameClock())));
afterEach(() => {
  app?.dispose();
  app = undefined;
  setFrameClock(null);
  vi.unstubAllGlobals();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  app = renderComposable(box, content);
  return box;
};
const linear = tween(100, { easing: LinearEasing });
const settle = async () => {
  await Promise.resolve();
  await Promise.resolve();
  flushSync();
};

describe("animate*AsState", () => {
  it("starts at the first target, follows changes, and reports the end", async () => {
    const target = mutableStateOf(0);
    const finishedListener = vi.fn();
    const box = mount(() => Text(String(animateFloatAsState(target.value, { animationSpec: linear, finishedListener }).value)));
    expect([box.textContent, clock.isActive]).toEqual(["0", false]);
    target.value = 10;
    flushSync();
    clock.advanceBy(50);
    flushSync();
    expect(Number(box.textContent)).toBeCloseTo(5);
    target.value = 0;
    flushSync();
    clock.advanceBy(100);
    await settle();
    expect(box.textContent).toBe("0");
    expect(finishedListener.mock.calls).toEqual([[0]]);
  });

  it("handles pixels, whole numbers, colors, and inline vectors", () => {
    const on = mutableStateOf(false);
    let read!: State<unknown>[];
    mount(() => {
      const p = { animationSpec: linear };
      read = [
        animateDpAsState(on.value ? 8 : 0, p), animateIntAsState(on.value ? 9 : 0, p), animateColorAsState(on.value ? "red" : "var(--ui-colors-primary)", p),
        animateValueAsState({ x: on.value ? 1 : 0, y: 0 }, OffsetConverter, p),
      ];
    });
    const values = () => read.map((s) => s.value);
    expect(values()).toEqual([0, 0, "var(--ui-colors-primary)", { x: 0, y: 0 }]);
    on.value = true;
    flushSync();
    clock.advanceBy(50);
    expect(values()).toEqual([4, 5, "color-mix(in oklab, red 50%, var(--ui-colors-primary))", { x: 0.5, y: 0 }]);
    clock.advanceBy(50);
    expect(values()).toEqual([8, 9, "red", { x: 1, y: 0 }]);
  });

  it("labels keep animations apart when one disappears", () => {
    const first = mutableStateOf(true);
    let b!: State<number>;
    mount(() => {
      if (first.value) animateFloatAsState(1, { label: "a" });
      b = animateFloatAsState(5, { label: "b" });
    });
    const before = b;
    first.value = false;
    flushSync();
    expect(b).toBe(before);
    expect(clock.isActive).toBe(false);
  });

  it("exports the target and stops with its composable", () => {
    expect(renderToString(() => Text(String(animateFloatAsState(3).value))).html).toContain(">3<");
    const [shown, target] = [mutableStateOf(true), mutableStateOf(0)];
    mount(() => {
      if (shown.value) Text(String(animateFloatAsState(target.value).value));
    });
    target.value = 1;
    flushSync();
    expect(clock.isActive).toBe(true);
    shown.value = false;
    flushSync();
    expect(clock.isActive).toBe(false);
  });
});

describe("values read outside composition", () => {
  it("animatedStyle writes every frame without rerunning a composable", async () => {
    const on = mutableStateOf(false);
    const box = mount(() => {
      const width = animateFloatAsState(on.value ? 100 : 0, { animationSpec: linear });
      Box({ modifier: Modifier.padding(4).then(animatedStyle(() => ({ "--w": `${Math.round(width.value)}px` }))) });
    });
    const style = () => (box.firstElementChild as HTMLElement).style.getPropertyValue("--w");
    expect(style()).toBe("0px");
    on.value = true;
    flushSync();
    const seen: string[] = [];
    const runs = await countRuns(async () => {
      for (let i = 0; i < 4; i++) {
        clock.advanceBy(25);
        await Promise.resolve();
        seen.push(style());
      }
    });
    expect(seen).toEqual(["25px", "50px", "75px", "100px"]);
    expect(runs.total).toBe(0);
  });

  it("is part of the exported HTML", () => {
    expect(renderToString(() => Box({ modifier: animatedStyle(() => ({ color: animateRed.value })) })).html).toContain('style="color:red"');
  });
  const animateRed = { value: "red" };
});

describe("updateTransition", () => {
  it("moves several values together and knows when all have arrived", async () => {
    const open = mutableStateOf(false);
    let t!: Transition<boolean>;
    let angle!: State<number>;
    let tint!: State<string>;
    const segments: unknown[] = [];
    mount(() => {
      t = updateTransition(open.value, { label: "menu" });
      angle = t.animateFloat((o) => (o ? 180 : 0), { label: "angle", transitionSpec: (s) => { segments.push(s); return linear; } });
      tint = t.animateColor((o) => (o ? "red" : "blue"), { transitionSpec: () => tween(200, { easing: LinearEasing }) });
    });
    expect([t.currentState, t.isRunning, angle.value, tint.value]).toEqual([false, false, 0, "blue"]);
    open.value = true;
    flushSync();
    clock.advanceBy(100);
    await settle();
    expect(segments).toEqual([{ initialState: false, targetState: true }]);
    expect([angle.value, tint.value]).toEqual([180, "color-mix(in oklab, red 50%, blue)"]);
    expect([t.currentState, t.targetState, t.isRunning]).toEqual([false, true, true]);
    clock.advanceBy(100);
    await settle();
    expect([t.currentState, t.isRunning, tint.value]).toEqual([true, false, "red"]);
  });

  it("completes when nothing needs to move, or when the moving value is removed", async () => {
    const [state, withValue] = [mutableStateOf(0), mutableStateOf(true)];
    let t!: Transition<number>;
    mount(() => {
      t = updateTransition(state.value);
      if (withValue.value) t.animateFloat((s) => (s === 2 ? 1 : 0));
    });
    state.value = 1;
    flushSync();
    await settle();
    expect([t.currentState, t.isRunning]).toEqual([1, false]);
    state.value = 2;
    flushSync();
    await settle();
    expect(t.isRunning).toBe(true);
    withValue.value = false;
    flushSync();
    expect([t.currentState, t.isRunning]).toEqual([2, false]);
  });
});

describe("rememberInfiniteTransition", () => {
  const Pulse = (out: (s: State<number>) => void) => {
    const infinite = rememberInfiniteTransition("pulse");
    out(infinite.animateFloat(0, 10, { animationSpec: infiniteRepeatable(linear) }));
    Element("i");
  };
  it("runs until it leaves", () => {
    const shown = mutableStateOf(true);
    let value!: State<number>;
    mount(() => { if (shown.value) Pulse((s) => { value = s; }); });
    clock.advanceBy(1050);
    expect(value.value).toBeCloseTo(5);
    shown.value = false;
    flushSync();
    expect(clock.isActive).toBe(false);
  });
  it("stands still at its initial value with reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {} }));
    let value!: State<number>;
    mount(() => Pulse((s) => { value = s; }));
    clock.advanceBy(150);
    expect(value.value).toBe(0);
  });
});
