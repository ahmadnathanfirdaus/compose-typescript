import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkedLeaves, flushSync, mutableStateOf, renderComposable, renderToString, TreeState, type Composition, type TreeNode } from "../src/framework.ts";
import { TreeChecks } from "../src/basic/tree/tree-checks.ts";
import { TreeIndex } from "../src/basic/tree/tree-node.ts";
import { TreeView, type TreeViewProps } from "../src/ui/index.ts";

let app: Composition | undefined;
let box: HTMLElement;
beforeEach(() => {
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  box.remove();
  vi.useRealTimers();
});
const node = (id: string, children?: TreeNode[], more: Partial<TreeNode> = {}): TreeNode => ({ id, label: id, ...(children && { children }), ...more });
const files = [
  node("src", [node("app", [node("main"), node("menu")]), node("pages", [node("about")]), node("empty", [])]),
  node("public", [node("logo")]), node("readme"), node("off", undefined, { enabled: false }),
];

const show = (p: Partial<TreeViewProps> = {}) => {
  app = renderComposable(box, () => TreeView({ label: "Files", nodes: files, ...p }));
};
const rows = () => [...box.querySelectorAll<HTMLElement>("[role=treeitem]")];
const names = () => rows().map((row) => row.dataset.kNode).join(" ");
const row = (id: string) => box.querySelector<HTMLElement>(`[data-k-node="${id}"]`)!;
const focused = () => (document.activeElement as HTMLElement).dataset.kNode;
const press = (key: string, init: KeyboardEventInit = {}) => {
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  flushSync();
  return focused();
};
const click = (el: Element, init: MouseEventInit = {}) => {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
  flushSync();
};

describe("what screen readers are told", () => {
  it("about levels, places, and what is open", () => {
    show({ state: new TreeState(["src"]) });
    expect(box.querySelector("[role=tree]")!.getAttribute("aria-label")).toBe("Files");
    expect([...box.querySelectorAll("li")].every((li) => li.getAttribute("role") === "none")).toBe(true);
    const about = (id: string) => ["aria-level", "aria-posinset", "aria-setsize", "aria-expanded"].map((name) => row(id).getAttribute(name));
    expect([about("src"), about("pages"), about("empty"), about("readme")]).toEqual([["1", "1", "4", "true"], ["2", "2", "3", "false"], ["2", "3", "3", "false"], ["1", "3", "4", null]]);
    expect(row("off").getAttribute("aria-disabled")).toBe("true");
  });
  it("exported HTML holds the rows that are open", () => {
    const { html } = renderToString(() => TreeView({ label: "Files", nodes: files, state: new TreeState(["src"]) }));
    expect([...html.matchAll(/data-k-node="(\w+)"/g)].map(([, id]) => id).join(" ")).toBe("src app pages empty public readme off");
  });
  it("two nodes cannot have the same id", () => {
    expect(() => show({ nodes: [node("a"), node("b", [node("a")])] })).toThrow('the id "a" is used twice');
  });
});

describe("the keyboard", () => {
  const start = (p: Partial<TreeViewProps> = {}) => {
    show(p);
    box.querySelector<HTMLElement>("[role=tree]")!.focus();
  };
  it("has one stop for the Tab key, which goes to the chosen row", () => {
    start({ selected: ["public"] });
    expect(focused()).toBe("public");
    expect(box.querySelector<HTMLElement>("[role=tree]")!.tabIndex).toBe(-1);
    expect(rows().every((r) => r.tabIndex === -1)).toBe(true);
  });
  it("opens, closes, and goes in and out with the arrows", () => {
    start();
    expect([press("ArrowRight"), names()]).toEqual(["src", "src app pages empty public readme off"]);
    expect([press("ArrowRight"), press("ArrowRight"), press("ArrowRight"), press("ArrowRight")]).toEqual(["app", "app", "main", "main"]);
    expect([press("ArrowLeft"), press("ArrowLeft"), press("ArrowLeft"), press("ArrowLeft")]).toEqual(["app", "app", "src", "src"]);
    expect(names()).toBe("src public readme off");
  });
  it("mirrors the arrows on pages from right to left", () => {
    box.style.direction = "rtl";
    start();
    press("ArrowLeft");
    expect(row("src").getAttribute("aria-expanded")).toBe("true");
  });
  it("goes to the ends, and opens everything next to it with *", () => {
    start();
    expect([press("End"), press("Home"), press("ArrowUp"), press("ArrowDown")]).toEqual(["off", "src", "src", "public"]);
    press("*");
    expect(names()).toBe("src app pages empty public logo readme off");
  });
  it("goes to a name that is typed", () => {
    vi.useFakeTimers();
    start({ state: new TreeState(["src", "app"]) });
    expect([press("p"), press("p")]).toEqual(["pages", "public"]);
    vi.advanceTimersByTime(1000);
    expect([press("m"), press("e")]).toEqual(["main", "menu"]);
  });
  it("opens a file with Enter, and a folder without onOpen", () => {
    const opened: string[] = [];
    start({ onOpen: (one) => opened.push(one.id) });
    press("Enter");
    expect(row("src").getAttribute("aria-expanded")).toBe("true");
    press("End");
    press("Enter");
    press("ArrowUp");
    press("Enter");
    expect(opened).toEqual(["readme"]);
  });
});

describe("choosing", () => {
  const chosen = mutableStateOf<string[]>([]);
  const start = (p: Partial<TreeViewProps> = {}) => {
    chosen.value = [];
    app = renderComposable(box, () => TreeView({ label: "Files", nodes: files, selected: chosen.value, onSelectedChange: (ids) => { chosen.value = ids; }, ...p }));
  };
  it("one: a click chooses it, and opens a branch", () => {
    start();
    click(row("src"));
    expect([chosen.value, row("src").getAttribute("aria-selected"), row("src").getAttribute("aria-expanded")]).toEqual([["src"], "true", "true"]);
    click(row("off"));
    expect(chosen.value).toEqual(["src"]);
    click(row("src").querySelector("[data-k-tree-toggle]")!);
    expect([chosen.value, row("src").getAttribute("aria-expanded")]).toEqual([["src"], "false"]);
  });
  it("several, with Ctrl and Shift", () => {
    start({ selectionMode: "multiple" });
    expect(box.querySelector("[role=tree]")!.getAttribute("aria-multiselectable")).toBe("true");
    click(row("src"));
    click(row("readme"), { ctrlKey: true });
    expect(chosen.value).toEqual(["src", "readme"]);
    click(row("src"), { metaKey: true });
    expect(chosen.value).toEqual(["readme"]);
    click(row("src"));
    click(row("readme"), { shiftKey: true });
    expect(chosen.value).toEqual(["src", "public", "readme"]);
  });
  it("several, from the keyboard", () => {
    start({ selectionMode: "multiple" });
    box.querySelector<HTMLElement>("[role=tree]")!.focus();
    press(" ");
    press("ArrowDown", { shiftKey: true });
    expect([chosen.value, press("ArrowDown", { shiftKey: true }), chosen.value]).toEqual([["src", "public"], "readme", ["src", "public", "readme"]]);
    press("a", { ctrlKey: true });
    expect(chosen.value).toEqual(["src", "public", "readme"]);
  });
});

describe("checkboxes", () => {
  const checks = (checked: string[]) => new TreeChecks(new TreeIndex(files), checked);
  it("a branch stands for everything in it, and is half on for a part", () => {
    expect(["src", "app", "main", "public"].map((id) => checks(["app"]).stateOf(id))).toEqual(["indeterminate", "on", "on", "off"]);
    expect(checks([]).toggled("src")).toEqual(["src"]);
    expect(checks(["src"]).toggled("main")).toEqual(["menu", "pages", "empty"]);
    expect(checks(["menu", "pages", "empty"]).toggled("main")).toEqual(["src"]);
    expect(checks(["src"]).toggled("src")).toEqual([]);
    expect(checks(["main"]).toggled("src")).toEqual(["src"]);
  });
  it("leaves what is switched off as it is", () => {
    const nodes = [node("all", [node("a"), node("b", undefined, { enabled: false }), node("c")])];
    const of = (checked: string[]) => new TreeChecks(new TreeIndex(nodes), checked);
    expect(of([]).toggled("all")).toEqual(["a", "c"]);
    expect(of(["a", "c"]).toggled("all")).toEqual([]);
  });
  it("keeps ids that are not loaded yet", () => expect(checks(["elsewhere"]).toggled("readme")).toEqual(["readme", "elsewhere"]));
  it("checkedLeaves() lists the files", () => expect(checkedLeaves(files, ["app", "public"]).map((one) => one.id)).toEqual(["main", "menu", "logo"]));
  it("a click and Space change them, and the row says how it is", () => {
    const checked = mutableStateOf<string[]>(["main"]);
    app = renderComposable(box, () => TreeView({ label: "Rights", nodes: files, checked: checked.value, onCheckedChange: (ids) => { checked.value = ids; } }));
    expect(row("src").getAttribute("aria-checked")).toBe("mixed");
    click(row("src"));
    expect([checked.value, row("src").getAttribute("aria-expanded")]).toEqual([["src"], "false"]);
    row("src").focus();
    press(" ");
    expect([checked.value, row("src").getAttribute("aria-checked")]).toEqual([[], "false"]);
    click(row("off"));
    expect(checked.value).toEqual([]);
  });
});

describe("children that are loaded when they are needed", () => {
  const nodes = [node("remote", undefined, { isBranch: true }), node("here")];
  const settle = async () => { await new Promise((resolve) => setTimeout(resolve)); flushSync(); };

  it("shows that it is busy, and loads them once", async () => {
    const load = vi.fn(async (one: TreeNode) => [node(`${one.id}/1`), node(`${one.id}/2`)]);
    show({ nodes, loadChildren: load });
    click(row("remote"));
    expect(row("remote").getAttribute("aria-busy")).toBe("true");
    await settle();
    expect([names(), row("remote").getAttribute("aria-busy")]).toEqual(["remote remote/1 remote/2 here", null]);
    click(row("remote"));
    click(row("remote"));
    expect([names(), load.mock.calls.length]).toEqual(["remote remote/1 remote/2 here", 1]);
  });
  it("closes again when that fails, and tries once more", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue([node("one")]);
    show({ nodes, loadChildren: load });
    click(row("remote"));
    await settle();
    expect(row("remote").getAttribute("aria-expanded")).toBe("false");
    click(row("remote"));
    await settle();
    expect(names()).toBe("remote one here");
  });
  it("stops when it is closed before that", async () => {
    let signal: AbortSignal | undefined;
    show({ nodes, loadChildren: (_, s) => { signal = s; return new Promise(() => {}); } });
    click(row("remote"));
    click(row("remote"));
    expect([signal?.aborted, row("remote").getAttribute("aria-busy")]).toEqual([true, null]);
  });
  it("loads what is open from the start", async () => {
    show({ nodes, state: new TreeState(["remote"]), loadChildren: async () => [node("one")] });
    await settle();
    expect(names()).toBe("remote one here");
  });
});

describe("TreeState", () => {
  it("opens and closes everything, and finds a node", () => {
    const state = new TreeState();
    show({ state });
    state.expandAll();
    flushSync();
    expect(rows().length).toBe(11);
    state.collapseAll();
    flushSync();
    expect(names()).toBe("src public readme off");
    expect([state.reveal("main"), state.reveal("nowhere")]).toEqual([true, false]);
    flushSync();
    expect(state.expanded.sort()).toEqual(["app", "src"]);
    expect(names()).toContain("main");
  });
});

describe("changing the tree", () => {
  const field = () => box.querySelector("input")!;
  it("renames in place", () => {
    const renamed: string[] = [];
    show({ onRename: (one, name) => renamed.push(`${one.id} ${name}`), nodes: [node("a", undefined, { label: "photo.old.jpg" })] });
    const start = () => { row("a").focus(); press("F2"); };
    start();
    expect([document.activeElement, field().selectionEnd, field().getAttribute("aria-label")]).toEqual([field(), 9, "New name for photo.old.jpg"]);
    field().value = " new.jpg ";
    press("Enter");
    expect([renamed, box.querySelector("input"), focused()]).toEqual([["a new.jpg"], null, "a"]);
    start();
    field().value = "other";
    press("Escape");
    start();
    field().value = "  ";
    press("Enter");
    expect(renamed.length).toBe(1);
  });
  it("moves with Ctrl+X and Ctrl+V, but never into itself", () => {
    const moved: string[] = [];
    show({ onMove: (nodes, target) => moved.push(`${nodes.map((one) => one.id).join("+")} -> ${target?.id ?? "top"}`), state: new TreeState(["src"]) });
    const cutAndPaste = (from: string, to: string) => {
      row(from).focus();
      press("x", { ctrlKey: true });
      row(to).focus();
      press("v", { ctrlKey: true });
    };
    cutAndPaste("readme", "app");
    cutAndPaste("src", "app");
    cutAndPaste("app", "readme");
    cutAndPaste("app", "pages");
    cutAndPaste("pages", "empty");
    expect(moved).toEqual(["readme -> app", "app -> top", "app -> pages", "pages -> empty"]);
  });
  it("asks the app whether something may be moved", () => {
    const onMove = vi.fn();
    show({ onMove, canMove: (_, target) => target?.id !== "public" });
    row("readme").focus();
    press("x", { ctrlKey: true });
    row("public").focus();
    press("v", { ctrlKey: true });
    expect(onMove).not.toHaveBeenCalled();
  });
});
