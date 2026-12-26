import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AnimatedContent, AnimatedVisibility, Box, Crossfade, ExitTransition, LinearEasing, Modifier, animateContentSize, expandVertically, fadeIn,
  fadeOut, flushSync, mutableStateOf, renderComposable, renderToString, scaleIn, shrinkVertically, slideInHorizontally, slideOutHorizontally,
  spring, tween, type Composition,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";

/** happy-dom has no Web Animations, so this records what the browser would be asked to run. */
class FakeAnimation {
  onfinish: (() => void) | null = null;
  playState = "running";
  finished: Promise<unknown>;
  effect: { target: Element | null };
  private settle!: { resolve: (v: unknown) => void; reject: (e: unknown) => void };
  constructor(readonly target: Element, readonly frames: Record<string, string>[], readonly options: KeyframeAnimationOptions) {
    this.effect = { target };
    this.finished = new Promise((resolve, reject) => { this.settle = { resolve, reject }; });
    this.finished.catch(() => {});
  }
  finish() { this.playState = "finished"; this.settle.resolve(this); this.onfinish?.(); }
  cancel() { this.playState = "idle"; this.settle.reject(new Error("cancelled")); }
}
let animations: FakeAnimation[] = [];
let app: Composition | undefined;
const on = (prop: string) => animations.filter((a) => prop in a.frames[0]);
const running = () => animations.filter((a) => a.playState === "running");

beforeEach(() => {
  animations = [];
  Element.prototype.animate = function (this: Element, frames: any, options: any) {
    const a = new FakeAnimation(this, frames, options);
    animations.push(a);
    return a as unknown as Animation;
  };
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  delete (Element.prototype as Partial<Element>).animate;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  return box;
};
const settle = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
  flushSync();
};
/** What the browser would report while an animation is halfway. */
const pretendStyle = (values: () => Record<string, string>) => {
  const real = window.getComputedStyle.bind(window);
  vi.stubGlobal("getComputedStyle", (el: Element) => {
    const base = real(el);
    return new Proxy({}, { get: (_, name: string) => values()[name] ?? (base as any)[name] });
  });
};

describe("AnimatedVisibility", () => {
  it("does not animate what is there from the start, and exports plain HTML", () => {
    mount(() => AnimatedVisibility(true, () => Text("a")));
    expect(animations).toEqual([]);
    const { html } = renderToString(() => { AnimatedVisibility(true, () => Text("a")); AnimatedVisibility(false, () => Text("b")); });
    expect(html).toMatch(/^<div><span[^>]*>a<\/span><\/div>$/);
  });

  it("keeps the earlier look by default", async () => {
    const visible = mutableStateOf(false);
    const box = mount(() => AnimatedVisibility(visible.value, () => Text("a")));
    visible.value = true;
    flushSync();
    expect(on("opacity")[0].frames).toEqual([{ opacity: "0" }, { opacity: "1" }]);
    expect(on("translate")[0].frames[0]).toEqual({ translate: "0px 8px" });
    expect(on("opacity")[0].options).toMatchObject({ duration: 180, easing: "cubic-bezier(0, 0, 0.58, 1)", fill: "backwards" });
    running().forEach((a) => a.finish());
    visible.value = false;
    flushSync();
    expect(box.firstElementChild!.hasAttribute("inert")).toBe(true);
    expect(running().map((a) => a.options.fill)).toEqual(["both", "both"]);
    running().forEach((a) => a.finish());
    await settle();
    expect(box.childElementCount).toBe(0);
  });

  it("continues from the current look when interrupted, and stays", async () => {
    const visible = mutableStateOf(true);
    const box = mount(() => AnimatedVisibility(visible.value, () => Text("a"), { exit: fadeOut(), enter: fadeIn().plus(scaleIn()), label: "note" }));
    visible.value = false;
    flushSync();
    const [leaving] = animations;
    expect(leaving.options.id).toBe("note");
    let halfway = "0.4";
    pretendStyle(() => ({ opacity: leaving.playState === "running" ? halfway : "1" }));
    visible.value = true;
    flushSync();
    expect(leaving.playState).toBe("idle");
    // The scale did not take part in leaving, so it must not jump to 0 now.
    expect(running().map((a) => a.frames)).toEqual([[{ opacity: "0.4" }, { opacity: "1" }]]);
    await settle();
    expect(box.textContent).toBe("a");
    expect(box.firstElementChild!.hasAttribute("inert")).toBe(false);
  });

  it("combines effects, each with its own timing, and lets the first of a kind win", () => {
    const visible = mutableStateOf(false);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(200);
    mount(() => AnimatedVisibility(visible.value, () => Text("a"), {
      enter: fadeIn({ initialAlpha: 0.3, animationSpec: tween(100, { easing: LinearEasing }) }).plus(slideInHorizontally()).plus(fadeIn()),
      animationSpec: tween(400),
    }));
    visible.value = true;
    flushSync();
    expect(on("opacity").map((a) => [a.frames[0].opacity, a.options.duration])).toEqual([["0.3", 100]]);
    expect(on("translate").map((a) => [a.frames[0].translate, a.options.duration])).toEqual([["-100px 0px", 400]]);
  });

  it("adds a slide to an offset the element already has", () => {
    const visible = mutableStateOf(false);
    pretendStyle(() => ({ translate: "calc(10% + 2px) 5px" }));
    mount(() => AnimatedVisibility(visible.value, () => Text("a"), { enter: slideInHorizontally(() => 30) }));
    visible.value = true;
    flushSync();
    expect(animations[0].frames).toEqual([{ translate: "calc(calc(10% + 2px) + 30px) calc(5px + 0px)" }, { translate: "calc(10% + 2px) 5px" }]);
  });

  it("expands with its padding and keeps the chosen edge of the content in view", () => {
    const visible = mutableStateOf(true);
    pretendStyle(() => ({ height: "100px", paddingTop: "10px", paddingBottom: "10px" }));
    mount(() => AnimatedVisibility(visible.value, () => Text("a"), { exit: shrinkVertically(), enter: expandVertically({ expandFrom: "Top" }) }));
    visible.value = false;
    flushSync();
    const [container, content] = animations;
    expect(container.frames).toEqual([
      { height: "100px", paddingTop: "10px", paddingBottom: "10px", minHeight: "0px", overflow: "clip" },
      { height: "0px", paddingTop: "0px", paddingBottom: "0px", minHeight: "0px", overflow: "clip" },
    ]);
    expect(content.frames).toEqual([{ translate: "0px 0px" }, { translate: "0px -100px" }]);
    expect(content.options).toMatchObject({ composite: "add", easing: container.options.easing, duration: container.options.duration });
  });

  it("only fades with reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {} }));
    const visible = mutableStateOf(false);
    mount(() => AnimatedVisibility(visible.value, () => Text("a"), { enter: fadeIn({ animationSpec: tween(900, { delayMillis: 90 }) }).plus(scaleIn()) }));
    visible.value = true;
    flushSync();
    expect(animations.map((a) => [Object.keys(a.frames[0]), a.options.duration, a.options.delay])).toEqual([[["opacity"], 150, 0]]);
  });

  it("removes the content when the browser never finishes the animation", async () => {
    vi.useFakeTimers();
    try {
      const visible = mutableStateOf(true);
      const box = mount(() => AnimatedVisibility(visible.value, () => Text("a")));
      visible.value = false;
      flushSync();
      await vi.advanceTimersByTimeAsync(300);
      flushSync();
      expect(box.childElementCount).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("removes at once without an exit", async () => {
    const visible = mutableStateOf(true);
    const box = mount(() => AnimatedVisibility(visible.value, () => Text("a"), { exit: ExitTransition.None }));
    visible.value = false;
    flushSync();
    await settle();
    expect(box.childElementCount).toBe(0);
  });
});

describe("AnimatedContent", () => {
  const parts = (box: Element) => [...box.firstElementChild!.children].map((c) => `${c.textContent}${c.hasAttribute("inert") ? " (leaving)" : ""}`);

  it("shows both contents with their own state until the old one has left", async () => {
    const page = mutableStateOf(1);
    const transitionSpec = vi.fn(({ initialState, targetState }: { initialState: number; targetState: number }) => {
      const side = targetState > initialState ? 1 : -1;
      return slideInHorizontally(() => 50 * side).togetherWith(slideOutHorizontally(() => -50 * side));
    });
    const box = mount(() => AnimatedContent(page.value, (n) => Text(`p${n}`), { transitionSpec }));
    expect([parts(box), animations.length]).toEqual([["p1"], 0]);
    page.value = 2;
    flushSync();
    expect(parts(box)).toEqual(["p1 (leaving)", "p2"]);
    expect(transitionSpec.mock.calls).toEqual([[{ initialState: 1, targetState: 2 }]]);
    expect(animations.map((a) => [a.target.textContent, a.frames.map((f) => f.translate)])).toEqual([
      ["p2", ["50px 0px", "none"]], ["p1", ["none", "-50px 0px"]],
    ]);
    running().forEach((a) => a.finish());
    await settle();
    expect(parts(box)).toEqual(["p2"]);
  });

  it("takes back content that was leaving instead of making it again", async () => {
    const page = mutableStateOf("a");
    const box = mount(() => AnimatedContent(page.value, (s) => Text(s)));
    const original = box.firstElementChild!.firstElementChild;
    page.value = "b";
    flushSync();
    page.value = "a";
    flushSync();
    await settle();
    expect(parts(box)).toEqual(["a", "b (leaving)"]);
    expect(box.firstElementChild!.firstElementChild).toBe(original);
    running().forEach((a) => a.finish());
    await settle();
    expect(parts(box)).toEqual(["a"]);
  });

  it("updates in place while the content key stays the same", () => {
    const state = mutableStateOf({ step: 1, text: "x" });
    const box = mount(() => AnimatedContent(state.value, (s) => Text(s.text), { contentKey: (s) => s.step }));
    state.value = { step: 1, text: "y" };
    flushSync();
    expect([parts(box), animations.length]).toEqual([["y"], 0]);
  });

  it("removes old content when the browser cannot animate", async () => {
    delete (Element.prototype as Partial<Element>).animate;
    const page = mutableStateOf(1);
    const box = mount(() => AnimatedContent(page.value, (n) => Text(`p${n}`)));
    page.value = 2;
    flushSync();
    page.value = 3;
    flushSync();
    await settle();
    expect(parts(box)).toEqual(["p3"]);
  });

  it("Crossfade only fades", () => {
    const tab = mutableStateOf("a");
    mount(() => Crossfade(tab.value, (t) => Text(t), { animationSpec: tween(120) }));
    tab.value = "b";
    flushSync();
    expect(animations.map((a) => [Object.keys(a.frames[0]), a.options.duration])).toEqual([[["opacity"], 120], [["opacity"], 120]]);
  });
});

describe("animateContentSize", () => {
  it("animates from the size on screen, follows new content midway, and ignores a resized page", async () => {
    let resized!: () => void;
    const observed = new Set<Element>();
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: () => void) { resized = callback; }
      observe(el: Element) { observed.add(el); }
      unobserve(el: Element) { observed.delete(el); }
      disconnect() { observed.clear(); }
    });
    let natural = 50;
    let parentWidth = 300;
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => parentWidth);
    pretendStyle(() => {
      const active = running().find((a) => a.effect.target);
      return { width: "300px", height: active ? "70px" : `${natural}px` };
    });
    const lines = mutableStateOf(1);
    const box = mount(() => Box({ modifier: Modifier.padding(4).then(animateContentSize({ animationSpec: spring() })) }, () => {
      for (let i = 0; i < lines.value; i++) Text("x");
    }));
    resized();
    expect(animations).toEqual([]);

    natural = 100;
    resized();
    expect(animations[0].frames).toEqual([{ height: "50px", overflow: "clip" }, { height: "100px", overflow: "clip" }]);
    expect(observed.size).toBe(0);

    natural = 150;
    lines.value = 2;
    flushSync();
    await new Promise((r) => setTimeout(r, 0));
    expect(running().map((a) => a.frames.map((f) => f.height))).toEqual([["70px", "150px"]]);

    running()[0].finish();
    expect(observed.has(box.firstElementChild!)).toBe(true);
    resized();
    [natural, parentWidth] = [200, 200];
    resized();
    expect(running()).toEqual([]);
  });

  it("changes at once with reduced motion", () => {
    let resized!: () => void;
    vi.stubGlobal("ResizeObserver", class { constructor(c: () => void) { resized = c; } observe() {} unobserve() {} disconnect() {} });
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {} }));
    let height = "10px";
    pretendStyle(() => ({ width: "10px", height }));
    mount(() => Box({ modifier: animateContentSize() }));
    resized();
    height = "90px";
    resized();
    expect(animations).toEqual([]);
  });
});
