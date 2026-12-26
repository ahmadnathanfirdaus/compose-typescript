import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, Modifier, renderComposable, type Composition } from "../src/framework.ts";
import { STYLE_ID } from "../src/style/css-registry.ts";
import { ComposeUiTheme, DataTable, DataTableState, Table, type ComponentName, type DataTableLabels } from "../src/ui/index.ts";

/** The heads that sort in a Table, and the menus and groups of a DataTable. */
let app: Composition | undefined;
let rules: string[] = [];
beforeEach(() => {
  vi.spyOn(CSSStyleSheet.prototype, "insertRule").mockImplementation((rule) => rules.push(rule));
});
const clear = () => {
  app?.dispose();
  app = undefined;
  document.body.replaceChildren();
};
afterEach(() => {
  clear();
  vi.restoreAllMocks();
});
const show = (content: () => void): HTMLElement => {
  clear();
  document.getElementById(STYLE_ID)?.remove();
  rules = [];
  const box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
  flushSync();
  return box;
};

interface Row { id: number; name: string; price: number }
const ROWS: Row[] = [{ id: 1, name: "Tea", price: 3 }, { id: 2, name: "Coffee", price: 5 }];
const labels: Partial<DataTableLabels> = {
  loading: "Loading", sortBy: "Sort by", ascending: (c) => `${c} up`, descending: (c) => `${c} down`, resize: (c) => `Width of ${c}`, columnMenu: (c) => `Options of ${c}`, moveToStart: "Left", moveToEnd: "Right",
  columnMoved: (c) => c, pinToStart: "Pin left", pinToEnd: "Pin right", unpin: "Unpin", hideColumn: "Hide", groupBy: "Group", ungroup: "Ungroup",
};
interface Case { name: ComponentName; draw: (look: object) => void; parts: string[] }
const CASES: Record<string, Case> = {
  Table: {
    name: "table", parts: ["frame", "caption", "head", "headCell", "sortButton", "row", "cell"],
    draw: (p) => Table({
      caption: "Goods", rows: ROWS, rowKey: (r) => r.id, initialSort: { column: "Name", descending: true },
      columns: [{ header: "Name", sortBy: (r) => r.name, cell: (r) => r.name }, { header: "Price", align: "end", sortBy: (r) => r.price, cell: (r) => r.price }], ...p,
    }),
  },
  DataTable: {
    name: "dataTable", parts: ["frame", "caption", "head", "headCell", "sortButton", "group", "row", "cell", "footer"],
    draw: (p) => DataTable({
      caption: "Goods", rows: ROWS, rowKey: (r) => r.id, labels, hasColumnMenu: true, state: new DataTableState({ initialGroupBy: "name" }),
      columns: [{ id: "name", header: "Name", value: (r) => r.name, groupable: true }, { id: "price", header: "Price", value: (r) => r.price, align: "end", pin: "end", footer: () => "8" }], ...p,
    }),
  },
};
const own = (name: string, color = "rgb(9 8 7)") => Modifier.attr("data-own", name).background(color);
const lookOf = ({ parts }: Case) => ({ shape: 3, contentPadding: 7, textStyle: { fontFamily: "Own" }, parts: Object.fromEntries(parts.map((name) => [name, own(name)])) });
const declarationsOf = (el: Element): string[] =>
  [...el.classList].flatMap((name) => rules.filter((rule) => rule.includes(`.${name}`)).map((rule) => /\{([\w-]+:[^{}]*)\}+$/.exec(rule)?.[1] ?? ""));
const meaningOf = (box: HTMLElement): string[] => [...box.querySelectorAll("*")].map((el) =>
  [el.tagName, ...[...el.attributes].filter((a) => /^(role|type|tabindex|disabled|scope|aria-(?!controls).*)$/.test(a.name)).map((a) => `${a.name}=${a.value}`).sort()].join(" "));

describe.each(Object.entries(CASES))("%s", (_, c) => {
  const arrived = () => {
    const css = rules.join("\n");
    return [c.parts.filter((name) => !document.querySelector(`[data-own="${name}"]`)), /border-radius:3px/.test(css), /font-family:Own/.test(css), /padding[\w-]*:7px/.test(css)];
  };
  it("takes corners, text, distances, and parts, from outside and from the theme", () => {
    show(() => c.draw(lookOf(c)));
    expect(arrived()).toEqual([[], true, true, true]);
    show(() => ComposeUiTheme({ components: { [c.name]: lookOf(c) } }, () => c.draw({})));
    expect(arrived()).toEqual([[], true, true, true]);
  });

  it("lets them win in every state, and keeps names, roles, and keys", () => {
    const before = meaningOf(show(() => c.draw({})));
    const box = show(() => c.draw(lookOf(c)));
    expect(meaningOf(box)).toEqual(before);
    for (const el of box.querySelectorAll("[data-own]")) {
      expect(declarationsOf(el).filter((d) => /^background(-color)?:/.test(d) && d !== "background:rgb(9 8 7)"), el.getAttribute("data-own")!).toEqual([]);
    }
  });

  it("puts the distances of a head that sorts on its button, so all of it can be pressed", () => {
    const box = show(() => c.draw({ contentPadding: 7 }));
    const paddings = (el: Element) => declarationsOf(el).filter((d) => /^padding.*7px/.test(d)).length > 0;
    expect([paddings(box.querySelector("thead th")!), paddings(box.querySelector("thead th>button")!)]).toEqual([false, true]);
  });

  it("has no color, corner, or duration of its own", () => {
    show(() => c.draw({}));
    const css = rules.filter((rule) => !rule.startsWith("@layer k.reset.theme") && !/forced-colors|@keyframes/.test(rule)).join("\n").replace(/url\("[^"]*"\)/g, "").replace(/rgb\(0 0 0\s?\/\s?[\d.]+\)/g, "");
    expect(css.match(/#[0-9a-f]{3,8}\b(?![^{]*\{)|\brgba?\([^)]*\)|\bhsla?\([^)]*\)|(?<=[:, (])(white|black|red|orange|gr[ae]y)(?=[;,) }])/gi) ?? []).toEqual([]);
    expect([...css.matchAll(/border-radius:([^;}]+)/g)].map((m) => m[1]).filter((v) => !/var\(|^(0|0px|50%|inherit|1px|4px|none)$/.test(v))).toEqual([]);
    expect([...css.matchAll(/transition(?:-duration)?:([^;}]+)/g)].map((m) => m[1]).filter((v) => /\b\d*\.?\d+m?s\b/.test(v))).toEqual([]);
  });
});

it("a dragged head and its goal can be seen in contrast themes too", () => {
  show(() => CASES.DataTable.draw({}));
  expect(rules.some((rule) => /data-k-moving/.test(rule) && /forced-colors:active/.test(rule) && /Highlight/.test(rule))).toBe(true);
});
