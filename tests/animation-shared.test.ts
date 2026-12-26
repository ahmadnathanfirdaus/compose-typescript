import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AnimatedContent, AnimatedVisibility, Box, CompositionLocalProvider, Element as Html, LocalRouter, Modifier, PageTransition, SharedTransitionLayout, animateBounds, flushSync, key, mutableStateOf, pageTransition, renderComposable,
  renderToString, sharedBounds, sharedElement, type Composition, type SharedTransitionScope,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";
import { ImageViewer } from "../src/ui/image/index.ts";
import { paintedBounds, remainingShift, shiftBetween } from "../src/animation/shared/geometry.ts";
import { PageHistory, pageEffects } from "../src/animation/shared/page-transition.ts";
import { copyOf } from "../src/animation/shared/top-layer.ts";
import { isInViewTransition, placeOfMatrix } from "../src/animation/shared/view-transition.ts";

/** happy-dom has no Web Animations, so this records what the browser would be asked to run. */
class FakeAnimation {
  onfinish: (() => void) | null = null;
  playState = "running";
  currentTime = 0;
  finished = new Promise(() => {});
  effect = { getComputedTiming: () => ({ progress: this.progress, endTime: this.options.duration }) };
  progress = 0;
  constructor(readonly target: Element, readonly frames: Record<string, string | number>[], readonly options: KeyframeAnimationOptions) {}
  finish() { this.playState = "finished"; this.onfinish?.(); }
  cancel() { this.playState = "idle"; }
}
let animations: FakeAnimation[] = [];
let app: Composition | undefined;
/** Where elements are, by their test tag. */
let places: Record<string, [x: number, y: number, width: number, height: number]> = {};
const moving = () => animations.filter((a) => a.playState === "running" && "width" in a.frames[0]);
const layer = () => document.querySelector("body > [popover]");
const settle = async () => {
  for (let i = 0; i < 6; i++) await Promise.resolve();
};

beforeEach(() => {
  [animations, places] = [[], {}];
  Element.prototype.animate = function (this: Element, frames: any, options: any) {
    const a = new FakeAnimation(this, frames, options);
    animations.push(a);
    return a as unknown as Animation;
  };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const [left, top, width, height] = places[this.getAttribute("data-testid") ?? ""] ?? [0, 0, 0, 0];
    return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top } as DOMRect;
  });
  Object.defineProperty(document.documentElement, "clientWidth", { value: 1000, configurable: true });
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  delete (Element.prototype as Partial<Element>).animate;
  delete (document as Partial<Document>).startViewTransition;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box;
};
const byTag = (tag: string) => document.querySelector<HTMLElement>(`[data-testid=${tag}]`)!;

describe("geometry", () => {
  it("draws something at its new place as if it were at the old one, and lets go of that evenly", () => {
    const shift = shiftBetween({ x: 10, y: 20, width: 50, height: 40 }, { x: 110, y: 0, width: 100, height: 80 });
    expect(shift).toEqual({ x: -100, y: 20, scaleX: 0.5, scaleY: 0.5 });
    expect(remainingShift(shift, 0.5)).toEqual({ x: -50, y: 10, scaleX: 0.75, scaleY: 0.75 });
    expect(shiftBetween({ x: 0, y: 0, width: 5, height: 5 }, { x: 0, y: 0, width: 0, height: 0 }).scaleX).toBe(1);
  });

  it("finds the part of a box that a picture covers", () => {
    const box = { x: 0, y: 0, width: 400, height: 400 };
    expect(paintedBounds(box, { width: 200, height: 100 }, "contain")).toEqual({ x: 0, y: 100, width: 400, height: 200 });
    expect(paintedBounds(box, { width: 200, height: 100 }, "scale-down")).toEqual({ x: 100, y: 150, width: 200, height: 100 });
    expect(paintedBounds(box, { width: 200, height: 100 }, "cover")).toBe(box);
    expect(paintedBounds(box, { width: 0, height: 0 }, "contain")).toBe(box);
  });

  it("reads the place of a view transition group", () => {
    expect(placeOfMatrix("matrix(1, 0, 0, 1, 12.5, -40)")).toEqual({ x: 12.5, y: -40 });
    expect(placeOfMatrix("none")).toEqual({ x: 0, y: 0 });
  });
});

describe("shared elements", () => {
  const open = mutableStateOf(false);
  let shared!: SharedTransitionScope;
  const Pair = () => SharedTransitionLayout((scope) => {
    shared = scope;
    if (open.value) Box({ modifier: Modifier.testTag("large").then(sharedElement({ key: 1 })) });
    else Box({ modifier: Modifier.testTag("small").then(sharedElement({ key: 1 })) });
  });
  beforeEach(() => {
    open.value = false;
    places = { small: [10, 10, 100, 100], large: [0, 200, 400, 300] };
  });
  const change = async (value: boolean) => {
    open.value = value;
    flushSync();
    await settle();
  };

  it("moves a copy from the old place to the new one, and leaves nothing behind", async () => {
    mount(Pair);
    await settle();
    expect(layer()).toBeNull();
    await change(true);
    const [flight] = moving();
    expect(flight.frames).toMatchObject([{ translate: "10px 10px", width: "100px", height: "100px" }, { translate: "0px 200px", width: "400px", height: "300px" }]);
    expect(shared.isTransitionActive).toBe(true);
    // The real one is there and can be clicked, but is not seen yet.
    const hold = animations.find((a) => a.target === byTag("large"))!;
    expect(hold.frames).toEqual([{ opacity: 0 }, { opacity: 0 }]);
    expect(layer()!.getAttribute("aria-hidden")).toBe("true");
    expect(layer()!.querySelector("[data-testid]")).toBeNull();
    flight.finish();
    expect([layer(), hold.playState, shared.isTransitionActive]).toEqual([null, "idle", false]);
  });

  it("turns around from where it is when someone goes back halfway", async () => {
    mount(Pair);
    await change(true);
    const [first] = moving();
    first.target.getBoundingClientRect = () => ({ left: 5, top: 100, width: 250, height: 200 }) as DOMRect;
    await change(false);
    expect(first.playState).toBe("idle");
    expect(moving().length).toBe(1);
    expect(moving()[0].frames).toMatchObject([{ translate: "5px 100px", width: "250px" }, { translate: "10px 10px", width: "100px" }]);
  });

  it("does nothing off screen, without a partner, or with reduced motion", async () => {
    mount(Pair);
    places.large = [0, 5000, 400, 300];
    await change(true);
    expect(moving()).toEqual([]);
    places.large = [0, 200, 400, 300];
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    await change(false);
    expect([animations.length, layer()]).toEqual([0, null]);
  });

  it("ends the flight when its target goes away", async () => {
    const shown = mutableStateOf(true);
    mount(() => { if (shown.value) Pair(); });
    await change(true);
    expect(layer()).not.toBeNull();
    shown.value = false;
    flushSync();
    await settle();
    expect(layer()).toBeNull();
  });

  it("knows which side is leaving inside AnimatedContent, also when it comes back", async () => {
    const page = mutableStateOf("small");
    mount(() => SharedTransitionLayout(() => AnimatedContent(page.value, (tag) => Box({ modifier: Modifier.testTag(tag).then(sharedBounds({ key: "a" })) }))));
    page.value = "large";
    flushSync();
    await settle();
    expect(moving()[0].frames[1]).toMatchObject({ width: "400px" });
    expect([byTag("small").style.visibility, byTag("large").style.visibility]).toEqual(["hidden", ""]);
    moving()[0].finish();
    page.value = "small";
    flushSync();
    await settle();
    expect(moving().length).toBe(1);
    expect(moving()[0].frames[1]).toMatchObject({ width: "100px" });
    expect(byTag("small").style.visibility).toBe("");
  });

  it("works for content that stays below, through `visible`", async () => {
    mount(() => SharedTransitionLayout(() => {
      Box({ modifier: Modifier.testTag("small").then(sharedElement({ key: 1, visible: !open.value })) });
      if (open.value) Box({ modifier: Modifier.testTag("large").then(sharedElement({ key: 1 })) });
    }));
    await change(true);
    expect([moving().length, byTag("small").style.visibility]).toEqual([1, "hidden"]);
    moving()[0].finish();
    await change(false);
    expect([moving().length, byTag("small").style.visibility]).toEqual([1, ""]);
  });

  it("is on its way as soon as AnimatedVisibility hides it", async () => {
    mount(() => SharedTransitionLayout(() => {
      Box({ modifier: Modifier.testTag("small").then(sharedElement({ key: 1, visible: !open.value })) });
      AnimatedVisibility(open.value, () => Box({ modifier: Modifier.testTag("large").then(sharedElement({ key: 1 })) }));
    }));
    await change(true);
    flushSync();
    await settle();
    animations.forEach((a) => a.finish());
    animations.length = 0;
    await change(false);
    expect([byTag("large").style.visibility, moving()[0].frames[1].width]).toEqual(["hidden", "100px"]);
  });

  it("moves a photo into the ImageViewer and back", async () => {
    mount(() => SharedTransitionLayout(() => {
      Box({ modifier: Modifier.testTag("small").then(sharedElement({ key: 1, visible: !open.value })) });
      ImageViewer({
        open: open.value, items: [{ id: 1, src: "/a.jpg", contentDescription: "a" }], index: 0, onIndexChange: () => {}, onDismissRequest: () => {},
        pictureModifier: (item, isCurrent) => (isCurrent ? Modifier.testTag("large").then(sharedElement({ key: item.id })) : undefined),
        labels: { viewer: "v", close: "c", previous: "p", next: "n", position: () => "", zoomIn: "", zoomOut: "", loading: "", failed: "" },
      });
    }));
    await change(true);
    expect(moving()[0].frames).toMatchObject([{ width: "100px" }, { width: "400px" }]);
    moving()[0].finish();
    await change(false);
    expect(moving()[0].frames).toMatchObject([{ width: "400px" }, { width: "100px" }]);
  });

  it("exports the same HTML with and without the layout", () => {
    const content = () => Box({ modifier: sharedElement({ key: 1 }) }, () => Text("a"));
    expect(renderToString(() => SharedTransitionLayout(content)).html).toBe(renderToString(content).html);
  });

  describe("animate()", () => {
    const start = () => {
      const run = { update: () => {}, end: () => {}, skipTransition: vi.fn(() => run.end()) };
      const finished = new Promise<void>((resolve) => { run.end = resolve; });
      document.startViewTransition = ((update: () => void) => {
        run.update = update;
        return { ready: new Promise(() => {}), finished, updateCallbackDone: Promise.resolve(), skipTransition: run.skipTransition };
      }) as unknown as Document["startViewTransition"];
      return run;
    };
    const nameOf = (tag: string) => byTag(tag).style.getPropertyValue("view-transition-name");

    it("uses the view transitions of the browser, and takes the names away afterwards", async () => {
      const run = start();
      mount(Pair);
      await settle();
      shared.animate(() => { open.value = true; });
      const name = nameOf("small");
      expect(name).toMatch(/^k-shared-\d+$/);
      expect(open.value).toBe(false);
      expect(isInViewTransition()).toBe(true);
      run.update();
      expect(nameOf("large")).toBe(name);
      await settle();
      expect(moving()).toEqual([]);
      run.end();
      await settle();
      expect([nameOf("large"), shared.isTransitionActive, document.documentElement.style.getPropertyValue("--k-shared-duration")]).toEqual(["", false, ""]);
      expect(isInViewTransition()).toBe(false);
    });

    it("hands over to its own copies when it is interrupted", async () => {
      const run = start();
      mount(Pair);
      await settle();
      shared.animate(() => { open.value = true; });
      run.update();
      const real = window.getComputedStyle.bind(window);
      vi.stubGlobal("getComputedStyle", (el: Element, pseudo?: string) =>
        pseudo ? { transform: "matrix(1, 0, 0, 1, 7, 70)", width: "200px", height: "150px", getPropertyValue: () => "4px" } : real(el));
      shared.animate(() => { open.value = false; });
      expect(run.skipTransition).toHaveBeenCalled();
      expect(moving()[0].frames).toMatchObject([{ translate: "7px 70px", width: "200px", borderRadius: "4px 4px 4px 4px" }, { width: "100px" }]);
    });

    it("simply makes the change where there are none", async () => {
      mount(Pair);
      await settle();
      shared.animate(() => { open.value = true; });
      expect(byTag("large")).not.toBeNull();
      await settle();
      expect(moving().length).toBe(1);
    });
  });
});

it("a copy looks the same but cannot be found, chosen, or played", () => {
  const original = document.createElement("div");
  original.innerHTML = `<input type="radio" name="size" id="s" checked><video autoplay></video><p data-k-motion="enter">a</p>`;
  original.style.visibility = "hidden";
  const copy = copyOf(original);
  expect(copy.querySelector("[id],[name],[autoplay],[data-k-motion]")).toBeNull();
  expect([copy.style.visibility, copy.textContent, original.querySelector("input")!.name]).toEqual(["visible", "a", "size"]);
});

describe("animateBounds", () => {
  let mutate: () => void = () => {};
  let resize: () => void = () => {};
  const layout = (el: HTMLElement, left: number, width = 50) => {
    Object.defineProperties(el, {
      offsetLeft: { value: left, configurable: true }, offsetTop: { value: 0, configurable: true },
      offsetWidth: { value: width, configurable: true }, offsetHeight: { value: 20, configurable: true },
    });
  };
  beforeEach(() => {
    vi.stubGlobal("MutationObserver", class { constructor(run: () => void) { mutate = run; } observe() {} disconnect() {} });
    vi.stubGlobal("ResizeObserver", class { constructor(run: () => void) { resize = run; } observe() {} unobserve() {} disconnect() {} });
  });
  const setup = (options = {}) => {
    const box = mount(() => Html("div", {}, () => {
      for (const id of ["a", "b"]) key(id, () => Html("p", { modifier: Modifier.then(animateBounds(options)) }));
    }));
    const [a, b] = box.querySelectorAll("p");
    // The first check only learns where everything is.
    [a, b].forEach((el, i) => layout(el, i * 100));
    mutate();
    animations.length = 0;
    return { a, b, parent: box.firstElementChild as HTMLElement };
  };

  it("glides from the old place, and continues from there when it changes again", () => {
    const { a, b } = setup();
    layout(a, 100);
    layout(b, 0);
    mutate();
    expect(animations.map((x) => x.frames[0].translate)).toEqual(["-100px 0px", "100px 0px"]);
    expect(animations[0].options).toMatchObject({ composite: "add" });
    animations[0].progress = 0.5;
    layout(a, 0);
    mutate();
    expect(animations[2].frames[0].translate).toBe("50px 0px");
  });

  it("stretches only when asked to, and follows a resized window directly", () => {
    const { a, parent } = setup({ resize: "none" });
    layout(a, 20, 100);
    mutate();
    expect(animations[0].frames[0]).toEqual({ translate: "-20px 0px" });
    Object.defineProperty(parent, "clientWidth", { value: 300 });
    layout(a, 60, 100);
    resize();
    expect(animations.length).toBe(1);
  });
});

describe("pages", () => {
  it("goes back the way it came", () => {
    const pages = new PageHistory(0);
    expect(pages.next(1, "slide", "fade")).toEqual({ kind: "slide", direction: 1 });
    expect(pages.next(2, null, "fade")).toEqual({ kind: "fade", direction: 1 });
    expect(pages.next(1, null, "fade")).toEqual({ kind: "fade", direction: -1 });
    expect(pages.next(0, null, "fade")).toEqual({ kind: "slide", direction: -1 });
    expect(pages.next(1, null, "fade")).toEqual({ kind: "slide", direction: 1 });
  });

  it("slides in from the side it goes to", () => {
    const size = { width: 1000, height: 10 };
    const on = pageEffects("slide", 1)!;
    const back = pageEffects("slide", -1)!;
    expect([on.enter.effects.slide!.offset(size).x, on.exit.effects.slide!.offset(size).x]).toEqual([300, -100]);
    expect([back.enter.effects.slide!.offset(size).x, back.exit.effects.slide!.offset(size).x]).toEqual([-100, 300]);
    expect(pageEffects("none", 1)).toBeNull();
  });

  it("shows a picture of the old page while it leaves, once, and without its ids", async () => {
    const path = mutableStateOf("/a");
    let position = 0;
    const router = { get match() { return { path: path.value, locale: "en" }; }, get historyPosition() { return position; } } as unknown as typeof LocalRouter.current;
    const box = mount(() => CompositionLocalProvider([LocalRouter.provides(router)], () => {
      PageTransition({ transition: "fade" }, () => Html("main", { attrs: { id: "top" }, text: path.value }));
      Html("a", { attrs: { href: "/c" }, modifier: pageTransition("slide"), on: { click: (e) => e.preventDefault() }, text: "c" });
    }));
    const container = box.firstElementChild as HTMLElement;
    const go = async (next: string, nextPosition: number) => {
      position = nextPosition;
      history.replaceState(null, "", next);
      path.value = next;
      flushSync();
      await settle();
    };
    expect(container.children.length).toBe(1);
    await go("/b", 1);
    const [page, old] = container.children as unknown as HTMLElement[];
    expect([page.textContent, old.textContent, old.inert, old.querySelector("#top"), container.style.overflow]).toEqual(["/b", "/a", true, null, "clip"]);
    expect(animations.map((a) => Object.keys(a.frames[0]))).toEqual([["opacity"], ["opacity"]]);
    // Another page before the first change is over.
    animations.length = 0;
    box.querySelector("a")!.click();
    await go("/c", 2);
    expect([...container.children].map((c) => c.textContent)).toEqual(["/c", "/b"]);
    expect(animations.some((a) => "translate" in a.frames[0])).toBe(true);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    await go("/d", 3);
    expect([container.children.length, container.style.overflow]).toEqual([1, ""]);
  });
});
