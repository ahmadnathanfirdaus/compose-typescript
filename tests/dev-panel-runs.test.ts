import { afterEach, describe, expect, it } from "vitest";
import { nameOf } from "../src/dev/panel/composables.ts";
import { createRunRecorder, rateOf, type RunRecord, type RunRecorder } from "../src/dev/panel/run-recorder.ts";
import {
  Column, CompositionLocalProvider, ViewModel, compositionLocalOf, derivedStateOf, flushSync, key, mutableStateListOf, mutableStateOf, remember, rememberViewModel, renderComposable,
  staticCompositionLocalOf, type Composition,
} from "../src/framework.ts";
import { Text } from "../src/ui/index.ts";

let app: Composition | null = null;
let recorder: RunRecorder | null = null;
afterEach(() => {
  recorder?.stop();
  app?.dispose();
  app = recorder = null;
});
const show = (content: () => void) => {
  app = renderComposable(document.createElement("div"), content);
};
let time = 0;
const record = () => {
  const reran: string[] = [];
  recorder = createRunRecorder({ onRerun: (g) => reran.push(nameOf(g)), onActivity: () => {} }, () => (time += 1));
  recorder.start();
  return reran;
};
const of = (name: string): RunRecord => [...recorder!.records.values()].find((each) => each.name === name)!;
/** Every reason in short, with how often it was one. */
const reasons = (name: string): string[] =>
  [...of(name).reasons.values()].map(({ reason, count }) => {
    const what = reason.kind === "argument" ? `${reason.name}${reason.isSame ? " (same)" : ""}${reason.isFunction ? " (function)" : ""}`
      : reason.kind === "state" ? `${reason.home?.path.join(".")} of ${reason.home?.owner}` : "";
    return `${count} ${reason.kind} ${what}`.trim();
  });

describe("the reasons why a composable runs", () => {
  it("names the state, who remembers it, and the line that changed it", () => {
    let count = mutableStateOf(0);
    const Child = ({ total }: { total: { value: number } }) => Text(String(total.value));
    const Page = () => {
      const state = remember(() => mutableStateOf(0));
      count = state;
      Child({ total: state });
    };
    show(() => Page());
    const reran = record();
    count.value++;
    flushSync();
    expect(reran).toEqual(["Child", "Text"]);
    expect(reasons("Child")).toEqual(["1 state  of Page"]);
    const [{ reason }] = [...of("Child").reasons.values()];
    expect(reason.kind === "state" && reason.stack).toContain("dev-panel-runs.test.ts");
    expect(reason.kind === "state" && reason.home?.call).toMatch(/^\w+:\d+$/);
    expect(reasons("Text")).toEqual(["1 argument text"]);
  });

  it("finds a state in a ViewModel, a list, and a CompositionLocal, and does not blame what a derived state hides", () => {
    class Cart extends ViewModel {
      readonly items = mutableStateListOf(1, 2);
      readonly isFull = derivedStateOf(() => this.items.length > 3);
    }
    const LocalSize = compositionLocalOf(() => 1);
    let cart!: Cart;
    const size = mutableStateOf(1);
    const Count = () => Text(String(cart.items.length));
    const Full = () => Text(String(cart.isFull.value));
    const Size = () => Text(String(LocalSize.current));
    const Provider = () => CompositionLocalProvider([LocalSize.provides(size.value)], () => Size());
    const Page = () => {
      cart = rememberViewModel(() => new Cart());
      Count();
      Full();
      Provider();
    };
    show(() => Page());
    record();
    cart.items.push(3);
    flushSync();
    expect([reasons("Count"), of("Full")]).toEqual([["1 state items of Page"], undefined]);
    cart.items.push(4);
    size.value = 2;
    flushSync();
    expect(reasons("Full")).toEqual(["1 state isFull of Page"]);
    const [{ reason }] = [...of("Size").reasons.values()];
    expect(reason.kind === "state" && reason.home?.local).toBe(LocalSize);
  });

  it("tells a new object with the same content from one that is different", () => {
    const state = mutableStateOf(1);
    const Card = ({ tags, size, onOpen }: { tags: { list: string[] }; size: number; onOpen: () => void }) => { void [tags, size, onOpen]; Text("card"); };
    const Page = () => {
      const size = state.value;
      Card({ tags: { list: ["a"] }, size, onOpen: () => { state.value = size; } });
    };
    show(() => Page());
    record();
    state.value = 2;
    flushSync();
    expect(reasons("Card")).toEqual(["1 argument tags (same)", "1 argument size", "1 argument onOpen (function)"]);
    expect([of("Card").reruns, of("Text")]).toEqual([1, undefined]);
  });

  it("knows about static locals, new code, and what came onto the page", () => {
    const LocalTheme = staticCompositionLocalOf(() => "a");
    const [theme, more] = [mutableStateOf("a"), mutableStateOf(1)];
    const Leaf = () => Text(LocalTheme.current);
    const Rows = () => { for (let i = 0; i < more.value; i++) key(i, () => Text("row")); };
    const Page = () => {
      CompositionLocalProvider([LocalTheme.provides(theme.value)], () => Leaf());
      Rows();
    };
    show(() => Page());
    record();
    theme.value = "b";
    more.value = 3;
    flushSync();
    expect(reasons("Leaf")).toEqual(["1 local"]);
    const row = [...recorder!.records.values()].find((each) => each.name === "Text" && each.entered)!;
    expect([row.entered, row.reruns]).toEqual([2, 0]); // the first one was given the same text
    recorder!.isUpdatingCode = true;
    app!.invalidateWhere((g) => g.fn === (Leaf as unknown));
    flushSync();
    expect(reasons("Leaf")).toEqual(["1 local", "1 code"]);
  });

  it("measures time with and without what is inside", () => {
    const state = mutableStateOf(0);
    const Inner = ({ n }: { n: number }) => { time += 10; Text(String(n)); };
    const Outer = () => { time += 100; Inner({ n: state.value }); };
    show(() => Outer());
    record();
    state.value++;
    flushSync();
    expect(of("Outer").total).toBeGreaterThanOrEqual(110);
    expect(of("Outer").own).toBeGreaterThanOrEqual(100);
    expect(of("Outer").own).toBeLessThan(110);
    expect(rateOf(of("Outer"), time)).toBe(1);
    expect(rateOf(of("Outer"), time + 5000)).toBe(0);
  });

  it("goes on after a composable that failed, and stops when it is told to", () => {
    const [broken, count] = [mutableStateOf(false), mutableStateOf(0)];
    const Bad = () => { if (broken.value) throw new Error("no"); };
    const Good = () => Text(String(count.value));
    show(() => Column({}, () => { Bad(); Good(); }));
    const reran = record();
    broken.value = true;
    expect(() => flushSync()).toThrow("no");
    count.value++;
    flushSync();
    expect(reran).toEqual(["Bad", "Good", "Text"]);
    recorder!.stop();
    count.value++;
    flushSync();
    expect(reran).toHaveLength(3);
  });
});
