import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Box, Canvas, Element, Modifier, basicMarquee, drawBehind, flushSync, focusProperties, mutableStateOf, onKeyEvent,
  renderComposable, renderToString, selectable, selectableGroup, toggleable, triStateToggleable, type Composition, type DrawScope,
  type ModifierChain,
} from "../src/framework.ts";
import { Shapes, Text } from "../src/ui/index.ts";

let app: Composition | undefined;
let box: HTMLElement;
afterEach(() => {
  app?.dispose();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const mount = (content: () => void, html = "") => {
  box = document.createElement("div");
  box.innerHTML = html;
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box.firstElementChild as HTMLElement;
};
const settle = () => new Promise<void>((r) => queueMicrotask(r));
const attrsOf = (m: typeof Modifier) => m.toProps().attrs;

describe("graphicsLayer", () => {
  it("as an object it is CSS, and has no transform at rest", () => {
    const { css } = renderToString(() => Box({ modifier: Modifier.graphicsLayer({ translationX: 4, rotationZ: 10, scaleX: 2, alpha: 0.5 }) }));
    expect(css).toContain("transform:translate(4px,0px) rotate(10deg) scale(2,1)");
    expect(css).toContain("opacity:0.5");
    expect(renderToString(() => Box({ modifier: Modifier.graphicsLayer({ translationX: 0, scaleX: 1 }) })).css).toContain("transform:none");
    expect(renderToString(() => Box({ modifier: Modifier.graphicsLayer({ rotationY: 30, cameraDistance: 500 }) })).css)
      .toContain("transform:perspective(500px) rotateY(30deg)");
  });

  it("as a function it follows state without recomposition, one write per batch", async () => {
    const [x, alpha] = [mutableStateOf(0), mutableStateOf(1)];
    let runs = 0;
    const layer = vi.fn(() => ({ translationX: x.value, alpha: alpha.value }));
    const el = mount(() => {
      runs++;
      Box({ modifier: Modifier.graphicsLayer(layer) });
    });
    expect(el.style.transform).toBe("none");
    layer.mockClear();
    x.value = 5;
    x.value = 10;
    alpha.value = 0.25;
    await settle();
    expect(layer).toHaveBeenCalledOnce();
    expect([el.style.transform, el.style.opacity, runs]).toEqual(["translate(10px,0px)", "0.25", 1]);
  });

  it("has the right first frame in exported HTML, and hydration keeps it", async () => {
    const x = mutableStateOf(12);
    const App = () => Box({ modifier: Modifier.graphicsLayer(() => ({ translationX: x.value })) });
    const { html } = renderToString(App);
    expect(html).toContain('style="transform:translate(12px,0px)"');
    const el = mount(App, html);
    expect(el.style.transform).toBe("translate(12px,0px)");
    x.value = 20;
    await settle();
    expect(el.style.transform).toBe("translate(20px,0px)");
  });

  it("keeps the current value when the composable reruns, follows a new function, and cleans up", async () => {
    const [x, other, mode] = [mutableStateOf(1), mutableStateOf(100), mutableStateOf("x")];
    const el = mount(() => {
      const source = mode.value === "x" ? x : other;
      Box({ modifier: mode.value === "off" ? Modifier : Modifier.graphicsLayer(() => ({ translationX: source.value, ...(source === x && { blur: 2 }) })) });
    });
    x.value = 7;
    await settle();
    mode.value = "other";
    flushSync();
    expect([el.style.transform, el.style.filter]).toEqual(["translate(100px,0px)", ""]);
    other.value = 101;
    await settle();
    expect(el.style.transform).toBe("translate(101px,0px)");
    x.value = 8;
    await settle();
    expect(el.style.transform).toBe("translate(101px,0px)");
    mode.value = "off";
    flushSync();
    expect(el.style.transform).toBe("");
    other.value = 5;
    await settle();
    expect(el.style.transform).toBe("");
  });
});

describe("other looks", () => {
  it("clip() still cuts to the box, and takes a corner size or a path", () => {
    const css = (m: typeof Modifier) => renderToString(() => Box({ modifier: m })).css;
    expect(css(Modifier.clip())).toContain("overflow:hidden");
    expect(css(Modifier.clip())).not.toContain("border-radius");
    expect(css(Modifier.clip(Shapes.medium))).toContain("border-radius:var(--ui-corners-medium)");
    expect(css(Modifier.clip({ path: "circle(50%)" }))).toContain("clip-path:circle(50%)");
    expect(css(Modifier.rotate(45).scale(2).blur(3))).toMatch(/rotate:45deg[^]*scale:2 2[^]*filter:blur\(3px\)/);
  });

  it("sizeIn, wrapContentSize, and matchParentSize", () => {
    const css = renderToString(() => {
      Box({ modifier: Modifier.sizeIn({ minWidth: 10, maxHeight: 20 }) });
      Box({ modifier: Modifier.wrapContentSize() });
      Box({ modifier: Modifier.matchParentSize() });
    }).css;
    for (const rule of ["min-width:10px", "max-height:20px", "width:fit-content", "height:fit-content", "contain:size"]) expect(css).toContain(rule);
  });

  const stubCanvas = () => {
    const context = { setTransform: vi.fn(), clearRect: vi.fn(), save: vi.fn(), restore: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(40);
    vi.stubGlobal("devicePixelRatio", 2);
    return context;
  };

  it("drawBehind draws at screen density, redraws on state only, and leaves the children alone", async () => {
    const context = stubCanvas();
    const [level, label] = [mutableStateOf(1), mutableStateOf("a")];
    const draw = vi.fn((s: DrawScope) => void [s.size, level.value]);
    const App = () => Box({ modifier: Modifier.then(drawBehind(draw)) }, () => Text(label.value));
    const { html } = renderToString(App);
    expect(html).not.toContain("canvas");
    const el = mount(App, html);
    const canvas = el.shadowRoot!.querySelector("canvas")!;
    expect([canvas.width, canvas.height]).toEqual([200, 80]);
    expect(context.setTransform).toHaveBeenLastCalledWith(2, 0, 0, 2, 0, 0);
    expect(draw.mock.calls[0][0].size).toEqual({ width: 100, height: 40 });
    level.value = 2;
    await settle();
    expect(draw).toHaveBeenCalledTimes(2);
    label.value = "b";
    flushSync();
    expect([el.textContent, el.children.length, draw.mock.calls.length]).toEqual(["b", 1, 2]);
  });

  it("drawBehind explains where it does not work", () => {
    stubCanvas();
    vi.spyOn(HTMLElement.prototype, "attachShadow").mockImplementation(() => { throw new Error("NotSupported"); });
    expect(() => mount(() => Element("button", { modifier: Modifier.then(drawBehind(() => {})) }))).toThrow(/does not work on <button>/);
  });

  it("Canvas is an image with a name, or hidden decoration", () => {
    const named = renderToString(() => Canvas({ contentDescription: "Chart" }, () => {})).html;
    expect(named).toContain('role="img"');
    expect(named).toContain('aria-label="Chart"');
    expect(renderToString(() => Canvas({}, () => {})).html).toContain('aria-hidden="true"');
  });

  it("basicMarquee moves only text that does not fit, and never with reduced motion", () => {
    let width = 300;
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(() => width);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    let resized!: () => void;
    vi.stubGlobal("ResizeObserver", class { constructor(run: () => void) { resized = run; } observe() {} disconnect() {} });
    const cancel = vi.fn();
    const animate = vi.fn((_frames: Keyframe[], _options: KeyframeAnimationOptions) => ({ cancel, pause: vi.fn(), play: vi.fn() }));
    HTMLElement.prototype.animate = animate as never;
    let reduced = false;
    vi.stubGlobal("matchMedia", () => ({ get matches() { return reduced; }, addEventListener: () => {} }));
    mount(() => Text("long", { modifier: Modifier.then(basicMarquee({ velocity: 100, delay: 1000 })) }));
    resized();
    expect(animate.mock.calls[0][0].at(-1)).toMatchObject({ textIndent: "-200px" });
    expect(animate.mock.calls[0][1]).toEqual({ duration: 4000, iterations: 3 });
    width = 100;
    resized();
    expect(cancel).toHaveBeenCalledOnce();
    [width, reduced] = [300, true];
    resized();
    expect(animate).toHaveBeenCalledOnce();
  });
});

describe("semantics", () => {
  it("takes a label, or everything at once with false kept as a word", () => {
    expect(attrsOf(Modifier.semantics("Close"))).toEqual({ "aria-label": "Close" });
    expect(attrsOf(Modifier.semantics({
      label: "Section", role: "button", expanded: false, disabled: true, selected: true, description: "Open details", liveRegion: "polite", hidden: false,
    }))).toEqual({
      "aria-label": "Section", role: "button", "aria-expanded": "false", "aria-disabled": "true", "aria-pressed": "true",
      "aria-description": "Open details", "aria-live": "polite", "aria-hidden": "false",
    });
    expect(attrsOf(Modifier.semantics({ heading: true }))).toEqual({ role: "heading", "aria-level": 2 });
    expect(attrsOf(Modifier.semantics({ progress: { value: 3, max: 5 }, stateDescription: "3 of 5" })))
      .toEqual({ role: "progressbar", "aria-valuenow": 3, "aria-valuemin": 0, "aria-valuemax": 5, "aria-valuetext": "3 of 5" });
    expect(attrsOf(Modifier.semantics({ stateDescription: "3 of 5", description: "Value" }))).toEqual({ "aria-description": "3 of 5. Value" });
  });
});

describe("selection", () => {
  it("toggleable and triStateToggleable report their state per role", () => {
    const off = { value: false, onValueChange: () => {} };
    expect(attrsOf(toggleable(off))).toMatchObject({ role: "checkbox", "aria-checked": "false", tabindex: 0 });
    expect(attrsOf(toggleable({ ...off, role: "button" }))).toMatchObject({ role: "button", "aria-pressed": "false" });
    expect(attrsOf(triStateToggleable({ state: "indeterminate", onClick: () => {} }))).toMatchObject({ "aria-checked": "mixed" });
    const disabled = attrsOf(toggleable({ ...off, enabled: false }));
    expect(disabled).toMatchObject({ "aria-disabled": "true", "aria-checked": "false" });
    expect(disabled).not.toHaveProperty("tabindex");
    expect(attrsOf(selectable({ selected: true, onClick: () => {}, role: "tab" }))).toMatchObject({ role: "tab", "aria-selected": "true" });
  });

  it("toggles with a click and with Space, and never when disabled", () => {
    const [on, enabled] = [mutableStateOf(false), mutableStateOf(true)];
    const el = mount(() => Box({ modifier: toggleable({ value: on.value, onValueChange: (v) => (on.value = v), enabled: enabled.value }) }));
    el.click();
    flushSync();
    expect(el.getAttribute("aria-checked")).toBe("true");
    el.dispatchEvent(new KeyboardEvent("keydown", { key: " ", cancelable: true }));
    flushSync();
    expect(on.value).toBe(false);
    enabled.value = false;
    flushSync();
    el.click();
    expect(on.value).toBe(false);
  });

  it("selectableGroup has one Tab stop, and arrow keys select in a radio group", () => {
    const chosen = mutableStateOf("b");
    const el = mount(() => Box({ modifier: selectableGroup({ label: "Color" }) }, () => {
      for (const v of ["a", "b", "c"]) Box({ modifier: selectable({ selected: chosen.value === v, onClick: () => (chosen.value = v) }).id(v) });
    }));
    const [a, b, c] = [...el.children] as HTMLElement[];
    expect([el.getAttribute("role"), el.getAttribute("aria-label")]).toEqual(["radiogroup", "Color"]);
    expect([a.tabIndex, b.tabIndex, c.tabIndex]).toEqual([-1, 0, -1]);
    b.focus();
    const press = (key: string) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      flushSync();
    };
    press("ArrowRight");
    expect([document.activeElement, chosen.value, c.tabIndex]).toEqual([c, "c", 0]);
    press("ArrowDown");
    expect([document.activeElement, chosen.value]).toEqual([a, "a"]);
    press("End");
    expect(chosen.value).toBe("c");
  });
});

it("modifiers with + add up through then(), and keep their names between runs", () => {
  const chain = () => Modifier.then(onKeyEvent(() => {})).then(onKeyEvent(() => {}).then(onKeyEvent(() => {}))).then(focusProperties({}));
  const names = () => chain().toProps().attachments!.map((a) => a.name);
  expect(names()).toEqual(["onKeyEvent+", "onKeyEvent+1", "onKeyEvent+2", "focusProperties"]);
  expect(names()).toEqual(names());
});

describe("a chain that is added inside a condition", () => {
  const classesOf = (m: ModifierChain) => [...m.toProps().classes].sort();
  const card = Modifier.padding(16).background("red");

  it("applies in that condition only", () => {
    for (const name of ["hover", "focus", "active", "sm", "md", "lg", "xl"] as const) {
      expect(classesOf(Modifier[name]((m) => m.then(card))), name).toEqual(classesOf(Modifier[name]((m) => m.padding(16).background("red"))));
    }
    expect(classesOf(Modifier.hover((m) => m.then(card)))).not.toEqual(classesOf(card));
    expect(classesOf(Modifier.color("blue").then(card))).toEqual(classesOf(Modifier.color("blue").padding(16).background("red")));
  });

  it("cannot bring a condition of its own", () => {
    expect(() => Modifier.md((m) => m.then(Modifier.hover((h) => h.color("red"))))).toThrow("cannot be nested");
  });
});
