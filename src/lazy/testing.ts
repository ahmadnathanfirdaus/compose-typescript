import { vi } from "vitest";
import { flushSync, renderComposable, type Composition } from "../framework.ts";

/**
 * happy-dom has no layout. This gives lists one: items below each other in lines, with margins and gaps, in a page or
 * in a box that scrolls. An item is as high as the number in the data-h attribute inside it.
 */
export class FakePage {
  screen = 600;
  width = 400;
  columns = 1;
  gap = 0;
  /** Height of what comes before the list on the page. */
  above = 0;
  heightOf = (el: Element): number => Number(el.querySelector("[data-h]")?.getAttribute("data-h") ?? 50);
  readonly box = document.createElement("div");
  app: Composition | undefined;
  private at = 0;
  private hasMoved = false;
  private watchers: (() => void)[] = [];

  constructor() {
    const page = this;
    const define = (target: object, name: string, get: (this: any) => unknown) =>
      vi.spyOn(target as any, name as never, "get" as never).mockImplementation(get as never);
    document.body.replaceChildren(this.box);
    Object.defineProperty(document.documentElement, "clientHeight", { configurable: true, get: () => { page.clamp(); return page.screen; } });
    Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, get: () => page.width });
    Object.defineProperty(window, "scrollY", { configurable: true, get: () => { page.clamp(); return page.scroller ? 0 : page.at; } });
    define(HTMLElement.prototype, "offsetHeight", function () { return page.rect(this).height; });
    define(HTMLElement.prototype, "scrollTop", function () { return this === page.scroller ? page.at : 0; });
    define(HTMLElement.prototype, "clientHeight", function () { return this === page.scroller ? page.screen : page.rect(this).height; });
    define(HTMLElement.prototype, "scrollHeight", function () { return page.listHeight() + (this === page.scroller ? 0 : page.above); });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) { return page.rect(this); });
    vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) { return (this.isConnected ? [page.rect(this)] : []) as any; });
    const scrollBy = (o: ScrollToOptions) => page.move(page.at + (o.top ?? 0));
    vi.stubGlobal("scrollBy", scrollBy);
    vi.spyOn(HTMLElement.prototype, "scrollBy").mockImplementation(scrollBy as never);
    const real = window.getComputedStyle.bind(window);
    vi.stubGlobal("getComputedStyle", (el: Element) => {
      const style = real(el);
      const own: Record<string, string> = {
        gridTemplateColumns: page.columns > 1 ? Array(page.columns).fill("100px").join(" ") : "none", rowGap: page.gap ? `${page.gap}px` : "normal",
        overflowY: el === page.scroller ? "auto" : "visible", paddingTop: "0px", paddingBottom: "0px", scrollMarginTop: "0px", scrollPaddingTop: "0px",
      };
      return new Proxy(style, { get: (_, name: string) => own[name] ?? (style as any)[name] });
    });
    vi.stubGlobal("ResizeObserver", class {
      constructor(run: () => void) { page.watchers.push(run); }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  }

  get list(): HTMLElement { return this.box.querySelector("[role=list]")!; }
  get scroller(): HTMLElement | null { return this.box.querySelector("[tabindex='0']"); }
  get items(): HTMLElement[] { return [...this.list.children] as HTMLElement[]; }
  get position(): number { return this.at; }
  get texts(): string[] { return this.items.map((el) => el.textContent!); }

  show(content: () => void): void {
    this.app = renderComposable(this.box, content);
  }
  /** Lets the browser say what changed, and paint. */
  frame(): void {
    if (this.hasMoved) this.tell();
    for (const run of this.watchers) run();
    if (this.hasMoved) this.tell();
  }
  /** As a person would, so everything reacts before the next frame. */
  scrollTo(at: number): void {
    this.move(at);
    this.tell();
  }
  scrollBy(delta: number): void { this.scrollTo(this.at + delta); }
  private tell(): void {
    this.hasMoved = false;
    (this.scroller ?? document).dispatchEvent(new Event("scroll"));
    flushSync();
  }
  private move(at: number): void {
    const visible = this.screen;
    const next = Math.max(0, Math.min((this.scroller ? 0 : this.above) + this.listHeight() - visible, at));
    if (next === this.at) return;
    this.at = next;
    this.hasMoved = true;
  }

  /** Where an item with this text is on the screen. */
  topOf(text: string): number | null {
    const el = this.items.find((x) => x.textContent === text);
    return el ? this.rect(el).top : null;
  }
  /** px of the screen that should show the list, but show nothing. */
  blank(): number {
    const list = this.rect(this.list);
    const [from, to] = [Math.max(0, list.top), Math.min(this.screen, list.bottom)];
    let covered = 0;
    let last = from;
    for (const { top, bottom } of this.items.map((el) => this.rect(el)).sort((a, b) => a.top - b.top)) {
      const [start, end] = [Math.max(last, top - this.gap), Math.min(to, bottom)];
      if (end > start) covered += end - start;
      last = Math.max(last, Math.min(to, bottom));
    }
    return Math.round(Math.max(0, to - from - covered));
  }

  private tops(): { tops: Map<Element, { top: number; height: number }>; height: number } {
    const tops = new Map<Element, { top: number; height: number }>();
    const px = (el: HTMLElement, name: string) => parseFloat(el.style.getPropertyValue(name)) || 0;
    let y = 0;
    const list = this.list;
    if (!list) return { tops, height: 0 };
    const items = [...list.children] as HTMLElement[];
    if (list.style.height) {
      for (const el of items) tops.set(el, { top: px(el, "top"), height: this.heightOf(el) });
      return { tops, height: px(list, "height") };
    }
    for (let i = 0; i < items.length; i += this.columns) {
      const line = items.slice(i, i + this.columns);
      if (i) y += this.gap;
      const height = Math.max(...line.map(this.heightOf));
      y += px(line[0], "margin-block-start");
      for (const el of line) tops.set(el, { top: y, height });
      y += height + px(line[0], "margin-block-end");
    }
    return { tops, height: y };
  }
  listHeight(): number { return this.tops().height; }

  /**
   * WebKit cuts the position off the moment anything asks for a size while the page is short, and never gives it back.
   * Chromium waits until the script is done.
   */
  private clamp(): void {
    if (this.list) this.move(this.at);
  }
  private rect(el: Element): DOMRect {
    this.clamp();
    const make = (top: number, height: number) => ({ top, bottom: top + height, height, left: 0, right: this.width, width: this.width }) as DOMRect;
    if (el === this.scroller) return make(0, this.screen);
    const { tops, height } = this.tops();
    const start = (this.scroller ? 0 : this.above) - this.at;
    if (el === this.list) return make(start, height);
    const place = tops.get(el);
    return place ? make(start + place.top, place.height) : make(0, 0);
  }

  close(): void {
    this.app?.dispose();
    this.app = undefined;
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (document.documentElement as any).clientHeight;
    delete (document.documentElement as any).clientWidth;
    delete (window as any).scrollY;
    document.body.replaceChildren();
  }
}
