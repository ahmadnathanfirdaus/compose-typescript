import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BringIntoViewRequester, Box, Column, Modifier, ScrollState, flushSync, mutableStateOf, nestedScroll, onGloballyPositioned, onSizeChanged,
  rememberScrollState, renderComposable, renderToString, type Composition,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";

let app: Composition | undefined;
const observers: ((entries: unknown[]) => void)[] = [];
beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("ResizeObserver", class {
    constructor(run: (entries: unknown[]) => void) { observers.push(run); }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const mount = (content: () => void) => {
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box.firstElementChild as HTMLElement;
};
/** happy-dom has no layout, so a scrolling element is given its sizes and a scrollTo that moves at once. */
const sized = (el: Element, client: number, content: number) => {
  let top = 0;
  const go = (next: number) => {
    const before = top;
    top = Math.min(content - client, Math.max(0, next));
    if (top !== before) el.dispatchEvent(new Event("scroll"));
  };
  Object.defineProperties(el, {
    clientHeight: { value: client }, scrollHeight: { value: content },
    scrollTop: { get: () => top, set: go },
    scrollTo: { value: (o: ScrollToOptions) => go(o.top!) }, scrollBy: { value: (o: ScrollToOptions) => go(top + o.top!) },
  });
};

describe("ScrollState", () => {
  it("follows the element and moves it", async () => {
    vi.useFakeTimers();
    let state!: ScrollState;
    const el = mount(() => {
      state = rememberScrollState();
      Column({ modifier: Modifier.height(100).verticalScroll(state) }, () => Text("a"));
    });
    sized(el, 100, 500);
    observers[0]([]);
    expect([state.value, state.maxValue, state.viewportSize, state.canScrollForward, state.canScrollBackward]).toEqual([0, 400, 100, true, false]);
    el.scrollTop = 50;
    expect([state.value, state.isScrollInProgress]).toEqual([50, true]);
    await vi.advanceTimersByTimeAsync(200);
    expect(state.isScrollInProgress).toBe(false);
    state.scrollTo(120);
    expect(el.scrollTop).toBe(120);
    let done = false;
    void state.animateScrollTo(9999).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(10);
    expect(done).toBe(false);
    el.dispatchEvent(new Event("scrollend"));
    await vi.advanceTimersByTimeAsync(0);
    expect([done, state.value]).toEqual([true, 400]);
    await state.animateScrollTo(400);
  });

  it("the forms without a state are unchanged, and a start position waits for the element", () => {
    expect(Modifier.verticalScroll().toProps().attachments).toBeUndefined();
    expect(renderToString(() => Box({ modifier: Modifier.horizontalScroll() })).css).toContain("overflow-x:auto");
    const state = new ScrollState(30);
    const scrollTo = vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation(() => {});
    mount(() => Box({ modifier: Modifier.verticalScroll(state) }));
    expect(scrollTo).toHaveBeenCalledWith({ top: 30, behavior: "instant" });
    scrollTo.mockRestore();
  });
});

it("bringIntoView scrolls to the element, and does nothing once it is gone", () => {
  const [requester, shown] = [new BringIntoViewRequester(), mutableStateOf(true)];
  const el = mount(() => {
    if (shown.value) Box({ modifier: Modifier.bringIntoViewRequester(requester) });
  });
  const scrollIntoView = (el.scrollIntoView = vi.fn());
  requester.bringIntoView({ block: "center" });
  expect(scrollIntoView).toHaveBeenCalledWith({ block: "center", inline: "nearest", behavior: "smooth" });
  shown.value = false;
  flushSync();
  requester.bringIntoView();
  expect(scrollIntoView).toHaveBeenCalledOnce();
});

describe("size and position", () => {
  it("onSizeChanged reports real changes, with the latest callback, and adds up", () => {
    const [seen, other, name] = [[] as string[], vi.fn(), mutableStateOf("a")];
    mount(() => {
      const label = name.value;
      Box({ modifier: Modifier.then(onSizeChanged((s) => seen.push(`${label} ${s.width}x${s.height}`))).then(onSizeChanged(other)) });
    });
    const size = (width: number) => observers[0]([{ borderBoxSize: [{ inlineSize: width, blockSize: 5 }] }]);
    size(10);
    size(10);
    name.value = "b";
    flushSync();
    size(20);
    expect(seen).toEqual(["a 10x5", "b 20x5"]);
    expect(observers.length).toBe(2);
  });

  it("onGloballyPositioned reports once per frame, and only when it moved", async () => {
    vi.useFakeTimers();
    const seen = vi.fn();
    const el = mount(() => Box({ modifier: onGloballyPositioned(seen) }));
    let left = 10;
    el.getBoundingClientRect = () => ({ left, top: 0, width: 5, height: 5 }) as DOMRect;
    await vi.advanceTimersByTimeAsync(20);
    expect(seen.mock.calls[0][0]).toMatchObject({ size: { width: 5, height: 5 }, positionInWindow: { x: 10, y: 0 } });
    window.dispatchEvent(new Event("scroll"));
    await vi.advanceTimersByTimeAsync(20);
    expect(seen).toHaveBeenCalledOnce();
    left = 20;
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("resize"));
    await vi.advanceTimersByTimeAsync(20);
    expect(seen).toHaveBeenCalledTimes(2);
  });
});

describe("nestedScroll", () => {
  const wheel = (el: Element, deltaY: number) => {
    const e = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };
  /** A bar of 40 px that folds away before the list scrolls. */
  const setup = () => {
    let bar = 40;
    const post = vi.fn();
    const el = mount(() => Box({
      modifier: nestedScroll({
        onPreScroll: ({ y }) => {
          const used = Math.max(-bar, Math.min(0, y));
          bar += used;
          return { x: 0, y: used };
        },
        onPostScroll: post,
      }),
    }, () => Box({ modifier: Modifier.verticalScroll() })));
    const list = el.firstElementChild as HTMLElement;
    list.style.overflowY = "auto";
    sized(list, 100, 200);
    return { list, post, bar: () => bar };
  };

  it("the connection uses the wheel first, the list gets the rest", () => {
    const { list, post, bar } = setup();
    expect(wheel(list, 30)).toBe(true);
    expect([bar(), list.scrollTop]).toEqual([10, 0]);
    expect(wheel(list, 30)).toBe(true);
    expect([bar(), list.scrollTop]).toEqual([0, 20]);
    expect(post).toHaveBeenLastCalledWith({ x: 0, y: -20 }, { x: 0, y: 0 }, "wheel");
    expect(wheel(list, 30)).toBe(false);
    list.scrollTop = 100;
    wheel(list, 30);
    expect(post.mock.lastCall![1].y).toBe(-30);
  });

  it("takes over a touch when it uses the first movement, and leaves it alone otherwise", () => {
    const { list, bar } = setup();
    const touch = (type: string, y: number) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, { touches: type === "touchend" ? [] : [{ clientX: 0, clientY: y }] });
      list.dispatchEvent(e);
      return e.defaultPrevented;
    };
    touch("touchstart", 100);
    expect(touch("touchmove", 70)).toBe(true);
    expect(touch("touchmove", 40)).toBe(true);
    expect([bar(), list.scrollTop]).toEqual([0, 20]);
    touch("touchend", 40);
    touch("touchstart", 100);
    expect(touch("touchmove", 90)).toBe(false);
    expect(touch("touchmove", 50)).toBe(false);
    expect(list.scrollTop).toBe(20);
  });
});
