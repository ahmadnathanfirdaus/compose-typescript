import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Column, CompositionLocalProvider, DisposableEffect, Element, LaunchedEffect, Modifier, Row, compositionLocalOf,
  derivedStateOf, flushSync, key, mutableStateOf, remember, renderComposable, renderToString, type Composition, type Content,
} from "../src/framework.ts";
import { Button, Checkbox, Text, TextField } from "../src/ui/index.ts";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
});
const show = (content: Content) => (app = renderComposable(box, content));
const texts = (sel = "span") => [...box.querySelectorAll(sel)].map((e) => e.textContent);

describe("state and recomposition", () => {
  it("updates text without replacing the element", () => {
    show(function App() {
      const n = remember(() => mutableStateOf(0));
      Button({ onClick: () => n.value++ }, () => Text(`n=${n.value}`));
    });
    const button = box.querySelector("button")!;
    const span = box.querySelector("span")!;
    button.click();
    button.click();
    flushSync();
    expect(span.textContent).toBe("n=2");
    expect(box.querySelector("span")).toBe(span);
  });

  it("updates by itself in a microtask", async () => {
    const s = mutableStateOf("a");
    show(() => Text(s.value));
    s.value = "b";
    expect(texts()).toEqual(["a"]);
    await Promise.resolve();
    expect(texts()).toEqual(["b"]);
  });

  it("only reruns the scope that reads the state, and skips children with the same arguments", () => {
    const a = mutableStateOf(1);
    const runs = { Parent: 0, Same: 0, Changed: 0 };
    function Same(o: { m: typeof Modifier }) { runs.Same++; Text("same", { modifier: o.m }); }
    function Changed(v: number) { runs.Changed++; Text(v); }
    function Parent() { runs.Parent++; Same({ m: Modifier.padding(8) }); Changed(a.value); }
    let rootRuns = 0;
    show(() => { rootRuns++; Parent(); });
    a.value = 2;
    flushSync();
    expect(runs).toEqual({ Parent: 2, Same: 1, Changed: 2 });
    expect(rootRuns).toBe(1);
  });

  it("remember is safe inside an if: neighbouring state is not mixed up", () => {
    const visible = mutableStateOf(false);
    let second!: { value: string };
    show(() => {
      if (visible.value) {
        const first = remember(() => mutableStateOf("first"));
        Text(first.value);
      }
      second = remember(() => mutableStateOf("second"));
      Text(second.value);
    });
    second.value = "changed";
    flushSync();
    visible.value = true;
    flushSync();
    expect(texts()).toEqual(["first", "changed"]);
    visible.value = false;
    flushSync();
    expect(texts()).toEqual(["changed"]);
  });

  it("remember with a key computes again", () => {
    const id = mutableStateOf(1);
    const calc = vi.fn((v: number) => `user ${v}`);
    show(() => Text(remember(id.value, () => calc(id.value))));
    id.value = 2;
    flushSync();
    expect(texts()).toEqual(["user 2"]);
    expect(calc).toHaveBeenCalledTimes(2);
  });

  it("derivedStateOf only triggers when its result changes", () => {
    const n = mutableStateOf(1);
    const big = derivedStateOf(() => n.value > 10);
    let runs = 0;
    show(() => { runs++; Text(String(big.value)); });
    n.value = 5;
    flushSync();
    expect(runs).toBe(1);
    n.value = 11;
    flushSync();
    expect(texts()).toEqual(["true"]);
  });

  it("stops endless recomposition", () => {
    const n = mutableStateOf(0);
    expect(() => show(() => { Text(n.value); n.value++; })).toThrow(/does not stop/);
  });
});

describe("lists", () => {
  it("key() keeps elements and state when the order changes", () => {
    const ids = mutableStateOf([1, 2, 3]);
    let made = 0;
    function Item(id: number) {
      const serial = remember(() => ++made);
      Text(`${id}:${serial}`);
    }
    show(() => Column(() => { for (const id of ids.value) key(id, () => Item(id)); }));
    const before = [...box.querySelectorAll("span")];
    ids.value = [3, 1, 4];
    flushSync();
    expect(texts()).toEqual(["3:3", "1:1", "4:4"]);
    const after = [...box.querySelectorAll("span")];
    expect(after[0]).toBe(before[2]);
    expect(after[1]).toBe(before[0]);
  });

  it("stays in order through many shuffles", () => {
    const ids = mutableStateOf<number[]>([]);
    show(() => {
      Text("start");
      for (const id of ids.value) key(id, () => { Text(id); if (id % 2) Text(`${id}!`); });
      Text("end");
    });
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 200; i++) {
      const next = Array.from({ length: 12 }, (_, k) => k).filter(() => rand() > 0.4).sort(() => rand() - 0.5);
      ids.value = next;
      flushSync();
      expect(texts()).toEqual(["start", ...next.flatMap((n) => (n % 2 ? [`${n}`, `${n}!`] : [`${n}`])), "end"]);
    }
  });
});

describe("effects and CompositionLocal", () => {
  it("DisposableEffect cleans up when the key changes and on leaving", () => {
    const log: string[] = [];
    const id = mutableStateOf(1);
    const on = mutableStateOf(true);
    show(() => {
      if (on.value) DisposableEffect(id.value, () => {
        const v = id.value;
        log.push(`+${v}`);
        return () => log.push(`-${v}`);
      });
    });
    id.value = 2;
    flushSync();
    on.value = false;
    flushSync();
    expect(log).toEqual(["+1", "-1", "+2", "-2"]);
  });

  it("LaunchedEffect is cancelled on leaving", () => {
    const on = mutableStateOf(true);
    let signal!: AbortSignal;
    show(() => { if (on.value) LaunchedEffect("x", async (scope) => { signal = scope.signal; }); });
    expect(signal.aborted).toBe(false);
    on.value = false;
    flushSync();
    expect(signal.aborted).toBe(true);
  });

  it("a changed CompositionLocal reaches past skipped children", () => {
    const Local = compositionLocalOf(() => "default");
    const v = mutableStateOf("a");
    function Leaf() { Text(Local.current); }
    function Middle() { Leaf(); }
    show(() => {
      Leaf();
      CompositionLocalProvider([Local.provides(v.value)], () => Middle());
    });
    v.value = "b";
    flushSync();
    expect(texts()).toEqual(["default", "b"]);
  });
});

describe("widget", () => {
  it("TextField follows the state even when a change is refused", () => {
    const digits = mutableStateOf("1");
    show(() => TextField({ label: "Angka", value: digits.value, onValueChange: (v) => { if (/^\d*$/.test(v)) digits.value = v; } }));
    const input = box.querySelector("input")!;
    input.value = "12";
    input.dispatchEvent(new Event("input"));
    expect([digits.value, input.value]).toEqual(["12", "12"]);
    input.value = "12a";
    input.dispatchEvent(new Event("input"));
    expect([digits.value, input.value]).toEqual(["12", "12"]);
  });

  it("Checkbox calls onCheckedChange", () => {
    const c = mutableStateOf(false);
    show(() => Checkbox({ label: "Agree", checked: c.value, onCheckedChange: (v) => (c.value = v) }));
    box.querySelector("input")!.click();
    expect(c.value).toBe(true);
  });

  it("the last modifier wins, and modifiers can be compared", () => {
    expect(Modifier.padding(8).equals(Modifier.padding(8))).toBe(true);
    expect(Modifier.padding(8).equals(Modifier.padding(9))).toBe(false);
    const classes = (m: typeof Modifier) => m.toProps().classes.sort();
    expect(classes(Modifier.padding(8).padding({ left: 2 })))
      .toEqual(classes(Modifier.padding({ vertical: 8, right: 8, left: 2 })));
    expect(() => Modifier.hover((m) => m.md((x) => x))).toThrow(/nested/);
  });
});

describe("exporting HTML and hydration", () => {
  const n = mutableStateOf(0);
  const App = () => Row({ modifier: Modifier.padding(4) }, () => {
    Text("<b>&");
    Button({ onClick: () => n.value++ }, () => Text(`click ${n.value}`));
  });

  it("escapes text and produces CSS", () => {
    const { html, css } = renderToString(App);
    expect(html).toContain("&lt;b&gt;&amp;");
    expect(css).toContain("padding-left:4px");
    expect(() => renderToString(() => Element("div", { modifier: Modifier.css({ color: "red}</style>" }) }))).toThrow(/Invalid CSS value/);
  });

  it("does not run effects while exporting", () => {
    const effect = vi.fn();
    renderToString(() => LaunchedEffect(1, effect));
    expect(effect).not.toHaveBeenCalled();
  });

  it("takes over existing elements", () => {
    box.innerHTML = renderToString(App).html;
    const button = box.querySelector("button")!;
    const html = box.innerHTML;
    show(App);
    expect(box.querySelector("button")).toBe(button);
    expect(box.innerHTML).toBe(html);
    button.click();
    flushSync();
    expect(button.textContent).toBe("click 1");
  });

  it("repairs HTML that does not match", () => {
    box.innerHTML = "<p>wrong</p><p>left</p>";
    show(() => Text("right"));
    expect(box.innerHTML).toMatch(/^<span[^>]*>right<\/span>$/);
  });
});
