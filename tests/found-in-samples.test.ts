/** Mistakes that only showed in real apps. */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Element, flushSync, lazyComposable, mutableStateOf, rememberIsScreenFrom, rememberMediaQuery, renderComposable, renderToString, DataTableState,
  type Composition, type Content,
} from "../src/framework.ts";
import { Scroller } from "../src/lazy/scroller.ts";
import { holdFocus } from "../src/basic/overlay/hold-focus.ts";
import { Checkbox, DataTable, LinkButton, MultiSelect, RadioGroup, Text } from "../src/ui/index.ts";
import { renderWithRouter } from "../src/testing/index.ts";

let app: Composition | undefined;
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});
const show = (content: Content): HTMLElement => {
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  flushSync();
  return box;
};

it("a list in a sheet never takes the page behind it for what scrolls", () => {
  document.body.innerHTML = '<div id="page"><ul id="a"></ul></div><div style="position:fixed"><div id="panel" style="overflow-y:auto"><ul id="b"></ul></div></div>';
  const scrollerOf = (id: string) => new Scroller(document.getElementById(id)!, "vertical", null);
  expect(scrollerOf("a").element).toBeNull();
  // Nothing is longer than its box here, as after typing something that few options fit.
  expect(scrollerOf("b").element).toBe(document.getElementById("panel"));
});

it("the focus goes back to a button inside something else, when the browser did not give it the focus", () => {
  document.body.innerHTML = '<div id="around"><span><button id="bell" aria-haspopup="dialog" aria-expanded="true">Bell</button></span><div id="popup"><button aria-haspopup="dialog">Inside</button></div></div>';
  const popup = document.getElementById("popup")!;
  holdFocus(popup, document.body)();
  expect(document.activeElement!.id).toBe("bell");
});

describe("media queries", () => {
  it("start with what the exported page says, and follow the screen", () => {
    let change = () => {};
    const list = { matches: true, addEventListener: (_: string, f: () => void) => (change = f), removeEventListener() {} };
    const ask = vi.fn(() => list);
    vi.stubGlobal("matchMedia", ask);
    const Wide = () => { Element("p", { text: `${rememberIsScreenFrom("md")} ${rememberMediaQuery("(orientation: portrait)", true)}` }); };
    expect(renderToString(() => Wide()).html).toContain("false true");
    const box = show(() => Wide());
    expect([box.textContent, ask.mock.calls]).toEqual(["true true", [["(min-width:48rem)"], ["(orientation: portrait)"]]]);
    list.matches = false;
    change();
    flushSync();
    expect(box.textContent).toContain("false");
  });
});

it("the error of a lazyComposable gets the arguments too", async () => {
  const error = vi.fn();
  const Part = lazyComposable<[{ id: number }]>(() => Promise.reject(new Error("offline")), { error });
  show(() => Part({ id: 7 }));
  await new Promise((done) => setTimeout(done, 5));
  flushSync();
  expect(error.mock.lastCall![2]).toEqual({ id: 7 });
});

it("a hint belongs to its checkbox or group, and an error takes its place", () => {
  const error = mutableStateOf<string | null>(null);
  const box = show(() => {
    Checkbox({ label: "News", checked: false, onCheckedChange: () => {}, supportingText: "Once a week", error: error.value });
    RadioGroup({ label: "Size", value: "", onValueChange: () => {}, options: [{ value: "s", label: "S" }], supportingText: "Of the bag" });
  });
  const said = (query: string) => document.getElementById(box.querySelector(query)!.getAttribute("aria-describedby")!)!.textContent;
  expect([said("input[type=checkbox]"), said("fieldset")]).toEqual(["Once a week", "Of the bag"]);
  const input = box.querySelector("input[type=checkbox]");
  error.value = "Needed";
  flushSync();
  expect([said("input[type=checkbox]"), box.querySelector("input[type=checkbox]")]).toEqual(["Needed", input]);
});

it("a LinkButton can lead to another language", () => {
  const { container, dispose } = renderWithRouter(() => LinkButton({ href: "/about", locale: "de" }, () => Text("Deutsch")), { i18n: { locales: ["en", "de"] } });
  expect(container.querySelector("a")!.getAttribute("href")).toBe("/de/about");
  dispose();
});

it("the words that found a choice are replaced by the next ones", () => {
  const value = mutableStateOf<readonly number[]>([]);
  const box = show(() => MultiSelect({ label: "Tags", options: [{ id: 1, label: "Coffee" }, { id: 2, label: "Books" }], value: value.value, onValueChange: (v) => (value.value = v), opensAs: "popup" }));
  box.querySelector<HTMLElement>("button[role=combobox]")!.click();
  flushSync();
  const input = document.activeElement as HTMLInputElement;
  input.value = "coffee";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  flushSync();
  expect([value.value, input.selectionStart, input.selectionEnd]).toEqual([[1], 0, 6]);
});

it("a saved view with the sort of a server is marked at once", () => {
  const sort = mutableStateOf<{ column: string; descending: boolean } | null>(null);
  const state = new DataTableState();
  const views = [false, true].map((descending) => ({ ...state.saveView(), sort: [{ column: "name", descending }] }));
  const labels = { loading: "Loading", results: String, noMatches: "None", sortBy: "Sort by", ascending: String, descending: String };
  const pageLabels = { navigation: "Pages", first: "First", previous: "Previous", next: "Next", last: "Last", page: String, position: (n: number, of: number) => `${n} of ${of}` };
  const box = show(() => {
    Element("output", { text: views.map((view) => state.isShowing(view)).join() });
    DataTable({
      caption: "People", labels, state, rows: [{ id: 1, name: "Ada" }], rowKey: (r) => r.id, columns: [{ id: "name", header: "Name", value: (r) => r.name }],
      pagination: { page: 1, pageSize: 10, totalItems: 1, onPageChange: () => {}, labels: pageLabels, sort: sort.value, onSortChange: (next) => (sort.value = next) },
    });
  });
  for (const [i, marked] of [[0, "true,false"], [1, "false,true"], [0, "true,false"]] as const) {
    state.showView(views[i]);
    flushSync();
    expect(box.querySelector("output")!.textContent).toBe(marked);
  }
});
