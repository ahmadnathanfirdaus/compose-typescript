import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BasicCombobox, BasicDialog, BasicMenu, BasicMenuCheckboxItem, BasicMenuGroup, BasicMenuItem, BasicMenuRadioItem, BasicPopup, BasicSubMenu, BasicTable, BasicTooltip, Element,
  Modifier, rememberDraggableSheet, renderComposable, renderToString, type Content,
} from "../src/framework.ts";

const nothing = () => {};
const text = (t = "x") => () => Element("span", { text: t });
const combobox = { label: "City", value: "", onValueChange: nothing, onSelect: nothing, options: ["Bali"] };
const table = { caption: "People", columns: [{ header: "Name", cell: (r: string) => r, footer: "1", sortable: true, width: 80 }], rows: ["Ann"], rowKey: (r: string) => r };
const dialog = { open: true, onDismissRequest: nothing, label: "Info" };

const components: Record<string, Content> = {
  BasicDialog: () => BasicDialog(dialog, text()),
  "BasicDialog without modal": () => BasicDialog({ ...dialog, modal: false }, text()),
  "a sheet that can be dragged": () => {
    const sheet = rememberDraggableSheet(dialog);
    BasicDialog({ ...dialog, panelModifier: sheet.panel, scrimModifier: sheet.scrim }, () => {
      Element("button", { modifier: sheet.handle });
      Element("div", { modifier: sheet.content });
    });
  },
  BasicPopup: () => BasicPopup({ expanded: true, onDismissRequest: nothing, label: "Info" }, text()),
  BasicMenu: () => BasicMenu({ expanded: true, onDismissRequest: nothing, label: "Actions" }, () => {
    BasicMenuItem({ onClick: nothing }, text());
    BasicMenuCheckboxItem({ checked: true, onCheckedChange: nothing }, text());
    BasicMenuGroup({ label: "Size", heading: (label) => text(label)() }, () => BasicMenuRadioItem({ selected: true, onClick: nothing }, text()));
    BasicSubMenu({ label: "Share" }, () => BasicMenuItem({ onClick: nothing }, text()));
  }),
  BasicTooltip: () => BasicTooltip({ text: "Saves a copy" }, text()),
  BasicCombobox: () => BasicCombobox({ ...combobox, optionGroup: () => "All" }),
  "BasicCombobox with a decoration": () => BasicCombobox({ ...combobox, decorationBox: (field) => field() }),
  BasicTable: () => BasicTable({ ...table, sort: { column: "Name", descending: true }, onSortChange: nothing, onRowClick: nothing, stickyHeader: true, isSelected: () => true }),
};

/** Without the base styles that every page has. */
const cssOf = (content: Content) => renderToString(content).css.slice(renderToString(nothing).css.length);
const LOOK = /(?:^|[{;])(color|background[\w-]*|border[\w-]*|box-shadow|text-shadow|padding[\w-]*|margin[\w-]*|gap|font[\w-]*|letter-spacing|line-height|animation[\w-]*|transition[\w-]*|opacity):([^;}]+)/g;
/** Taking away what the browser draws is no look, neither is room for the keyboard of a phone. */
const TAKEN_AWAY = /^(0|none|0px|-1px|inherit|var\(--k-keyboard,0px\))$/;

describe("overlays and tables without a look", () => {
  for (const [name, content] of Object.entries(components)) {
    it(`${name} has none`, () => {
      expect([...cssOf(content).matchAll(LOOK)].filter(([, , value]) => !TAKEN_AWAY.test(value)).map(([, property, value]) => `${property}:${value}`)).toEqual([]);
    });
    it(`${name} is taken over from exported HTML without changes`, () => {
      const box = document.createElement("div");
      document.body.replaceChildren(box);
      const App = () => Element("main", {}, content);
      box.innerHTML = renderToString(App).html;
      const [main, marked] = [box.firstElementChild!, box.querySelectorAll("*").length];
      const kept = [...box.querySelectorAll("*")];
      const app = renderComposable(box, App);
      expect([box.firstElementChild === main, box.querySelectorAll("*").length, kept.every((el) => box.contains(el))]).toEqual([true, marked, true]);
      app.dispose();
    });
  }

  it("the resets are in the lowest layer, so one side of a padding wins over them", () => {
    const css = cssOf(() => BasicMenu({ expanded: true, onDismissRequest: nothing, label: "Actions", modifier: Modifier.padding({ top: 4 }) }, nothing));
    expect(css).toMatch(/@layer k\.reset\{\[data-k-plain\]\{border:0;padding:0;/);
    expect(css).toMatch(/@layer k\.base\{[.\w]+\{padding-top:4px\}\}/);
  });

  it.each(["overlay", "table"])("basic/%s needs nothing from Compose UI except elements and layout", (name) => {
    const folder = `${import.meta.dirname}/../src/basic/${name}`;
    for (const file of readdirSync(folder)) {
      const imports = [...readFileSync(`${folder}/${file}`, "utf8").matchAll(/from "([^"]*\/ui\/[^"]*)"/g)].map((m) => m[1]);
      expect(imports.filter((path) => !/\/ui\/(element\.ts|layout\/)/.test(path)), file).toEqual([]);
    }
  });
});
