import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Box, BoxWithConstraints, DisableSelection, Element, Layout, SubcomposeLayout, Modifier, flushSync, mutableStateOf, remember,
  renderComposable, renderToString, type Composition, type MeasurePolicy,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";

let app: Composition | undefined;
let width = 200;
let observers: (() => void)[] = [];
beforeEach(() => {
  width = 200;
  observers = [];
  vi.stubGlobal("ResizeObserver", class {
    constructor(run: () => void) { observers.push(run); }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) { return Number(this.dataset.w ?? 0); });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(10);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const mount = (content: () => void, html = "") => {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box.firstElementChild as HTMLElement;
};
const settle = () => new Promise<void>((r) => setTimeout(r));
const block = (w: number) => Element("i", { modifier: Modifier.attr("data-w", w) });

it("BoxWithConstraints starts from `initial`, so hydration matches, and then uses the real width", () => {
  const App = () => BoxWithConstraints({ initial: { maxWidth: 320 } }, ({ maxWidth, maxHeight }) => Text(`${maxWidth} ${maxHeight}`));
  const { html, css } = renderToString(App);
  expect(html).toContain("320 Infinity");
  expect(css).toContain("container-type:inline-size");
  const el = mount(App, html);
  expect(el.textContent).toBe("200 Infinity");
  width = 500;
  observers[0]();
  flushSync();
  expect(el.textContent).toBe("500 Infinity");
});

describe("Layout", () => {
  const stairs = (gap: () => number): MeasurePolicy => (children, { maxWidth }) => {
    let y = 0;
    for (const child of children) {
      const p = child.measure({ maxWidth });
      p.place(y, y);
      y += p.height + gap();
    }
    return { width: 50, height: y };
  };

  it("is in normal flow in exported HTML, and placed once measured", () => {
    const App = () => Layout({ measurePolicy: stairs(() => 0) }, () => { block(1); block(2); });
    const { html } = renderToString(App);
    expect(html).not.toContain("style=");
    const el = mount(App, html);
    const [a, b] = [...el.children] as HTMLElement[];
    expect([a.style.position, a.style.top, b.style.top, b.style.left, b.style.maxWidth, b.style.visibility]).toEqual(["absolute", "0px", "10px", "10px", "200px", ""]);
    expect([el.style.width, el.style.height]).toEqual(["50px", "20px"]);
  });

  it("measures again for state it reads and for new children", async () => {
    const [gap, more] = [mutableStateOf(0), mutableStateOf(false)];
    const policy = stairs(() => gap.value);
    let runs = 0;
    const el = mount(() => {
      runs++;
      Layout({ measurePolicy: policy }, () => { block(1); if (more.value) block(2); });
    });
    gap.value = 5;
    await settle();
    expect([el.style.height, runs]).toEqual(["15px", 1]);
    more.value = true;
    flushSync();
    await settle();
    expect([el.style.height, (el.children[1] as HTMLElement).style.top]).toEqual(["30px", "15px"]);
  });

  it("a child that is not placed stays hidden", () => {
    const el = mount(() => Layout({ measurePolicy: ([a]) => { a.measure(); return { width: 0, height: 0 }; } }, () => block(1)));
    expect((el.firstElementChild as HTMLElement).style.visibility).toBe("hidden");
  });
});

it("SubcomposeLayout composes as many as fit, keeps their state, and shows `initial` in exported HTML", async () => {
  const created: number[] = [];
  const Chip = (n: number) => {
    remember(() => created.push(n));
    block(80);
  };
  const App = () => SubcomposeLayout({
    initial: () => Text("all"),
    measurePolicy: (scope, { maxWidth }) => {
      let x = 0;
      for (let i = 0; i < 5; i++) {
        const [chip] = scope.subcompose(i, () => Chip(i));
        const p = chip.measure();
        if (x + p.width > maxWidth) break;
        p.place(x, 0);
        x += p.width;
      }
      return { width: x, height: 10 };
    },
  });
  const { html } = renderToString(App);
  expect(html).toContain("all");
  const el = mount(App, html);
  const lefts = () => [...el.querySelectorAll<HTMLElement>("i")].filter((x) => !x.style.visibility).map((x) => x.style.left);
  expect([lefts(), el.textContent]).toEqual([["0px", "80px"], ""]);
  width = 400;
  observers[0]();
  await settle();
  expect(lefts()).toEqual(["0px", "80px", "160px", "240px", "320px"]);
  expect(created).toEqual([0, 1, 2, 3, 4]);
  width = 100;
  observers[0]();
  await settle();
  expect(el.children.length).toBe(2);
});

it("DisableSelection is a normal container", () => {
  const { css, html } = renderToString(() => DisableSelection({ modifier: Modifier.padding(4) }, () => Box({})));
  expect(css).toContain("user-select:none");
  expect(html).toMatch(/^<div[^>]*><div/);
});
