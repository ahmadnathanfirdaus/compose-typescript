import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, renderComposable, renderToString, type Composition } from "../src/framework.ts";
import { Carousel, Text, rememberCarouselState, type CarouselProps, type CarouselState } from "../src/ui/index.ts";
import { itemStyleAt, keyframesOf, nearestStop, planCarousel, stopsOf, type CarouselMeasure } from "../src/ui/display/carousel-layout.ts";

const near = (value: number) => Math.round(value * 100) / 100;

describe("carousel plan", () => {
  const plan = (change: Partial<CarouselMeasure> = {}) => planCarousel({ variant: "multi-browse", width: 400, count: 6, gap: 8, preferredWidth: 220, ...change });

  it("fills the width at every stop, and gives every item a stop where it is large", () => {
    for (const change of [{}, { variant: "hero" as const }, { width: 1200 }, { width: 320, count: 3 }, { count: 2 }, { variant: "hero" as const, count: 9, width: 900 }]) {
      const p = plan(change);
      const { width } = { width: 400, ...change };
      const large = new Set<number>();
      for (const slots of p.slots) {
        const seen = slots.map((slot, item) => ({ ...slot, item })).filter((slot) => slot.start >= 0 && slot.start < width);
        expect(seen[0].start).toBe(0);
        expect(near(seen.at(-1)!.start + seen.at(-1)!.size)).toBe(width);
        for (let i = 1; i < seen.length; i++) expect(near(seen[i].start - seen[i - 1].start - seen[i - 1].size)).toBe(8);
        for (const slot of seen) if (slot.size >= p.itemWidth - 1) large.add(slot.item);
      }
      expect(large.size).toBe(change.count ?? 6);
      // The row has to end exactly at the last stop.
      expect(near((change.count ?? 6) * p.step - 8 + p.trailing - width)).toBe(near((p.stops - 1) * p.step));
    }
  });

  it("shows more large items when there is room", () => {
    const largeAt = (width: number) => { const p = plan({ width, count: 12 }); return p.slots[0].filter((s) => s.start < width && s.size === p.itemWidth).length; };
    expect([largeAt(320), largeAt(700), largeAt(1200)]).toEqual([1, 2, 4]);
  });

  it("copes with one item, none, and no width", () => {
    expect(plan({ count: 1 })).toMatchObject({ itemWidth: 400, stops: 1, trailing: 0 });
    expect([plan({ count: 0 }).stops, plan({ width: 0 }).stops]).toEqual([0, 0]);
  });

  it("moves in straight lines between stops, so a few keyframes are enough", () => {
    const p = plan({ variant: "hero", count: 30 });
    const frames = keyframesOf(p, 15);
    expect(frames.length).toBeLessThan(8);
    expect([frames[0].stop, frames.at(-1)!.stop]).toEqual([0, 29]);
    for (let stop = 0; stop < 29; stop += 0.5) {
      const i = frames.findIndex((f) => f.stop >= stop);
      const [a, b] = [frames[Math.max(0, i - 1)], frames[i]];
      const part = a === b ? 0 : (stop - a.stop) / (b.stop - a.stop);
      expect(a.shift + (b.shift - a.shift) * part).toBeCloseTo(itemStyleAt(p, 15, stop).shift, 1);
    }
    expect(itemStyleAt(p, 15, 15)).toEqual({ shift: 0, inset: 0 });
  });

  it("knows where a plain row can stop", () => {
    expect(stopsOf([0, 100, 200, 300, 400], 250)).toEqual([0, 100, 200, 250]);
    expect([stopsOf([0, 100], 0), stopsOf([], 0)]).toEqual([[0], []]);
    expect([nearestStop([0, 100, 200], 149), nearestStop([0, 100, 200], 151), nearestStop([], 5)]).toEqual([1, 2, 0]);
  });
});

describe("Carousel", () => {
  let app: Composition | undefined;
  let state!: CarouselState;
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    app?.dispose();
    app = undefined;
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const props: CarouselProps<number> = { label: "Photos", items: [0, 1, 2, 3, 4, 5, 6, 7], itemKey: (i) => i, previousLabel: "Previous", nextLabel: "Next" };
  /** A row in which every item takes 300 px, seen through 300 px. */
  const mount = (change: Partial<CarouselProps<number>> = {}) => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(function (this: HTMLElement) { return this.children.length * 300; });
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) { return [...(this.parentElement?.children ?? [])].indexOf(this) * 300; });
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, o: ScrollToOptions) { this.scrollLeft = o.left!; this.dispatchEvent(new Event("scroll")); } as typeof HTMLElement.prototype.scrollTo;
    const box = document.createElement("div");
    document.body.replaceChildren(box);
    app = renderComposable(box, () => {
      state = rememberCarouselState();
      Carousel({ ...props, state, ...change }, (i) => Text(`photo ${i}`));
    });
    flushSync();
    return { box, track: box.querySelector("ul")! };
  };
  const button = (name: string) => document.querySelector<HTMLElement>(`button[aria-label="${name}"]`)!;
  const pass = (millis: number) => {
    vi.advanceTimersByTime(millis);
    flushSync();
  };

  it("keeps the look and the HTML it had", () => {
    const { html, css } = renderToString(() => Carousel({ ...props, items: [1, 2], itemWidth: 200, gap: 10 }, (i) => Text(`photo ${i}`)));
    expect(html).toMatch(/<ul[^>]*aria-label="Photos" tabindex="0"><li[^>]*><span[^>]*>photo 1<\/span><\/li><li[^>]*><span[^>]*>photo 2<\/span><\/li><\/ul>/);
    for (const rule of ["flex:0 0 min(100%, 200px)", "gap:10px", "scroll-snap-type:x mandatory", "scroll-snap-align:start"]) expect(css).toContain(rule);
    expect(html.match(/<button/g)!.length).toBe(2);
  });

  it("moves with buttons and keys, and knows where it is after a swipe", () => {
    const { track } = mount();
    expect(state.stopCount).toBe(8);
    button("Next").click();
    pass(50);
    expect([track.scrollLeft, state.currentItem]).toEqual([300, 1]);
    const press = (key: string) => {
      const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      track.dispatchEvent(e);
      pass(50);
      return [state.currentItem, e.defaultPrevented];
    };
    expect([press("End"), press("ArrowRight"), press("ArrowLeft"), press("Home"), press("a")]).toEqual([[7, true], [7, true], [6, true], [0, true], [0, false]]);
    track.scrollLeft = 880;
    track.dispatchEvent(new Event("scroll"));
    pass(50);
    expect(state.currentItem).toBe(3);
  });

  it("shows dots for a few places and numbers for many", () => {
    const indicatorLabel = (at: number, count: number) => `Photo ${at} of ${count}`;
    const { box } = mount({ indicatorLabel });
    expect(box.textContent).toContain("1 / 8");
    mount({ indicatorLabel, items: [0, 1, 2] });
    button("Photo 3 of 3").click();
    pass(50);
    expect([state.currentItem, button("Photo 3 of 3").getAttribute("aria-current"), button("Photo 1 of 3").getAttribute("aria-current")]).toEqual([2, "true", null]);
  });

  it("goes on by itself, starts again, and can be stopped", () => {
    const { track } = mount({ items: [0, 1, 2], autoplay: { intervalMillis: 1000, pauseLabel: "Pause", playLabel: "Play" } });
    pass(1050);
    expect(state.currentItem).toBe(1);
    const matches = vi.spyOn(track, "matches").mockReturnValue(true);
    pass(5000);
    expect(state.currentItem).toBe(1);
    matches.mockReturnValue(false);
    pass(1000);
    pass(1050);
    expect(state.currentItem).toBe(0);
    button("Pause").click();
    flushSync();
    pass(5000);
    expect([state.currentItem, button("Play") !== null]).toEqual([0, true]);
  });

  it("does not start by itself with reduced motion on", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    mount({ autoplay: { intervalMillis: 1000, pauseLabel: "Pause", playLabel: "Play" } });
    pass(5000);
    expect([state.currentItem, button("Play") !== null]).toEqual([0, true]);
  });

  it("draws far items once they are near, and keeps them", () => {
    const { box } = mount({ lazy: true });
    const drawn = () => box.querySelectorAll("li span").length;
    expect(drawn()).toBe(6);
    state.scrollToItem(7);
    pass(50);
    expect(drawn()).toBe(8);
    state.scrollToItem(0);
    pass(50);
    expect(drawn()).toBe(8);
  });

  it("sizes items by their place, once per frame where the browser cannot do that itself", () => {
    const { track } = mount({ variant: "hero" });
    const styles = () => [...track.querySelectorAll<HTMLElement>("[data-k-carousel-item]")].slice(0, 2).map((el) => el.style.clipPath);
    expect(track.style.getPropertyValue("--k-carousel-item")).toBe("250px");
    const [first, second] = styles();
    expect(first).toContain("inset(0px 0.00px");
    expect(second).toContain("inset(0px 104.00px");
    state.next();
    pass(50);
    expect([track.scrollLeft, styles()[1].includes("inset(0px 0.00px")]).toEqual([258, true]);
  });

  it("leaves it to a scroll timeline where there is one", () => {
    vi.stubGlobal("ScrollTimeline", class { constructor(readonly options: object) {} });
    const animate = vi.spyOn(Element.prototype, "animate").mockImplementation(() => ({ cancel: () => {} }) as unknown as Animation);
    mount({ variant: "multi-browse", itemWidth: 180 });
    expect(animate.mock.calls.at(-1)![1]).toMatchObject({ fill: "both", timeline: { options: { axis: "inline" } } });
    expect((animate.mock.calls.at(-1)![0] as Keyframe[]).at(-1)!.offset).toBe(1);
  });
});
