import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AnimatedItems, BasicAccordion, BasicDisclosure, BasicTreeView, Column, ExpandableContent, flushSync, key, Modifier, mutableStateOf, renderComposable,
  renderToString, TreeState, rememberDataTableState, type Composition, type Content, type TreeNode, type DataTableState,
} from "../src/framework.ts";
import { Checkbox, DataTable, Stepper, Text, TextField } from "../src/ui/index.ts";
import { fakeAnimations, type FakeAnimations } from "./fake-animations.ts";

let motion: FakeAnimations;
let app: Composition | undefined;
let box: HTMLElement;
beforeEach(() => {
  motion = fakeAnimations();
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  motion.restore();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const show = (content: Content) => { app = renderComposable(box, content); };
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => box.querySelector<E>(selector)!;
const $$ = <E extends HTMLElement = HTMLElement>(selector: string) => [...box.querySelectorAll<E>(selector)];
/** The test DOM has no layout, so these are what a browser would compute. */
const pretendStyle = (styleOf: (el: Element) => { [property: string]: string | undefined } | undefined) => {
  const real = window.getComputedStyle.bind(window);
  vi.stubGlobal("getComputedStyle", (el: Element) => new Proxy({}, {
    get: (_, name: string) => {
      const value = styleOf(el)?.[name] ?? (real(el) as any)[name];
      return typeof value === "function" ? value.bind(real(el)) : value;
    },
  }));
};
const pretendVisible = () => vi.spyOn(window.Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
const wantLessMotion = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("prefers-reduced-motion: reduce"), addEventListener() {}, removeEventListener() {} }));
const heights = () => motion.running().filter((a) => "height" in a.frames[0]).map((a) => a.frames.map((frame) => frame.height));

describe("ExpandableContent", () => {
  it("does not move what is there from the start, and exports plain HTML", () => {
    show(() => ExpandableContent(true, () => Text("a")));
    expect(motion.all).toEqual([]);
    const { html } = renderToString(() => { ExpandableContent(true, () => Text("a")); ExpandableContent(false, () => Text("b")); });
    expect(html).toMatch(/^<div[^>]*><span[^>]*>a<\/span><\/div>$/);
    expect(html).not.toContain("inert");
  });

  it("shrinks with what it showed last, out of reach, and then leaves the page", async () => {
    const message = mutableStateOf<string | null>("Wrong");
    pretendStyle((el) => (el === box.firstElementChild ? { height: "40px" } : undefined));
    show(() => { const text = message.value; ExpandableContent(text !== null, () => Text(text!)); });
    message.value = null;
    flushSync();
    const element = $("div");
    expect([element.textContent, element.inert, heights()]).toEqual(["Wrong", true, [["40px", "0px"]]]);
    await motion.finish();
    expect(box.childElementCount).toBe(0);
    message.value = "Other";
    flushSync();
    expect([$("div").textContent, $("div").inert, heights().length]).toEqual(["Other", false, 1]);
  });

  it("goes back from where it is", async () => {
    const open = mutableStateOf(true);
    let height = "40px";
    pretendStyle(() => ({ height: motion.running().length ? height : "40px" }));
    show(() => ExpandableContent(open.value, () => Text("a")));
    open.value = false;
    flushSync();
    const element = $("div");
    height = "15px";
    open.value = true;
    flushSync();
    expect([heights(), $("div") === element, element.inert]).toEqual([[["15px", "40px"]], true, false]);
    await motion.finish();
    expect(box.textContent).toBe("a");
  });

  it("takes its border, its margins, and the gap of the column with it", () => {
    const open = mutableStateOf(true);
    pretendVisible();
    pretendStyle((el) => (el.id === "x" ? { height: "40px", borderTopWidth: "2px", marginBottom: "5px" } : el.localName === "div" ? { display: "flex", flexDirection: "column", rowGap: "12px" } : undefined));
    show(() => Column(() => {
      Text("before");
      ExpandableContent(open.value, () => Text("a"), { modifier: Modifier.attr("id", "x") });
    }));
    open.value = false;
    flushSync();
    const { frames } = motion.running().find((a) => "height" in a.frames[0])!;
    expect(frames).toEqual([
      expect.objectContaining({ height: "40px", borderTopWidth: "2px", marginBottom: "5px", marginTop: "0px" }),
      expect.objectContaining({ height: "0px", borderTopWidth: "0px", marginBottom: "0px", marginTop: "-12px" }),
    ]);
  });

  it("is there and gone at once when it is switched off, or for people who want less motion", () => {
    const open = mutableStateOf(true);
    const page = (animationSpec?: null) => () => ExpandableContent(open.value, () => Text("a"), { animationSpec });
    show(page(null));
    open.value = false;
    flushSync();
    expect(box.childElementCount).toBe(0);
    app!.dispose();
    open.value = true;
    wantLessMotion();
    show(page());
    open.value = false;
    flushSync();
    expect([box.childElementCount, motion.all]).toEqual([0, []]);
  });
});

it("AnimatedItems lets new items grow, and keeps those that leave in their place until they are gone", async () => {
  const list = mutableStateOf(["a", "b", "c"]);
  show(() => Column({ as: "ul" }, () => AnimatedItems(list.value, { key: (x) => x, as: "li" }, (x) => Text(x))));
  const items = () => $$("li").map((li) => li.textContent + (li.inert ? "*" : ""));
  expect([items(), motion.all]).toEqual([["a", "b", "c"], []]);
  list.value = ["a", "c", "d"];
  flushSync();
  expect(items()).toEqual(["a", "b*", "c", "d"]);
  expect(new Set(motion.running().map((a) => a.target.textContent))).toEqual(new Set(["b", "d"]));
  // Back before it was gone.
  const kept = $$("li")[1];
  list.value = ["a", "b", "c", "d"];
  flushSync();
  expect([items(), $$("li")[1] === kept]).toEqual([["a", "b", "c", "d"], true]);
  list.value = [];
  flushSync();
  expect(items()).toEqual(["a*", "b*", "c*", "d*"]);
  await motion.finish();
  expect(items()).toEqual([]);
});

describe("BasicDisclosure", () => {
  const press = async (at = 0) => {
    const details = $$<HTMLDetailsElement>("details")[at];
    details.querySelector("summary")!.dispatchEvent(new Event("click"));
    // What the browser does after the event.
    details.toggleAttribute("open");
    const name = details.getAttribute("name");
    if (details.open && name) for (const other of $$<HTMLDetailsElement>("details")) if (other !== details && other.getAttribute("name") === name) other.removeAttribute("open");
    for (let i = 0; i < 12; i++) await Promise.resolve();
    await new Promise((done) => setTimeout(done, 5));
  };
  const say = (text: string) => () => Text(text);
  const stateOf = (details: HTMLDetailsElement) => [details.open, details.hasAttribute("data-k-closing"), details.getAttribute("name"), (details.lastElementChild as HTMLElement).inert];
  const animated = () => motion.running().map((a) => a.target.parentElement);

  it("stays open until its content has shrunk, and can be pressed again before that", async () => {
    pretendVisible();
    const changes: boolean[] = [];
    show(() => BasicDisclosure({ header: ({ isExpanded }) => Text(String(isExpanded)), initiallyExpanded: true, group: "g", onExpandedChange: (x) => changes.push(x) }, say("text")));
    const details = $<HTMLDetailsElement>("details");
    expect(motion.all).toEqual([]);
    await press();
    expect([stateOf(details), $("summary").textContent, animated()]).toEqual([[true, true, null, true], "false", [details]]);
    await press();
    expect([stateOf(details), $("summary").textContent]).toEqual([[true, false, "g", false], "true"]);
    await motion.finish();
    await press();
    await motion.finish();
    expect([stateOf(details), changes, motion.running()]).toEqual([[false, false, "g", false], [false, true, false], []]);
  });

  it("moves in Safari too, which changes it a moment after the click", async () => {
    pretendVisible();
    show(() => BasicDisclosure({ header: say("a") }, say("text")));
    const details = $<HTMLDetailsElement>("details");
    $("summary").dispatchEvent(new Event("click"));
    await new Promise((done) => setTimeout(done, 5));
    details.open = true;
    details.dispatchEvent(new Event("toggle"));
    expect(animated()).toEqual([details]);
  });

  it("lets one of a group close while another opens", async () => {
    pretendVisible();
    show(() => BasicAccordion({}, () => { for (const id of ["a", "b"]) key(id, () => BasicDisclosure({ header: say(id), initiallyExpanded: id === "a" }, say("text"))); }));
    const [a, b] = $$<HTMLDetailsElement>("details");
    await press(1);
    expect([stateOf(a).slice(0, 2), stateOf(b).slice(0, 2), new Set(animated())]).toEqual([[true, true], [true, false], new Set([a, b])]);
    await motion.finish();
    expect([a.open, b.open, a.getAttribute("name")]).toEqual([false, true, b.getAttribute("name")]);
  });

  it("is open at once when the browser opens it to show something, and when the animation is off", async () => {
    pretendVisible();
    // The press of the test before is over.
    await new Promise((done) => setTimeout(done, 60));
    show(() => {
      BasicDisclosure({ header: ({ isExpanded }) => Text(String(isExpanded)) }, say("text"));
      BasicDisclosure({ header: say("b"), animationSpec: null }, say("text"));
    });
    const [found, still] = $$<HTMLDetailsElement>("details");
    found.open = true;
    found.dispatchEvent(new Event("toggle"));
    flushSync();
    expect([$("summary").textContent, motion.all]).toEqual(["true", []]);
    await press(1);
    await press(1);
    expect([still.open, motion.all]).toEqual([false, []]);
  });

  it("follows the app with an animation too", async () => {
    pretendVisible();
    const open = mutableStateOf(false);
    show(() => BasicDisclosure({ header: say("a"), expanded: open.value }, say("text")));
    open.value = true;
    flushSync();
    $("details").dispatchEvent(new Event("toggle"));
    expect(animated()).toEqual([$("details")]);
    open.value = false;
    flushSync();
    $("details").dispatchEvent(new Event("toggle"));
    expect($<HTMLDetailsElement>("details").open).toBe(true);
    await motion.finish();
    expect($<HTMLDetailsElement>("details").open).toBe(false);
  });
});

describe("branches of a tree", () => {
  const ROW = 30;
  const NODES: TreeNode[] = [
    { id: "a", label: "a", children: [1, 2, 3].map((n) => ({ id: `a${n}`, label: `a${n}` })) }, { id: "b", label: "b" }, { id: "c", label: "c" },
  ];
  const labels = { rename: String, loading: "", loaded: String, failed: String, cut: String, moved: String } as never;
  /** Rows below each other, each 30px high. Animations do not count. */
  const pretendLayout = () => {
    pretendVisible();
    vi.spyOn(window.Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const rows = $$("li:not([inert])");
      const at = rows.indexOf(this as HTMLElement);
      const [top, height] = this.localName === "ul" ? [0, rows.length * ROW] : [Math.max(0, at) * ROW, ROW];
      return { top, height, bottom: top + height, left: 0, right: 100, width: 100, x: 0, y: top } as DOMRect;
    });
  };
  const rowsThatMove = () => motion.running().filter((a) => a.target.localName === "li");
  /** Where rows start and end, for those that change their place. */
  const moves = () => Object.fromEntries(rowsThatMove().map((a) => [a.target.textContent, a.frames.flatMap(({ translate }) => translate ?? [])]).filter(([, places]) => new Set(places).size > 1));
  /** How many px are cut off at the end of each row of the branch. */
  const cutAt = (progress: number) => Object.fromEntries(rowsThatMove().flatMap((a) => {
    const frames = a.frames.filter((frame) => frame.clipPath).map((frame) => [Number(frame.offset), Number(/(\S+)px -8px\)/.exec(String(frame.clipPath))![1])]);
    if (!frames.length) return [];
    const next = Math.max(1, frames.findIndex(([offset]) => offset >= progress));
    const [[from, before], [to, after]] = [frames[next - 1], frames[next]];
    return [[a.target.textContent, Math.round(before + ((after - before) * (progress - from)) / (to - from || 1)) || 0]];
  }));
  const tree = (state: TreeState, more: object = {}) => () => BasicTreeView({ nodes: NODES, label: "T", labels, state, ...more }, (node) => Text(node.label));

  it("slide out from under the row that was pressed, while the rows below make room", async () => {
    pretendLayout();
    const state = new TreeState();
    show(tree(state));
    expect(motion.all).toEqual([]);
    state.toggle("a");
    flushSync();
    expect(moves()).toEqual({ b: ["0px -90px", "0px 0px"], c: ["0px -90px", "0px 0px"] });
    // One after the other, by the row below that makes room. 8px stay open for outlines.
    expect([0, 0.2, 0.5, 1].map(cutAt)).toEqual([{ a1: 30, a2: 30, a3: 30 }, { a1: 12, a2: 30, a3: 30 }, { a1: -8, a2: 15, a3: 30 }, { a1: -8, a2: -8, a3: 0 }]);
    expect(motion.running().find((a) => a.target.localName === "ul")!.frames.map(({ height }) => height)).toEqual(["90px", "180px"]);
    await motion.finish();
    expect(motion.running()).toEqual([]);
  });

  it("slide back, out of reach, and are gone after that", async () => {
    pretendLayout();
    const state = new TreeState(["a"]);
    show(tree(state));
    state.toggle("a");
    flushSync();
    expect($$("li").map((li) => li.textContent + (li.inert ? "*" : ""))).toEqual(["a", "b", "c", "a1*", "a2*", "a3*"]);
    expect(moves()).toEqual({ b: ["0px 90px", "0px 0px"], c: ["0px 90px", "0px 0px"] });
    expect([0, 0.5, 0.8, 1].map(cutAt)).toEqual([{ a1: -8, a2: -8, a3: 0 }, { a1: -8, a2: 15, a3: 30 }, { a1: 12, a2: 30, a3: 30 }, { a1: 30, a2: 30, a3: 30 }]);
    await motion.finish();
    expect([$$("li").length, $("ul").style.minHeight]).toEqual([3, ""]);
  });

  it("end at once for somebody who goes on to another row, and do not move without an animation", () => {
    pretendLayout();
    const state = new TreeState();
    show(tree(state));
    state.reveal("a2");
    expect([state.isExpanded("a"), motion.running()]).toEqual([true, []]);
    app!.dispose();
    motion.all.length = 0;
    show(tree(new TreeState(), { animationSpec: null }));
    $("[data-k-node=a]").click();
    flushSync();
    expect([$$("li").length, motion.all]).toEqual([6, []]);
  });
});

describe("Compose UI", () => {
  const LABELS = { loading: "Loading", details: (row: string) => `Details of ${row}` };
  interface Item { id: number; kind: string }
  const ITEMS: Item[] = [{ id: 1, kind: "x" }, { id: 2, kind: "x" }, { id: 3, kind: "y" }];
  const COLUMNS = [{ id: "id", header: "Id", value: (x: Item) => x.id }, { id: "kind", header: "Kind", value: (x: Item) => x.kind }];

  it("fades the rows of a group out before they go", async () => {
    let state!: DataTableState;
    show(() => {
      state = rememberDataTableState({ initialGroupBy: "kind" });
      DataTable({ caption: "T", columns: COLUMNS, rows: ITEMS, rowKey: (x) => x.id, labels: LABELS, state, cardsBelow: false });
    });
    const rows = () => $$("tbody tr").map((tr) => (tr.dataset.kGroup === undefined ? tr.firstElementChild!.textContent : "head") + (tr.inert ? "*" : ""));
    state.setGroupClosed("x", true);
    flushSync();
    expect([rows(), $("[data-k-group-button]").getAttribute("aria-expanded"), motion.running().map((a) => a.frames[1].opacity)]).toEqual([["head", "1*", "2*", "head", "3"], "false", ["0", "0"]]);
    state.setGroupClosed("x", false);
    flushSync();
    expect([rows(), motion.running().map((a) => a.frames[1].opacity)]).toEqual([["head", "1", "2", "head", "3"], ["1", "1"]]);
    await motion.finish();
    state.setGroupClosed("x", true);
    flushSync();
    await motion.finish();
    expect(rows()).toEqual(["head", "head", "3"]);
  });

  it("lets the details of a row, the content of a step, and messages grow and shrink", async () => {
    const [wrong, step] = [mutableStateOf(false), mutableStateOf(0)];
    show(() => {
      TextField({ label: "Name", value: "", onValueChange: () => {}, error: wrong.value ? "Name?" : null });
      TextField({ label: "Still", value: "", onValueChange: () => {}, error: wrong.value ? "Still?" : null, animationSpec: null });
      Checkbox({ label: "Agree", checked: false, onCheckedChange: () => {}, error: wrong.value ? "Agree?" : null });
      Stepper({ label: "Steps", orientation: "vertical", steps: [{ label: "One" }, { label: "Two" }], current: step.value }, (i) => Text(`Content ${i}`));
      DataTable({ caption: "T", columns: COLUMNS, rows: ITEMS, rowKey: (x) => x.id, labels: LABELS, cardsBelow: false, rowDetails: (x) => Text(`About ${x.id}`) });
    });
    const moving = () => [...new Set(motion.running().map((a) => a.target.textContent))];
    wrong.value = true;
    flushSync();
    expect(moving()).toEqual(["Name?", "Agree?"]);
    await motion.finish();
    wrong.value = false;
    step.value = 1;
    flushSync();
    expect([moving().sort(), box.textContent!.includes("Still?")]).toEqual([["Agree?", "Content 0", "Content 1", "Name?"], false]);
    await motion.finish();
    expect(box.textContent).not.toMatch(/\?|Content 0/);
    const button = $("[aria-label='Details of 1']");
    button.click();
    flushSync();
    expect([moving(), button.getAttribute("aria-expanded")]).toEqual([["About 1"], "true"]);
    await motion.finish();
    button.click();
    flushSync();
    expect([$("[data-k-details]") !== null, button.getAttribute("aria-expanded")]).toEqual([true, "false"]);
    await motion.finish();
    expect($("[data-k-details]")).toBeNull();
  });
});
