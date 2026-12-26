import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  DisposableEffect, LaunchedEffect, SideEffect, collectAsState, derivedStateOf, flushSync, mutableStateListOf,
  mutableStateMapOf, mutableStateOf, mutableStateSetOf, neverEqualPolicy, produceState, remember, rememberCoroutineScope,
  renderComposable, renderToString, snapshotFlow, structuralEqualityPolicy, toMutableStateList, toMutableStateMap,
  type Composition, type Content, type CoroutineScope, type SnapshotStateList, type State,
} from "../src/framework.ts";
import { Button, Text } from "../src/ui/index.ts";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  box = document.createElement("div");
});
afterEach(() => {
  app?.dispose();
  app = undefined;
});
const show = (content: Content) => (app = renderComposable(box, content));
const settle = () => new Promise((r) => setTimeout(r, 0));

/** Counts how often a derived read is recalculated, which is how often readers were notified. */
const watch = (read: () => unknown) => {
  let runs = 0;
  show(() => { runs++; Text(String(read())); });
  return { runs: () => { flushSync(); const n = runs; runs = 0; return n; }, text: () => box.textContent };
};
/** Notifications as they happen, without the batching of recomposition. */
const notifications = (read: () => unknown) => {
  let count = 0;
  const seen = derivedStateOf(() => { count++; read(); return count; });
  show(() => Text(seen.value));
  count = 0;
  return () => { const n = count; count = 0; return n; };
};

describe("mutableStateListOf", () => {
  it("behaves like an array", () => {
    const list = mutableStateListOf(3, 1, 2);
    expect(Array.isArray(list)).toBe(true);
    expect([...list]).toEqual([3, 1, 2]);
    expect(list).toEqual([3, 1, 2]);
    expect([list.length, list[1], list.at(-1), list[9], 1 in list, 9 in list]).toEqual([3, 1, 2, undefined, true, false]);
    expect(list.map((n) => n * 2)).toEqual([6, 2, 4]);
    expect(list.filter((n) => n > 1)).toEqual([3, 2]);
    expect([list.find((n) => n < 3), list.indexOf(2), list.includes(1), list.reduce((a, b) => a + b, 0), list.reduce((a, b) => a + b)]).toEqual([1, 2, true, 6, 6]);
    expect([list.push(9, 8), list.pop(), list.shift(), list.unshift(7)]).toEqual([5, 8, 3, 4]);
    expect(list.splice(1, 2, 5, 6)).toEqual([1, 2]);
    expect(list.sort((a, b) => a - b)).toBe(list);
    expect(JSON.stringify(list)).toBe("[5,6,7,9]");
    expect(list.toSorted((a, b) => b - a)).toEqual([9, 7, 6, 5]);
    expect([0].concat(list)).toEqual([0, 5, 6, 7, 9]);
    expect(Object.keys(list)).toEqual(["0", "1", "2", "3"]);
    list.length = 2;
    list[2] = 1;
    expect(list.join()).toBe("5,6,1");
    const entries: [number, number][] = [];
    for (const [i, n] of list.entries()) entries.push([i, n]);
    expect(entries).toEqual([[0, 5], [1, 6], [2, 1]]);
    expectTypeOf(list).toEqualTypeOf<SnapshotStateList<number>>();
  });

  it("hands callbacks the list itself, so changes made there are noticed", () => {
    const list = mutableStateListOf(1);
    const seen = notifications(() => list.length);
    list.forEach((_n, _i, all) => { expect(all).toBe(list); if (all.length < 3) all.push(0); });
    expect(seen()).toBe(1);
    expect(list.length).toBe(2);
  });

  it("reruns readers of the length, an index, a loop, and a method", () => {
    const list = mutableStateListOf("a");
    const reads: (() => unknown)[] = [
      () => list.length, () => list[0], () => list[5], () => [...list].join(), () => list.map((x) => x).join(), () => "0" in list,
      () => Object.keys(list).length, () => JSON.stringify(list),
    ];
    for (const read of reads) {
      const seen = notifications(read);
      list.push("b");
      expect(seen(), String(read)).toBe(1);
      app!.dispose();
    }
  });

  it("notifies once per operation, and not at all when nothing changed", () => {
    const list = mutableStateListOf(1, 2, 3);
    const seen = notifications(() => list.length);
    const cases: [() => void, number][] = [
      [() => list.splice(0, 2, 7, 8, 9), 1], [() => list.push(1, 2, 3), 1], [() => list.sort(), 1], [() => list.sort(), 0],
      [() => list.replaceAll([4, 5, 6]), 1], [() => list.replaceAll([4, 5, 6]), 0], [() => list.addAll([1, 2]), 1], [() => list.addAll([]), 0],
      [() => list.removeIf((n) => n < 5), 1], [() => list.remove(99), 0], [() => list.remove(5), 1], [() => { list[0] = 6; }, 0],
      [() => { list[0] = 7; }, 1], [() => list.splice(0, 0), 0], [() => list.clear(), 1], [() => list.pop(), 0], [() => list.clear(), 0],
    ];
    for (const [change, expected] of cases) {
      change();
      expect(seen(), String(change)).toBe(expected);
    }
  });

  it("accepts itself as the source of a batch", () => {
    const list = mutableStateListOf(1, 2);
    list.addAll(list);
    const doubled = function* () { for (const n of list) yield n * 2; };
    list.replaceAll(doubled());
    expect(list).toEqual([2, 4, 2, 4]);
  });

  it("counts as an unchanged argument while readers inside still update", () => {
    const list = mutableStateListOf("a");
    const other = mutableStateOf(0);
    const runs = { Row: 0, Untouched: 0 };
    function Row(items: string[]) { runs.Row++; Text(items.join()); }
    function Untouched(_items: string[]) { runs.Untouched++; }
    let parent = 0;
    show(() => { parent++; void other.value; Row(list); Untouched(list); });
    other.value = 1;
    flushSync();
    expect([parent, runs]).toEqual([2, { Row: 1, Untouched: 1 }]);
    list.push("b");
    flushSync();
    expect([parent, runs, box.textContent]).toEqual([2, { Row: 2, Untouched: 1 }, "a,b"]);
  });
});

describe("mutableStateMapOf and mutableStateSetOf", () => {
  it("a map behaves like Map and notifies once", () => {
    const map = mutableStateMapOf(["a", 1], ["b", 2]);
    expect(map).toBeInstanceOf(Map);
    const w = watch(() => [...map].join("|") + map.size + map.has("a"));
    expect(w.text()).toBe("a,1|b,22true");
    w.runs();
    map.set("a", 1);
    expect(w.runs()).toBe(0);
    map.set("a", 5).set("c", 3);
    expect([w.runs(), w.text()]).toEqual([1, "a,5|b,2|c,33true"]);
    app!.dispose();
    const seen = notifications(() => map.get("a"));
    map.putAll([["x", 1], ["y", 2]]);
    map.replaceAll([["a", 1], ["b", 2]]);
    expect(seen()).toBe(2);
    map.replaceAll(new Map([["a", 1], ["b", 2]]));
    expect([seen(), map.delete("zzz"), seen(), map.removeIf((v) => v > 1), seen()]).toEqual([0, false, 0, 1, 1]);
    map.clear();
    expect([seen(), map.size]).toEqual([1, 0]);
    expect(toMutableStateMap(new Map([[1, "x"]])).get(1)).toBe("x");
  });

  it("a set behaves like Set and notifies once", () => {
    const set = mutableStateSetOf(1, 2);
    const seen = notifications(() => set.has(3));
    set.add(1);
    set.addAll([1, 2]);
    expect(seen()).toBe(0);
    set.addAll([3, 4]);
    expect([seen(), [...set], set.delete(9), seen()]).toEqual([1, [1, 2, 3, 4], false, 0]);
    set.replaceAll([5]);
    expect([seen(), set.size, set.removeIf((n) => n === 5), seen()]).toEqual([1, 1, 1, 1]);
  });

  it.skipIf(!("union" in Set.prototype))("tracks union and similar methods", () => {
    const set = mutableStateSetOf(1);
    const seen = notifications(() => (set as any).union(new Set([2])));
    set.add(3);
    expect(seen()).toBe(1);
  });
});

describe("mutation policies", () => {
  it("structural equality ignores equal content", () => {
    const state = mutableStateOf<object>({ a: [1, { b: 2 }], d: new Date(5), m: new Map([[1, { x: 1 }]]) }, structuralEqualityPolicy());
    const first = state.value;
    const w = watch(() => state.value && "x");
    w.runs();
    state.value = { a: [1, { b: 2 }], d: new Date(5), m: new Map([[1, { x: 1 }]]) };
    expect([w.runs(), state.value === first]).toEqual([0, true]);
    state.value = { a: [1, { b: 3 }] };
    expect(w.runs()).toBe(1);
  });

  it("neverEqualPolicy notifies for the same value", () => {
    const state = mutableStateOf(1, neverEqualPolicy());
    const w = watch(() => state.value);
    w.runs();
    state.value = 1;
    expect(w.runs()).toBe(1);
  });

  it("derivedStateOf keeps the old object when the policy calls it equal", () => {
    const n = mutableStateOf(1);
    const odd = derivedStateOf(() => ({ odd: n.value % 2 === 1 }), structuralEqualityPolicy());
    const seen: object[] = [];
    const w = watch(() => { seen.push(odd.value); return odd.value.odd; });
    w.runs();
    n.value = 3;
    expect([w.runs(), odd.value === seen[0]]).toEqual([0, true]);
    n.value = 4;
    expect([w.runs(), w.text()]).toEqual([1, "false"]);
  });
});

describe("keys and effects", () => {
  it("remember and effects accept any number of keys", () => {
    const keys = Array.from({ length: 5 }, () => mutableStateOf(0));
    const log: string[] = [];
    let made = 0;
    show(() => {
      const [a, b, c, d, e] = keys.map((k) => k.value);
      const value = remember(a, b, c, d, e, () => ++made);
      expectTypeOf(value).toBeNumber();
      DisposableEffect(a, b, c, d, e, () => { log.push("+"); return () => log.push("-"); });
      LaunchedEffect(a, b, ({ signal }) => { signal.addEventListener("abort", () => log.push("abort")); });
    });
    keys[4].value = 1;
    flushSync();
    expect([made, log]).toEqual([2, ["+", "-", "+"]]);
    keys[1].value = 1;
    flushSync();
    expect([made, log.slice(3)]).toEqual([3, ["-", "+", "abort"]]);
  });

  it("explains a missing key", () => {
    // @ts-expect-error a key is required
    expect(() => show(() => LaunchedEffect(() => {}))).toThrow(/at least one key/);
  });

  it("SideEffect runs after every composition of its caller, also with the same function", () => {
    const n = mutableStateOf(0);
    const seen: (string | null)[] = [];
    const report = () => void seen.push(box.textContent);
    show(() => { Text(n.value); SideEffect(report); });
    n.value = 1;
    flushSync();
    n.value = 2;
    flushSync();
    expect(seen).toEqual(["0", "1", "2"]);
    const effect = vi.fn();
    renderToString(() => SideEffect(effect));
    expect(effect).not.toHaveBeenCalled();
  });

  it("rememberCoroutineScope runs from events and is cancelled on leaving", async () => {
    const visible = mutableStateOf(true);
    let signal!: AbortSignal;
    let scope!: CoroutineScope;
    show(() => {
      if (!visible.value) return;
      scope = rememberCoroutineScope();
      Button({ onClick: () => { scope.launch(async (s) => { signal = s; }); } }, () => Text("x"));
    });
    box.querySelector("button")!.click();
    expect(signal.aborted).toBe(false);
    scope.launch((s) => { signal = s; }).cancel();
    expect(signal.aborted).toBe(true);
    box.querySelector("button")!.click();
    visible.value = false;
    flushSync();
    expect(signal.aborted).toBe(true);
    const late = vi.fn();
    scope.launch(late);
    expect(late).not.toHaveBeenCalled();
    app!.dispose();
    expect(() => show(() => { rememberCoroutineScope().launch(() => {}); })).toThrow(/while composing/);
  });
});

describe("snapshotFlow, produceState, collectAsState", () => {
  it("yields the current value, then each change, merging those made at once", async () => {
    const n = mutableStateOf(1);
    const stop = new AbortController();
    const seen: number[] = [];
    const loop = (async () => { for await (const v of snapshotFlow(() => n.value * 10, stop.signal)) seen.push(v); })();
    await settle();
    n.value = 2;
    n.value = 3;
    await settle();
    n.value = 4;
    n.value = 3;
    await settle();
    expect(seen).toEqual([10, 30]);
    stop.abort();
    await loop;
    n.value = 9;
    await settle();
    expect(seen).toEqual([10, 30]);
  });

  it("stops following state when the loop ends or the block fails", async () => {
    const n = mutableStateOf(1);
    const block = vi.fn(() => { if (n.value > 1) throw new Error("failed"); return n.value; });
    for await (const _ of snapshotFlow(block)) break;
    n.value = 1.5;
    expect(block).toHaveBeenCalledTimes(1);
    await expect((async () => { for await (const _ of snapshotFlow(block)); })()).rejects.toThrow("failed");
  });

  it("produceState restarts with its key and ignores late answers", async () => {
    const id = mutableStateOf("a");
    const answers = new Map<string, (v: string) => void>();
    show(() => {
      const key = id.value;
      const state = produceState("empty", key, async (scope) => {
        const answer = await new Promise<string>((r) => answers.set(key, r));
        scope.value = `${scope.value}>${answer}`;
      });
      expectTypeOf(state).toEqualTypeOf<State<string>>();
      Text(state.value);
    });
    id.value = "b";
    flushSync();
    answers.get("a")!("old");
    await settle();
    expect(box.textContent).toBe("empty");
    answers.get("b")!("new");
    await settle();
    expect(box.textContent).toBe("empty>new");
  });

  it("collectAsState follows a subscription and lets go of it", () => {
    const listeners = new Set<(v: number) => void>();
    const source = { subscribe: (l: (v: number) => void) => { listeners.add(l); return { unsubscribe: () => void listeners.delete(l) }; } };
    show(() => Text(collectAsState(source, 0).value));
    for (const l of listeners) l(5);
    flushSync();
    expect(box.textContent).toBe("5");
    app!.dispose();
    expect(listeners.size).toBe(0);
  });

  it("collectAsState follows an async iterable", async () => {
    const n = mutableStateOf(1);
    const block = vi.fn(() => n.value * 2);
    show(() => {
      const source = remember(() => snapshotFlow(block));
      Text(collectAsState(source).value ?? "waiting");
    });
    expect(box.textContent).toBe("waiting");
    await settle();
    expect(box.textContent).toBe("2");
    n.value = 4;
    await settle();
    expect(box.textContent).toBe("8");
    app!.dispose();
    block.mockClear();
    n.value = 5;
    await settle();
    expect(block).not.toHaveBeenCalled();
  });
});

describe("speed", () => {
  it("reading 10,000 items costs one tracked read", () => {
    const list = toMutableStateList(Array.from({ length: 10_000 }, (_, i) => i));
    const track = vi.spyOn(Set.prototype, "add");
    let total = 0;
    show(() => { for (const n of list) total += n; total += list.map((n) => n).length; });
    const calls = track.mock.calls.length;
    track.mockRestore();
    expect(total).toBe(49_995_000 + 10_000);
    expect(calls).toBeLessThan(50);
  });
});
