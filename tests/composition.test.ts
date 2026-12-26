import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Column, CompositionLocalProvider, DisposableEffect, Element, Modifier, ReusableContent, ReusableContentHost, Row, compositionLocalOf,
  flushSync, key, movableContentOf, mutableStateOf, remember, renderComposable, renderToString, staticCompositionLocalOf, type Composition,
  type Content,
} from "../src/framework.ts";
import { Button, Text } from "../src/ui/index.ts";

let box: HTMLElement;
let app: Composition | undefined;
let log: string[];
beforeEach(() => {
  box = document.createElement("div");
  document.body.replaceChildren(box);
  log = [];
});
afterEach(() => {
  app?.dispose();
  app = undefined;
});
const show = (content: Content) => (app = renderComposable(box, content));
const texts = () => [...box.querySelectorAll("span")].map((e) => e.textContent);
const effect = (name: string) => DisposableEffect(name, () => {
  log.push(`+${name}`);
  return () => log.push(`-${name}`);
});

let made = 0;
beforeEach(() => (made = 0));
/** Shows which remembered instance it is. */
const Counter = (label: string) => {
  const serial = remember(() => ++made);
  const clicks = remember(() => mutableStateOf(0));
  effect(`${label}${serial}`);
  Button({ onClick: () => clicks.value++ }, () => Text(`${label}${serial}:${clicks.value}`));
};

describe("staticCompositionLocalOf", () => {
  it("reruns everything inside the provider when the value changes, and only then", () => {
    const Local = staticCompositionLocalOf(() => "default");
    const [value, other] = [mutableStateOf("a"), mutableStateOf(0)];
    const runs = { Leaf: 0, Quiet: 0 };
    const Leaf = () => { runs.Leaf++; Text(Local.current); };
    const Quiet = () => { runs.Quiet++; Leaf(); };
    show(() => {
      Text(other.value);
      Leaf();
      CompositionLocalProvider([Local.provides(value.value)], () => Column(() => Quiet()));
    });
    expect(texts()).toEqual(["0", "default", "a"]);
    other.value = 1;
    flushSync();
    expect(runs).toEqual({ Leaf: 2, Quiet: 1 });
    value.value = "b";
    flushSync();
    expect(texts()).toEqual(["1", "default", "b"]);
    expect(runs).toEqual({ Leaf: 3, Quiet: 2 });
  });

  it("updates readers when a local is added to or taken from a provider", () => {
    const [A, B] = [compositionLocalOf(() => "a0"), staticCompositionLocalOf(() => "b0")];
    const both = mutableStateOf(false);
    const Leaf = () => Text(A.current + B.current);
    show(() => CompositionLocalProvider(both.value ? [A.provides("a1"), B.provides("b1")] : [], () => Leaf()));
    expect(texts()).toEqual(["a0b0"]);
    both.value = true;
    flushSync();
    expect(texts()).toEqual(["a1b1"]);
    both.value = false;
    flushSync();
    expect(texts()).toEqual(["a0b0"]);
  });
});

describe("movableContentOf", () => {
  const click = () => {
    box.querySelector("button")!.click();
    flushSync();
  };

  it.each([[true, "first"], [false, "last"]])("moves state and elements between parents (new place before the old: %s)", (start) => {
    const top = mutableStateOf(start);
    show(() => {
      const counter = remember(() => movableContentOf(() => Counter("c")));
      Row({ as: "header" }, () => { if (top.value) counter(); });
      Column({ as: "footer" }, () => { if (!top.value) counter(); });
    });
    click();
    const button = box.querySelector("button")!;
    for (const now of [!start, start]) {
      top.value = now;
      flushSync();
      expect(box.querySelector(now ? "header" : "footer")!.firstElementChild).toBe(button);
      expect(box.querySelectorAll("button")).toHaveLength(1);
    }
    click();
    expect(texts()).toEqual(["c1:2"]);
    expect(log).toEqual(["+c1"]);
  });

  it("moves when the old parent itself goes away", () => {
    const wide = mutableStateOf(true);
    show(() => {
      const counter = remember(() => movableContentOf(() => Counter("c")));
      if (wide.value) Row(() => Column(() => counter()));
      else Element("section", {}, () => counter());
    });
    click();
    wide.value = false;
    flushSync();
    expect(box.querySelector("section")!.textContent).toBe("c1:1");
    expect(log).toEqual(["+c1"]);
  });

  it("passes arguments and runs again when they change", () => {
    const [top, label] = [mutableStateOf(true), mutableStateOf("a")];
    show(() => {
      const item = remember(() => movableContentOf((text: string) => Text(`${text}${remember(() => ++made)}`)));
      if (top.value) Row(() => item(label.value));
      else Column(() => item(`${label.value}!`));
    });
    label.value = "b";
    flushSync();
    expect(texts()).toEqual(["b1"]);
    top.value = false;
    flushSync();
    expect(texts()).toEqual(["b!1"]);
  });

  it("ends when it is not placed again, and starts new after that", () => {
    const on = mutableStateOf(true);
    show(() => {
      const counter = remember(() => movableContentOf(() => Counter("c")));
      if (on.value) counter();
    });
    on.value = false;
    flushSync();
    expect([box.childElementCount, log]).toEqual([0, ["+c1", "-c1"]]);
    on.value = true;
    flushSync();
    expect(texts()).toEqual(["c2:0"]);
  });

  it("gives each place its own state when shown twice", () => {
    const second = mutableStateOf(false);
    show(() => {
      const counter = remember(() => movableContentOf(() => Counter("c")));
      Row(() => counter());
      Row(() => { if (second.value) counter(); });
    });
    second.value = true;
    flushSync();
    expect(texts()).toEqual(["c1:0", "c2:0"]);
    second.value = false;
    flushSync();
    expect(log).toEqual(["+c1", "+c2", "-c2"]);
  });

  it("moves out of other movable content that ends", () => {
    const step = mutableStateOf(0);
    show(() => {
      const inner = remember(() => movableContentOf(() => Counter("i")));
      const outer = remember(() => movableContentOf(() => Row(() => { Text("outer"); inner(); })));
      if (step.value === 0) outer();
      else Column(() => inner());
    });
    click();
    step.value = 1;
    flushSync();
    expect(texts()).toEqual(["i1:1"]);
    expect(log).toEqual(["+i1"]);
  });

  it("reads the CompositionLocals of its new place", () => {
    const [Plain, Static] = [compositionLocalOf(() => "-"), staticCompositionLocalOf(() => "-")];
    const left = mutableStateOf(true);
    const Leaf = () => Text(Plain.current + Static.current);
    show(() => {
      const leaf = remember(() => movableContentOf(() => Leaf()));
      CompositionLocalProvider([Plain.provides("a"), Static.provides("A")], () => { if (left.value) leaf(); });
      CompositionLocalProvider([Plain.provides("b"), Static.provides("B")], () => { if (!left.value) leaf(); });
    });
    const span = box.querySelector("span");
    left.value = false;
    flushSync();
    expect(texts()).toEqual(["bB"]);
    expect(box.querySelector("span")).toBe(span);
  });

  it("applies state that changed in the same pass as the move", () => {
    const [top, n] = [mutableStateOf(true), mutableStateOf(0)];
    show(() => {
      const item = remember(() => movableContentOf(() => Column(() => Text(n.value))));
      Row(() => { if (top.value) item(); });
      Row(() => { if (!top.value) item(); });
    });
    n.value = 5;
    top.value = false;
    flushSync();
    expect(texts()).toEqual(["5"]);
    n.value = 6;
    flushSync();
    expect(texts()).toEqual(["6"]);
  });

  it("is exported to HTML and taken over by the browser", () => {
    const App = () => {
      const counter = remember(() => movableContentOf(() => Counter("c")));
      Row(() => counter());
    };
    const { html } = renderToString(() => App());
    made = 0;
    box.innerHTML = html;
    const button = box.querySelector("button");
    show(() => App());
    expect(box.innerHTML).toBe(html);
    expect(box.querySelector("button")).toBe(button);
    app!.dispose();
    app = undefined;
    expect(log).toEqual(["+c1", "-c1"]);
  });
});

describe("ReusableContent", () => {
  it("uses the elements again for another key, with new state and effects", () => {
    const id = mutableStateOf("a");
    show(() => ReusableContent(id.value, () => Row(() => { Counter(id.value); })));
    const button = box.querySelector("button")!;
    button.click();
    flushSync();
    expect(texts()).toEqual(["a1:1"]);
    id.value = "b";
    flushSync();
    expect(box.querySelector("button")).toBe(button);
    expect(texts()).toEqual(["b2:0"]);
    expect(log).toEqual(["+a1", "-a1", "+b2"]);
  });

  it("keeps state while the key is the same", () => {
    const [id, n] = [mutableStateOf("a"), mutableStateOf(0)];
    show(() => { Text(n.value); ReusableContent(id.value, () => Counter(`x${n.value}-`)); });
    n.value = 1;
    flushSync();
    expect(texts()).toEqual(["1", "x1-1:0"]);
  });

  it("restarts attachments of reused elements", () => {
    const id = mutableStateOf(1);
    const watch = (name: number) => Modifier.attach({
      name: "watch", value: name,
      setup: (_element, read) => {
        const started = read();
        log.push(`+${started}`);
        return () => log.push(`-${started}`);
      },
    });
    show(() => ReusableContent(id.value, () => Row({ modifier: watch(id.value) }, () => Text("x"))));
    id.value = 2;
    flushSync();
    expect(log).toEqual(["+1", "-1", "+2"]);
  });
});

describe("ReusableContentHost", () => {
  it("takes inactive content off the page, stops it, and uses its elements again", () => {
    const [active, n] = [mutableStateOf(true), mutableStateOf(0)];
    let runs = 0;
    show(() => {
      ReusableContentHost(active.value, () => Column(() => { runs++; Text(n.value); Counter("c"); }));
      Text("end");
    });
    const button = box.querySelector("button")!;
    active.value = false;
    flushSync();
    expect(texts()).toEqual(["end"]);
    expect(log).toEqual(["+c1", "-c1"]);
    n.value = 1;
    flushSync();
    expect(runs).toBe(1);
    active.value = true;
    flushSync();
    expect(texts()).toEqual(["1", "c2:0", "end"]);
    expect(box.querySelector("button")).toBe(button);
  });

  it("recycles rows: a pool of hosts with changing keys", () => {
    const rows = mutableStateOf(["a", "b"]);
    show(() => {
      for (const slot of [0, 1, 2]) {
        const id = rows.value[slot];
        key(slot, () => ReusableContentHost(id !== undefined, () => ReusableContent(id, () => Counter(id))));
      }
    });
    const before = [...box.querySelectorAll("button")];
    rows.value = ["b"];
    flushSync();
    expect(texts()).toEqual(["b3:0"]);
    rows.value = ["b", "c", "d"];
    flushSync();
    expect(texts()).toEqual(["b3:0", "c4:0", "d5:0"]);
    expect([...box.querySelectorAll("button")].slice(0, 2)).toEqual(before);
    expect(log).toEqual(["+a1", "+b2", "-a1", "-b2", "+b3", "+c4", "+d5"]);
  });

  it("exports nothing while inactive", () => {
    expect(renderToString(() => ReusableContentHost(false, () => Text("x"))).html).toBe("");
  });
});

describe("effects", () => {
  it("still run when an earlier one fails, and the error surfaces", () => {
    const ran = vi.fn();
    const box = document.createElement("div");
    expect(() => renderComposable(box, () => {
      DisposableEffect(1, () => { throw new Error("broken"); });
      DisposableEffect(2, ran);
    })).toThrow("broken");
    expect(ran).toHaveBeenCalledOnce();
  });
});

describe("a composable that fails", () => {
  it("does not keep the others from changing later", () => {
    const state = mutableStateOf(0);
    const Broken = () => { if (state.value === 1) throw new Error("broken"); Text(`a${state.value}`); };
    const Fine = () => Text(`b${state.value}`);
    show(() => { Broken(); Fine(); });
    state.value = 1;
    expect(() => flushSync()).toThrow("broken");
    state.value = 2;
    flushSync();
    expect(texts()).toEqual(["a2", "b2"]);
  });

  it("is let go of after a render on the server", async () => {
    const { activeCompositions } = await import("../src/runtime/composer.ts");
    const before = activeCompositions().length;
    expect(() => renderToString(() => { throw new Error("broken"); })).toThrow("broken");
    expect(activeCompositions()).toHaveLength(before);
  });
});
