import { afterEach, describe, expect, it } from "vitest";
import {
  BasicContextMenu, BasicMenuItem, BasicMultiSelect, BasicSearchableSelect, Modifier, flushSync, renderComposable, renderToString, type Composition, type Content, type ModifierChain,
} from "../src/framework.ts";
import { ComposeUiTheme, ContextMenuArea, DropdownMenuItem, DropdownSubMenu, MultiSelect, SearchableSelect, Text, type ComponentName } from "../src/ui/index.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const none = () => {};
/** Everything that the page got since the first test, because it gets every rule only once. */
const inserted: string[] = [];
CSSStyleSheet.prototype.insertRule = (rule) => inserted.push(rule);
/** The rules of what is on the page now, and of `more`. */
const rulesOnPage = (more: RegExp): string[] => {
  const classes = new Set([...document.body.querySelectorAll("*")].flatMap((x) => [...x.classList]));
  return inserted.filter((rule) => [...rule.matchAll(/\.(k[a-z0-9]+)\b/g)].some(([, name]) => classes.has(name)) || more.test(rule));
};
const show = (content: Content): HTMLElement => {
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  app = renderComposable(box, content);
  return box;
};
const click = (el: Element) => {
  (el as HTMLElement).click();
  flushSync();
};
/** Every rule on its own, without those of the page and the theme. */
const isOwn = (rule: string) => rule.includes("{") && !rule.startsWith("@layer k.reset.theme") && !rule.includes("box-sizing");
const rulesOf = (content: Content): string[] => renderToString(content).css.split(/(?=@layer k\.)/).filter(isOwn);
const FIXED = /#[\da-f]{3,8}\b|\b(rgba?|hsla?|white|black|gray|red|orange)\b[^-]/i;

type Look = Record<string, unknown>;
interface Case {
  name: ComponentName;
  draw: (look: Look) => void;
  colors: string[];
  /** On the closed field. */
  parts: string[];
}
const options = [
  { id: 1, label: "Bandung", description: "West Java", group: "Java", icon: () => Text("*") }, { id: 2, label: "Denpasar", group: "Bali" }, { id: 3, label: "Ende", enabled: false },
];
const field = { label: "City", onValueChange: none, options, supportingText: "Help", clearable: true, leadingIcon: () => Text("<") };
const colors = ["container", "content", "border", "edge", "label", "message", "icon"];
const parts = ["field", "input", "label", "message", "icon", "arrow", "clear"];
const CASES: Record<string, Case> = {
  SearchableSelect: { name: "searchableSelect", draw: (p) => SearchableSelect({ ...field, value: 1, ...p }), colors, parts },
  MultiSelect: { name: "multiSelect", draw: (p) => MultiSelect({ ...field, value: [1, 2], ...p }), colors, parts },
  "MultiSelect with a number": { name: "multiSelect", draw: (p) => MultiSelect({ ...field, value: [1, 2], summary: "count", showChooseAll: true, ...p }), colors, parts },
};
const colorAt = (i: number) => `rgb(${i + 1} 2 3)`;

describe.each(Object.entries(CASES))("the look of %s", (_, { name, draw, colors, parts }) => {
  const changes = (): Look => ({ shape: 3, contentPadding: 5, textStyle: { fontSize: "21px" }, colors: Object.fromEntries(colors.map((color, i) => [color, colorAt(i)])) });
  const expectChanges = (css: string) => {
    expect(css).toContain("border-radius:3px");
    expect(css).toMatch(/padding(-top)?:5px/);
    expect(css).toContain("font-size:21px");
    colors.forEach((color, i) => expect(css, color).toContain(colorAt(i)));
  };

  it("can be changed, on the component and in a theme around it", () => {
    expectChanges(rulesOf(() => draw(changes())).join(""));
    expectChanges(rulesOf(() => ComposeUiTheme({ components: { [name]: changes() } }, () => draw({}))).join(""));
  });

  it("lets people reach every part, in every state", () => {
    const own = (id: string): ModifierChain => Modifier.attr("data-own", id).background("rgb(7 7 7)").color("rgb(6 6 6)").css({ "border-color": "rgb(5 5 5)" });
    const content = () => draw({ parts: Object.fromEntries(parts.map((part) => [part, own(part)])) });
    const rules = rulesOf(content);
    const box = show(content);
    for (const part of parts) {
      const el = box.querySelector(`[data-own=${part}]`);
      expect(el, part).not.toBeNull();
      const mine = [...el!.classList].flatMap((c) => rules.filter((rule) => rule.includes(`.${c}:`) || rule.includes(`.${c}{`)));
      expect(mine.filter((rule) => !rule.startsWith("@layer k.base") && /[{;](background|color|border-color|border):/.test(rule)), part).toEqual([]);
      expect(mine.filter((rule) => /\{background:/.test(rule)).length, part).toBe(1);
    }
  });

  it("puts the modifier on the outermost element only", () => {
    const box = show(() => draw({ modifier: Modifier.attr("data-outer", "").alpha(0.25) }));
    expect([box.querySelectorAll("[data-outer]").length, box.firstElementChild!.hasAttribute("data-outer")]).toEqual([1, true]);
  });

  it("keeps its names, roles, and elements", () => {
    const plain = (content: Content) => renderToString(content).html.replace(/ (class|style)="[^"]*"/g, "");
    expect(plain(() => draw({ ...changes(), parts: Object.fromEntries(parts.map((part) => [part, Modifier.padding(1)])) }))).toBe(plain(() => draw({})));
  });

  it("takes every color from the theme", () => {
    expect(rulesOf(() => draw({})).map((rule) => rule.replace(/url\("[^"]*"\)/g, "")).filter((rule) => FIXED.test(rule.replace(/^@layer k\.\w+/, "")) && !rule.includes("forced-colors"))).toEqual([]);
  });

  it("gives access to what opens, and takes its colors from the theme too", () => {
    const open = ["panel", "search", "option", "check", "group"];
    const box = show(() => draw({ colors: { selected: "teal" }, parts: Object.fromEntries(open.map((part) => [part, Modifier.attr("data-own", part)])) }));
    click(box.querySelector("[role=combobox]")!);
    for (const part of open) expect(box.querySelector(`[data-own=${part}]`), part).not.toBeNull();
    expect(box.querySelector("[data-own=panel]")!.getAttribute("role")).toBe("dialog");
    expect(box.querySelector("[aria-selected=true]")!.classList.contains(Modifier.background("teal").toProps().classes![0])).toBe(true);
    const rules = rulesOnPage(/data-k-(pick|field)/).map((rule) => rule.replace(/url\("[^"]*"\)/g, "")).filter((rule) => !rule.includes("forced-colors"));
    expect(rules.length).toBeGreaterThan(60);
    expect(rules.filter((rule) => FIXED.test(rule.replace(/^@layer k\.\w+/, "")))).toEqual([]);
  });
});

describe("the closed field", () => {
  const css = (content: Content) => rulesOf(content).join("");
  it("is a key that lies flat while it is only for reading", () => {
    expect(css(() => SearchableSelect({ ...field, value: 1 }))).toContain("--key-up");
    const { html, css: flat } = renderToString(() => SearchableSelect({ ...field, value: 1, readOnly: true }));
    expect(flat).toContain("box-shadow:none");
    expect(html).not.toContain('data-k-field="key"');
  });
  it("shows the icon of the choice, a number for chips that do not fit, and what is wrong", () => {
    expect(show(() => SearchableSelect({ ...field, leadingIcon: undefined, value: 1 })).querySelector("[data-k-field]")!.textContent).toContain("*");
    const box = show(() => MultiSelect({ ...field, value: [1, 2, 3], maxChips: 1 }));
    expect([box.querySelectorAll("[data-k-chip-remove]").length, box.textContent]).toEqual([1, expect.stringContaining("+2")]);
    const wrong = show(() => SearchableSelect({ ...field, value: null as number | null, error: "Choose one" })).querySelector("[role=combobox]")!;
    expect([wrong.getAttribute("aria-invalid"), document.getElementById(wrong.getAttribute("aria-describedby")!)?.textContent]).toEqual(["true", "Choose one"]);
  });
  it("draws an option and an empty list as the app wants", () => {
    const box = show(() => SearchableSelect({ ...field, value: 1, options: [options[0]], optionContent: (o, { isSelected }) => Text(`${o.label}! ${isSelected}`) }));
    click(box.querySelector("[role=combobox]")!);
    expect(box.querySelector("[role=option]")!.textContent).toBe("Bandung! true");
    const empty = show(() => SearchableSelect({ ...field, value: null as number | null, options: [] as typeof options, emptyContent: (query) => Text(`Add ${query || "one"}`) }));
    click(empty.querySelector("[role=combobox]")!);
    expect(empty.textContent).toContain("Add one");
  });
});

it("the arrow of a field with chips moves to a new line only together with the text", () => {
  const box = show(() => MultiSelect({ ...field, value: [1, 2, 3], clearable: true }));
  expect(box.querySelector("[data-k-chips]>button[role=combobox]")).not.toBeNull();
  expect(box.querySelector("[data-k-chips]>[data-k-chips-end]")).not.toBeNull();
});

describe("the look of ContextMenuArea", () => {
  const open = (box: HTMLElement) => {
    box.querySelector("#area")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 5, clientY: 5 }));
    flushSync();
    return box.querySelector("[role=menu]")!;
  };
  const has = (el: Element, m: ModifierChain) => m.toProps().classes!.every((name) => el.classList.contains(name));
  const look = { shape: 13, contentPadding: 11, colors: { container: "teal", content: "ivory" } };
  const area = (p: object = {}) => ContextMenuArea({
    label: "Row", modifier: Modifier.id("area"), menu: () => { DropdownMenuItem({ onClick: none }, () => Text("Open")); DropdownSubMenu({ label: "Share" }, () => DropdownMenuItem({ onClick: none }, () => Text("Link"))); }, ...p,
  }, () => Text("Area"));
  const wanted = Modifier.borderRadius(13).padding(11).background("teal").color("ivory");

  it("can be changed, also for its submenus, and follows that of a DropdownMenu", () => {
    const menu = open(show(() => area({ ...look, menuModifier: Modifier.testTag("menu") })));
    expect([has(menu, wanted), menu.getAttribute("data-testid")]).toEqual([true, "menu"]);
    click(menu.querySelector("[aria-haspopup]")!);
    expect(has(menu.querySelector("[role=menu]")!, wanted)).toBe(true);
    expect(has(open(show(() => ComposeUiTheme({ components: { dropdownMenu: look } }, () => area()))), wanted)).toBe(true);
  });
});

describe("the Basic ones have no look", () => {
  const LOOK = /(?:^|[{;])(color|background[\w-]*|border[\w-]*|box-shadow|padding[\w-]*|margin[\w-]*|gap|font[\w-]*|animation[\w-]*|transition[\w-]*):([^;}]+)/g;
  const TAKEN_AWAY = /^(0|none|0px|-1px|inherit|var\(--k-keyboard,0px\))$/;
  it.each<[string, () => void, string]>([
    ["BasicSearchableSelect", () => BasicSearchableSelect({ label: "City", value: 1, onValueChange: none, options }), "[role=combobox]"],
    ["BasicMultiSelect", () => BasicMultiSelect({ label: "City", value: [1], onValueChange: none, options, opensAs: "sheet" }), "[role=combobox]"],
    ["BasicContextMenu", () => BasicContextMenu({ label: "Row", modifier: Modifier.id("area"), menu: () => BasicMenuItem({ onClick: none }, () => {}) }, none), "#area"],
  ])("%s, open", (_, draw, target) => {
    const el = show(draw).querySelector(target)!;
    if (target === "#area") el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 5, clientY: 5 }));
    else (el as HTMLElement).click();
    flushSync();
    const own = rulesOnPage(/data-k-(plain|panel|context-menu)/);
    expect(own.length).toBeGreaterThan(2);
    expect(document.querySelector("[role=menu],[role=listbox]")).not.toBeNull();
    expect(own.flatMap((rule) => [...rule.matchAll(LOOK)]).filter(([, , value]) => !TAKEN_AWAY.test(value)).map(([rule]) => rule)).toEqual([]);
  });
});
