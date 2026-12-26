import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import {
  Column, CompositionLocalProvider, DisposableEffect, ErrorBoundary, LaunchedEffect, LazyColumn, Modifier, ReusableContent, ReusableContentHost,
  SideEffect, SubcomposeLayout, compositionLocalOf, flushSync, key, movableContentOf, mutableStateOf, onErrorReport, remember, rememberCoroutineScope,
  rememberId, renderComposable, renderToString, retain, type Composition, type Content, type ErrorReport,
} from "../src/framework.ts";
import { Button, Text } from "../src/ui/index.ts";
import { activeCompositions } from "../src/runtime/composer.ts";
import { mount } from "../src/app/render.ts";

let box: HTMLElement;
let app: Composition | undefined;
let log: string[];
let reports: ErrorReport[];
let written: MockInstance;
let stop: () => void;
beforeEach(() => {
  box = document.createElement("div");
  document.body.replaceChildren(box);
  log = [];
  reports = [];
  stop = onErrorReport((report) => reports.push(report));
  written = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  stop();
  vi.restoreAllMocks();
});
const show = (content: Content) => (app = renderComposable(box, content));
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const text = () => box.textContent;
const click = (label: string) => {
  [...box.querySelectorAll("button")].find((b) => b.textContent!.startsWith(label))!.click();
  flushSync();
};
const effect = (name: string) => DisposableEffect(name, () => {
  log.push(`+${name}`);
  return () => log.push(`-${name}`);
});
const Counter = (label: string) => {
  const clicks = remember(() => mutableStateOf(0));
  Button({ onClick: () => clicks.value++ }, () => Text(`${label}${clicks.value}`));
};
const Failed = (error: unknown, retry: () => void) => Button({ onClick: retry }, () => Text(`failed: ${(error as Error).message}`));
const summary = () => reports.map((r) => [(r.error as Error).message, r.during, r.isHandled]);

describe("ErrorBoundary while composing", () => {
  it("shows the fallback the first time, next to the rest of the page", () => {
    const Broken = () => { effect("broken"); Text("half"); throw new Error("no"); };
    show(() => {
      Counter("a");
      ErrorBoundary({ fallback: Failed }, () => { Column({}, () => { Text("start"); Broken(); }); });
      Counter("b");
    });
    expect(text()).toBe("a0failed: nob0");
    click("a");
    click("b");
    expect(text()).toBe("a1failed: nob1");
    expect(log).toEqual([]);
    expect(summary()).toEqual([["no", "compose", true]]);
    expect(reports[0].composables.slice(0, 3)).toEqual(["Broken", "Column", "ErrorBoundary"]);
    expect(written.mock.calls).toEqual([[reports[0].error]]);
  });

  it("steps in when a scope below reruns alone, and stops what was there", () => {
    const fails = mutableStateOf(false);
    const Deep = () => { effect("deep"); if (fails.value) throw new Error("later"); Text("fine"); };
    show(() => {
      Counter("a");
      ErrorBoundary({ fallback: Failed }, () => { effect("outer"); Column({}, () => Deep()); });
    });
    click("a");
    fails.value = true;
    flushSync();
    expect(text()).toBe("a1failed: later");
    expect(log).toEqual(["+outer", "+deep", "-outer", "-deep"]);
    expect(reports[0].composables[0]).toBe("Deep");
    // Nothing of the old content listens anymore.
    fails.value = false;
    flushSync();
    expect(text()).toBe("a1failed: later");
    click("failed");
    expect(text()).toBe("a1fine");
    expect(log.slice(4)).toEqual(["+outer", "+deep"]);
    expect(written).toHaveBeenCalledTimes(1);
  });

  it("retry composes from scratch, and keeps the fallback while it still fails", () => {
    let fails = true;
    const Part = () => { Counter("c"); if (fails) throw new Error("again"); };
    show(() => ErrorBoundary({ fallback: Failed }, () => Part()));
    const button = box.querySelector("button");
    click("failed");
    expect([text(), box.querySelector("button") === button, reports.length]).toEqual(["failed: again", true, 2]);
    fails = false;
    click("failed");
    expect(text()).toBe("c0");
  });

  it("the innermost boundary catches, and a broken fallback goes to the next one", () => {
    const fails = mutableStateOf(false);
    const Part = () => { if (fails.value) throw new Error("part"); Text("part"); };
    const brokenFallback = () => { Text("half"); throw new Error("fallback"); };
    show(() => ErrorBoundary({ fallback: Failed }, () => {
      Counter("a");
      ErrorBoundary({ fallback: () => Text("inner") }, () => { throw new Error("x"); });
      ErrorBoundary({ fallback: brokenFallback }, () => Part());
    }));
    expect(text()).toBe("a0innerpart");
    fails.value = true;
    flushSync();
    expect(text()).toBe("failed: fallback");
    expect(summary().slice(1)).toEqual([["part", "compose", true], ["fallback", "compose", true]]);
  });

  it("a broken fallback goes to the next boundary the first time too, or out", () => {
    const Inner = () => ErrorBoundary({ fallback: () => { throw new Error("fallback"); } }, () => { throw new Error("x"); });
    show(() => ErrorBoundary({ fallback: Failed }, () => Inner()));
    expect(text()).toBe("failed: fallback");
    expect(() => renderComposable(document.createElement("div"), () => Inner())).toThrow("fallback");
    expect(reports.at(-1)!.isHandled).toBe(false);
  });

  it("tries again when a reset key changes, and only then", () => {
    const id = mutableStateOf(1);
    const other = mutableStateOf(0);
    const Item = (n: number) => { if (n === 1) throw new Error("one"); Text(`item ${n}`); };
    show(() => {
      const [n, o] = [id.value, other.value];
      ErrorBoundary({ fallback: Failed, resetKeys: [n] }, () => { Item(n); Text(` ${o}`); });
    });
    other.value = 1;
    flushSync();
    expect([text(), reports.length]).toEqual(["failed: one", 1]);
    id.value = 2;
    flushSync();
    expect(text()).toBe("item 2 1");
  });

  it("tells onError once per error, with the report, and survives when that fails", () => {
    const onError = vi.fn(() => { throw new Error("listener"); });
    show(() => ErrorBoundary({ fallback: Failed, onError }, () => { throw new Error("no"); }));
    expect(onError.mock.calls).toEqual([[reports[0].error, reports[0]]]);
    expect(text()).toBe("failed: no");
  });

  it("the content reads CompositionLocals from around the boundary, and so does the fallback", () => {
    const Local = compositionLocalOf(() => "default");
    const [value, fails] = [mutableStateOf("a"), mutableStateOf(false)];
    show(() => CompositionLocalProvider([Local.provides(value.value)], () => {
      ErrorBoundary({ fallback: () => Text(`f${Local.current}`) }, () => { if (fails.value) throw new Error("x"); Text(Local.current); });
    }));
    fails.value = true;
    flushSync();
    value.value = "b";
    flushSync();
    expect(text()).toBe("fb");
  });

  it("lets the others of the same change run", () => {
    const state = mutableStateOf(0);
    const Broken = () => { if (state.value) throw new Error(`broken${state.value}`); };
    const Reader = () => Text(`r${state.value}`);
    show(() => {
      Reader();
      ErrorBoundary({ fallback: Failed }, () => Broken());
      ErrorBoundary({ fallback: Failed }, () => Broken());
      Reader();
    });
    state.value = 1;
    flushSync();
    expect(text()).toBe("r1failed: broken1failed: broken1r1");
  });
});

describe("without a boundary", () => {
  it("the others still run in the same change, and each error is told once", () => {
    const state = mutableStateOf(0);
    const Broken = (name: string) => { if (state.value === 1) throw new Error(name); Text(name); };
    const Reader = () => Text(`r${state.value}`);
    show(() => { Broken("x"); Broken("y"); Reader(); });
    state.value = 1;
    expect(() => flushSync()).toThrow("x");
    expect(text()).toContain("r1");
    expect(summary()).toEqual([["x", "compose", false], ["y", "compose", false]]);
    expect(written.mock.calls.map(([e]) => e.message)).toEqual(["y"]);
    state.value = 2;
    flushSync();
    expect(text()).toBe("xyr2");
  });

  it("a part that failed is not skipped when its parent runs again with the same arguments", () => {
    let fails = false;
    const [inner, outer] = [mutableStateOf(0), mutableStateOf(0)];
    const Part = (name: string) => { inner.value; if (fails) throw new Error("x"); Text(name); };
    show(() => { outer.value; Part("part"); });
    fails = true;
    inner.value++;
    expect(() => flushSync()).toThrow("x");
    fails = false;
    outer.value++;
    flushSync();
    expect(text()).toBe("part");
  });
});

describe("effects", () => {
  it("that fail show the fallback, after the others have run and with everything cleaned up", () => {
    show(() => {
      ErrorBoundary({ fallback: Failed }, () => {
        effect("a");
        DisposableEffect(1, () => { throw new Error("effect"); });
        effect("b");
        SideEffect(() => { throw new Error("second"); });
        Text("content");
      });
      effect("outside");
    });
    expect(text()).toBe("failed: effect");
    expect(log).toEqual(["+a", "+b", "+outside", "-a", "-b"]);
    expect(summary()).toEqual([["effect", "effect", true], ["second", "effect", true]]);
    expect(reports[0].composables).toContain("DisposableEffect");
    expect(written).toHaveBeenCalledTimes(2);
  });

  it("LaunchedEffect shows the fallback, also after an await", async () => {
    let work: () => Promise<void> | void = async () => { await null; throw new Error("late"); };
    show(() => {
      Counter("a");
      ErrorBoundary({ fallback: Failed }, () => { effect("x"); LaunchedEffect(1, () => work()); Text("content"); });
    });
    expect(text()).toBe("a0content");
    await settle();
    expect(text()).toBe("a0failed: late");
    work = () => { throw new Error("at once"); };
    click("failed");
    await settle();
    expect(text()).toBe("a0failed: at once");
    work = () => {};
    click("failed");
    expect(text()).toBe("a0content");
    expect(log).toEqual(["+x", "-x", "+x", "-x", "+x"]);
    expect(summary()).toEqual([["late", "effect", true], ["at once", "effect", true]]);
  });

  it("stay silent when they fail after they were cancelled", async () => {
    const shown = mutableStateOf(true);
    show(() => ErrorBoundary({ fallback: Failed }, () => {
      if (shown.value) LaunchedEffect(1, async ({ signal }) => { await settle(); signal.throwIfAborted(); });
      Text("content");
    }));
    shown.value = false;
    flushSync();
    await settle();
    await settle();
    expect([text(), reports.length]).toEqual(["content", 0]);
  });

  it("a cleanup that fails does not keep the others from stopping", () => {
    const shown = mutableStateOf(true);
    const Part = () => {
      DisposableEffect(1, () => () => { throw new Error("cleanup"); });
      effect("next");
    };
    show(() => { if (shown.value) Part(); Text("page"); });
    shown.value = false;
    expect(() => flushSync()).toThrow("cleanup");
    expect([log, text()]).toEqual([["+next", "-next"], "page"]);
    expect(summary()).toEqual([["cleanup", "effect", false]]);
  });
});

describe("event handlers", () => {
  /** happy-dom gives an error from a listener to the window. */
  const listen = () => {
    const seen: unknown[] = [];
    const add = (e: Event) => { seen.push((e as ErrorEvent).error); e.preventDefault(); };
    window.addEventListener("error", add);
    return { seen, stop: () => window.removeEventListener("error", add) };
  };

  it("are reported and reach the window, and leave the page alone", () => {
    const window = listen();
    const Buy = () => Button({ onClick: () => { throw new Error("click"); } }, () => Text("buy"));
    show(() => ErrorBoundary({ fallback: Failed }, () => Buy()));
    try { click("buy"); } catch { /* depends on the test DOM */ }
    window.stop();
    expect(text()).toBe("buy");
    expect(summary()).toEqual([["click", "event", false]]);
    expect(reports[0].composables).toEqual(expect.arrayContaining(["Button", "Buy", "ErrorBoundary"]));
    expect(reports[0].composables.indexOf("Button")).toBeLessThan(reports[0].composables.indexOf("Buy"));
  });

  it("launch() reports as an event, and the rejection stays visible", async () => {
    const rejections: unknown[] = [];
    const others = process.listeners("unhandledRejection");
    others.forEach((l) => process.off("unhandledRejection", l));
    const listener = (e: unknown) => rejections.push(e);
    process.on("unhandledRejection", listener);
    try {
      show(() => ErrorBoundary({ fallback: Failed }, () => {
        const scope = rememberCoroutineScope();
        Button({ onClick: () => void scope.launch(async () => { await null; throw new Error("job"); }) }, () => Text("go"));
      }));
      click("go");
      await settle();
    } finally {
      process.off("unhandledRejection", listener);
      others.forEach((l) => process.on("unhandledRejection", l));
    }
    expect(text()).toBe("go");
    expect(summary()).toEqual([["job", "event", false]]);
    expect(rejections).toEqual([reports[0].error]);
  });
});

describe("together with the rest of the runtime", () => {
  it("movable content that is still wanted elsewhere keeps its state", () => {
    const fails = mutableStateOf(false);
    let movable!: () => void;
    show(() => {
      movable = remember(() => movableContentOf(() => Counter("m")));
      ErrorBoundary({ fallback: () => { Text("saved "); movable(); } }, () => {
        movable();
        if (fails.value) throw new Error("x");
      });
    });
    click("m");
    const button = box.querySelector("button");
    fails.value = true;
    flushSync();
    expect(text()).toBe("saved m1");
    expect(box.querySelector("button")).toBe(button);
  });

  it("movable content that fails while it moves goes to the boundary of its new place", () => {
    const isLeft = mutableStateOf(true);
    const Side = compositionLocalOf(() => "");
    const Part = () => { effect("part"); if (Side.current === "right") throw new Error("moved"); Text("part"); };
    show(() => {
      const movable = remember(() => movableContentOf(() => Part()));
      const left = isLeft.value;
      ErrorBoundary({ fallback: () => Text("L!") }, () => { if (left) movable(); });
      CompositionLocalProvider([Side.provides("right")], () => {
        ErrorBoundary({ fallback: () => Text("R!") }, () => { if (!left) movable(); });
      });
    });
    isLeft.value = false;
    flushSync();
    expect([text(), log]).toEqual(["R!", ["+part", "-part"]]);
  });

  it("ReusableContent starts over with another key", () => {
    const id = mutableStateOf(1);
    show(() => {
      const n = id.value;
      ReusableContent(n, () => ErrorBoundary({ fallback: Failed }, () => { if (n === 1) throw new Error("one"); Counter(`c${n}-`); }));
    });
    expect(text()).toBe("failed: one");
    id.value = 2;
    flushSync();
    expect(text()).toBe("c2-0");
    id.value = 1;
    flushSync();
    expect(text()).toBe("failed: one");
  });

  it("ReusableContentHost inside and outside of the failing part", () => {
    const [active, fails] = [mutableStateOf(true), mutableStateOf(false)];
    show(() => {
      ReusableContentHost(active.value, () => ErrorBoundary({ fallback: Failed }, () => {
        const isFailing = fails.value;
        ReusableContentHost(!isFailing, () => { effect("in"); Text("in"); });
        if (isFailing) throw new Error("x");
      }));
    });
    fails.value = true;
    flushSync();
    expect([text(), log]).toEqual(["failed: x", ["+in", "-in"]]);
    active.value = false;
    fails.value = false;
    flushSync();
    expect(text()).toBe("");
    active.value = true;
    flushSync();
    expect(text()).toBe("in");
  });

  it("retain lets go of its value exactly once", () => {
    const fails = mutableStateOf(false);
    const Part = () => {
      retain(() => ({}), { onRelease: () => log.push("released") });
      if (fails.value) throw new Error("x");
      Text("part");
    };
    show(() => ErrorBoundary({ fallback: Failed }, () => Part()));
    fails.value = true;
    flushSync();
    expect(log).toEqual(["released"]);
    fails.value = false;
    click("failed");
    expect([text(), log]).toEqual(["part", ["released"]]);
  });

  it("a row of a lazy list fails alone", () => {
    show(() => LazyColumn({}, (list) => {
      list.items([1, 2, 3], { key: (n) => n }, (n) => ErrorBoundary({ fallback: Failed }, () => { if (n === 2) throw new Error("two"); Text(`row ${n}`); }));
    }));
    expect(text()).toContain("row 1");
    expect(text()).toContain("failed: two");
    expect(text()).toContain("row 3");
  });

  it("content that SubcomposeLayout composes while measuring", () => {
    show(() => ErrorBoundary({ fallback: Failed }, () => SubcomposeLayout({
      measurePolicy: ({ subcompose }, { maxWidth }) => {
        subcompose("a", () => { effect("sub"); throw new Error("measured"); });
        return { width: maxWidth, height: 0 };
      },
    })));
    expect(text()).toBe("failed: measured");
    expect(log).toEqual([]);
    expect(reports.map((r) => r.isHandled)).not.toContain(false);
    expect(reports.filter((r) => (r.error as Error).message === "measured")).toHaveLength(1);
  });

  it("a loop of changes is reported, and the page can still change afterwards", () => {
    const [on, n] = [mutableStateOf(false), mutableStateOf(0)];
    const Loop = () => { if (on.value) n.value++; Text(`n${n.value > 0}`); };
    show(() => Loop());
    on.value = true;
    expect(() => flushSync()).toThrow("Recomposition does not stop");
    expect(summary()).toHaveLength(1);
    on.value = false;
    flushSync();
    expect(text()).toBe("ntrue");
  });

  it("keeps the order of keyed neighbours", () => {
    const [order, fails] = [mutableStateOf([1, 2, 3]), mutableStateOf(0)];
    const Row = (n: number) => { if (fails.value === n) throw new Error(`${n}`); Text(`r${n}`); };
    show(() => { for (const n of order.value) key(n, () => ErrorBoundary({ fallback: Failed }, () => Row(n))); });
    fails.value = 2;
    flushSync();
    expect(text()).toBe("r1failed: 2r3");
    order.value = [3, 2, 1];
    flushSync();
    expect(text()).toBe("r3failed: 2r1");
  });
});

describe("HTML from the server", () => {
  const Ids = (label: string) => Text(`${label} ${rememberId()}`, { modifier: Modifier.testTag(label) });
  const page = (fails: () => boolean) => () => Column({}, () => {
    Ids("before");
    ErrorBoundary({ fallback: (error) => { Ids("fallback"); Text((error as Error).message); } }, () => {
      Ids("content");
      Counter("c");
      if (fails()) throw new Error("password of the database");
    });
    Ids("after");
  });
  const serve = (content: Content) => { box.innerHTML = renderToString(content).html; reports.length = 0; written.mockClear(); };

  it("has the fallback, without what went wrong", () => {
    const { html } = renderToString(page(() => true));
    expect(html).toContain("fallback k-3");
    expect(html).toContain("The server could not show this part.");
    expect(html).not.toContain("password");
    expect(html).not.toContain("content");
    expect(summary()).toEqual([["password of the database", "compose", true]]);
    expect(written).toHaveBeenCalledTimes(1);
  });

  it("without a boundary it goes to the caller, who tells about it", () => {
    expect(() => renderToString(() => { throw new Error("no"); })).toThrow("no");
    expect([reports, written.mock.calls]).toEqual([[], []]);
  });

  it("is taken over as it is, and then shows what works in the browser", () => {
    serve(page(() => true));
    const before = [...box.querySelectorAll("span")].filter((el) => /before|after/.test(el.textContent!));
    const seen: string[] = [];
    let isFirst = true;
    app = mount(box, () => {
      SideEffect(() => { if (isFirst) seen.push(text()!); isFirst = false; });
      page(() => false)();
    });
    expect(seen[0]).toContain("fallback k-3");
    expect(text()).toMatch(/^before k-1content k-\dc0after k-\d$/);
    expect([...box.querySelectorAll("span")].filter((el) => /before|after/.test(el.textContent!))).toEqual(before);
    expect(box.querySelector("template")).toBeNull();
    expect(reports).toEqual([]);
    click("c");
    expect(text()).toContain("c1");
  });

  it("keeps the fallback, now with the real error, when it fails in the browser too", () => {
    serve(page(() => true));
    const fallback = [...box.querySelectorAll("span")].find((el) => el.textContent!.startsWith("fallback"));
    app = mount(box, page(() => true));
    expect(text()).toContain("password of the database");
    expect([...box.querySelectorAll("span")]).toContain(fallback);
    expect(box.querySelector("template")).toBeNull();
    expect(reports).toHaveLength(1);
  });

  it("with the content is left behind when only the browser fails", () => {
    serve(page(() => false));
    app = mount(box, page(() => true));
    expect(text()).toMatch(/^before k-1fallback k-\dpassword of the databaseafter k-\d$/);
    expect(box.querySelectorAll("button")).toHaveLength(0);
  });

  it("knows which of several boundaries failed", () => {
    const Part = (name: string, fails: boolean) => ErrorBoundary({ fallback: () => Text(`${name}!`) }, () => { if (fails) throw new Error(name); });
    const several = (fails: boolean) => () => Column({}, () => {
      Part("a", false);
      ErrorBoundary({ fallback: () => Text("outer!") }, () => Part("b", fails));
      Part("c", fails);
    });
    serve(several(true));
    expect(text()).toBe("b!c!");
    let first = "";
    app = mount(box, () => { several(true)(); SideEffect(() => { first ||= text()!; }); });
    expect([first, text()]).toEqual(["b!c!", "b!c!"]);
    expect(reports.map((r) => (r.error as Error).message).sort()).toEqual(["b", "c"]);
  });

  it("does not keep compositions of failed pages", () => {
    const count = activeCompositions().length;
    renderToString(page(() => true));
    expect(activeCompositions()).toHaveLength(count);
  });
});
