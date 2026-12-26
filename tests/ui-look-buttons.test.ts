import { afterEach, describe, expect, it } from "vitest";
import {
  CompositionLocalProvider, copyTheme, defineTheme, Element, flushSync, LocalRouter, Modifier, mutableStateOf, renderComposable, renderToString, type Composition,
  type ModifierChain, type PagerState,
} from "../src/framework.ts";
import {
  AssistChip, Badge, BulletList, Button, Card, Carousel, classicLook, Colors, ComposeUiTheme, composeUiTheme, Divider, ExtendedFloatingActionButton, FilterChip,
  FloatingActionButton, HorizontalDivider, IconButton, IconToggleButton, InputChip, LinkButton, ListItem, MultiChoiceSegmentedButtonRow, NumberedList, PagerIndicator,
  plate, SegmentedButton, SingleChoiceSegmentedButtonRow, Sizes, SplitButton, SuggestionChip, Surface, Text, ToggleButton, VerticalDivider, type ComponentName,
} from "../src/ui/index.ts";
import { matchRoute } from "../src/router/routes.ts";
import { Router } from "../src/router/router.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const none = () => {};
const i18n = { locales: ["id"] };
const router = new Router({ routes: [], i18n }, matchRoute([], "/", i18n), { status: 200 });
const routed = (content: () => void) => () => CompositionLocalProvider([LocalRouter.provides(router)], content);
const show = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  app = renderComposable(box, routed(content));
  return box;
};
const render = (content: () => void, theme?: ReturnType<typeof composeUiTheme>) => renderToString(routed(content), theme);
/** Every rule on its own, without those of the page and the theme. */
const rulesOf = (content: () => void, theme?: ReturnType<typeof composeUiTheme>): string[] =>
  render(content, theme).css.split(/(?=@layer k\.)/).filter((rule) => rule.includes("{") && !/^@layer k\.reset\.theme|box-sizing|--k-css-theme-ui/.test(rule));

type Look = Record<string, unknown>;
type Option = "shape" | "textStyle" | "contentPadding";
interface Case {
  /** Its name in ComposeUiTheme({ components }). */
  name: ComponentName;
  draw: (look: Look) => void;
  colors: string[];
  parts?: string[];
  /** What it leaves out, because it has no place for it. */
  without?: Option[];
}
const save = () => Text("Save");
const icon = () => Text("+");
const BUTTON = ["container", "content", "edge", "border"];
const ON = ["selected", "selectedContent", "border"];
const CHIP_ON = { colors: ON, parts: ["text", "check"] };
const pager = { currentPage: 1, pageCount: 3, animateScrollToPage: async () => {} } as unknown as PagerState;
const pages = { state: pager, label: (page: number) => `Page ${page + 1}` };
const photos = { label: "Photos", items: [1, 2], itemKey: (n: number) => n, previousLabel: "Back", nextLabel: "On", indicatorLabel: (n: number) => `Photo ${n}` };
const NO_BOX: Option[] = ["shape", "contentPadding"];

const CASES: Record<string, Case> = {
  Button: { name: "button", draw: (p) => Button({ leadingIcon: icon, ...p }, save), colors: BUTTON, parts: ["icon"] },
  "Button without a key": { name: "button", draw: (p) => Button({ variant: "text", ...p }, save), colors: ["container", "content", "border"] },
  "Button that is loading": { name: "button", draw: (p) => Button({ loading: true, ...p }, save), colors: BUTTON, parts: ["spinner"] },
  "Button that is off": { name: "button", draw: (p) => Button({ enabled: false, ...p }, save), colors: BUTTON },
  LinkButton: { name: "button", draw: (p) => LinkButton({ href: "/x", trailingIcon: icon, ...p }, save), colors: BUTTON, parts: ["icon"] },
  IconButton: { name: "iconButton", draw: (p) => IconButton({ contentDescription: "More", variant: "outlined", ...p }, icon), colors: BUTTON },
  ToggleButton: { name: "toggleButton", draw: (p) => ToggleButton({ checked: false, onCheckedChange: none, leadingIcon: icon, ...p }, save), colors: BUTTON, parts: ["icon"] },
  "ToggleButton that is on": { name: "toggleButton", draw: (p) => ToggleButton({ checked: true, onCheckedChange: none, ...p }, save), colors: ["selected", "selectedContent"] },
  "IconToggleButton that is on": { name: "iconToggleButton", draw: (p) => IconToggleButton({ checked: true, onCheckedChange: none, contentDescription: "Save", ...p }, icon), colors: ["selected", "selectedContent"] },
  SplitButton: {
    name: "splitButton", colors: BUTTON, parts: ["icon", "arrow"], without: ["shape"],
    draw: (p) => SplitButton({ onClick: none, menuExpanded: false, onMenuExpandedChange: none, menuLabel: "More", menu: none, leadingIcon: icon, ...p }, save),
  },
  "Row of segments": { name: "segmentedButtonRow", draw: (p) => SingleChoiceSegmentedButtonRow({ label: "View", ...p }, none), colors: ["container"] },
  SegmentedButton: {
    name: "segmentedButton", colors: ["selected", "selectedContent", "edge"], parts: ["icon"],
    draw: (p) => MultiChoiceSegmentedButtonRow({ label: "View" }, () => SegmentedButton({ selected: true, onClick: none, ...p }, save)),
  },
  "SegmentedButton that is not chosen": { name: "segmentedButton", draw: (p) => MultiChoiceSegmentedButtonRow({ label: "View" }, () => SegmentedButton({ selected: false, onClick: none, ...p }, save)), colors: ["content"] },
  FloatingActionButton: { name: "floatingActionButton", draw: (p) => FloatingActionButton({ contentDescription: "Write", ...p }, icon), colors: BUTTON },
  ExtendedFloatingActionButton: { name: "extendedFloatingActionButton", draw: (p) => ExtendedFloatingActionButton({ text: "Write", icon, ...p }), colors: BUTTON, parts: ["label"] },
  Surface: { name: "surface", draw: (p) => Surface(p, save), colors: ["container", "content", "border"] },
  "Surface that can be pressed": { name: "surface", draw: (p) => Surface({ onClick: none, ...p }, save), colors: ["container", "content", "border"] },
  Card: { name: "card", draw: (p) => Card(p, save), colors: ["container", "content", "border"] },
  "Card that can be pressed": { name: "card", draw: (p) => Card({ onClick: none, ...p }, save), colors: BUTTON },
  "Card that is chosen": { name: "card", draw: (p) => Card({ onClick: none, selected: true, role: "radio", ...p }, save), colors: ON },
  AssistChip: { name: "chip", draw: (p) => AssistChip({ label: "Call", onClick: none, ...p }), colors: BUTTON, parts: ["text"] },
  "AssistChip that only informs": { name: "chip", draw: (p) => AssistChip({ label: "Paid", ...p }), colors: ["container", "content", "border"], parts: ["text"] },
  SuggestionChip: { name: "chip", draw: (p) => SuggestionChip({ label: "Thanks", href: "/", ...p }), colors: BUTTON, parts: ["text"] },
  FilterChip: { name: "chip", draw: (p) => FilterChip({ label: "Tea", selected: true, onClick: none, ...p }), ...CHIP_ON },
  InputChip: { name: "chip", draw: (p) => InputChip({ label: "Ani", onClick: none, onRemove: none, removeLabel: "Remove", ...p }), colors: BUTTON, parts: ["text", "remove"] },
  Badge: { name: "badge", draw: (p) => Badge({ count: 3, ...p }), colors: ["container", "content"] },
  Divider: { name: "divider", draw: (p) => Divider(p), colors: ["border"], without: ["shape", "textStyle", "contentPadding"] },
  HorizontalDivider: { name: "divider", draw: (p) => HorizontalDivider(p), colors: ["border"], without: ["shape", "textStyle", "contentPadding"] },
  VerticalDivider: { name: "divider", draw: (p) => VerticalDivider(p), colors: ["border"], without: ["shape", "textStyle", "contentPadding"] },
  BulletList: { name: "list", draw: (p) => BulletList(p, none), colors: ["content", "icon"] },
  NumberedList: { name: "list", draw: (p) => NumberedList(p, none), colors: ["content", "icon"] },
  ListItem: { name: "listItem", draw: (p) => ListItem({ onClick: none, overline: "New", supporting: "2 friends", ...p }, save), colors: ["container", "content", "label"], parts: ["overline", "supporting"] },
  "ListItem that is chosen": { name: "listItem", draw: (p) => ListItem({ onClick: none, selected: true, supporting: "2 friends", ...p }, save), colors: ["selected", "selectedContent", "label"], parts: ["supporting"] },
  Carousel: { name: "carousel", draw: (p) => Carousel({ ...photos, ...p }, () => Text("a")), colors: ["indicator", "selected"], parts: ["track", "controls", "indicator"], without: ["shape", "textStyle", "contentPadding"] },
  "Carousel with many places": { name: "carousel", draw: (p) => Carousel({ ...photos, items: [1, 2, 3, 4, 5, 6, 7, 8], ...p }, () => Text("a")), colors: ["content"], without: NO_BOX },
  PagerIndicator: { name: "pagerIndicator", draw: (p) => PagerIndicator({ ...pages, ...p }), colors: ["indicator", "selected"], parts: ["indicator"], without: ["textStyle"] },
  "PagerIndicator with many pages": { name: "pagerIndicator", draw: (p) => PagerIndicator({ ...pages, maxDots: 2, ...p }), colors: ["content"], without: ["shape"] },
};
/** Colors that nobody else uses, so they are found again. */
const colorAt = (i: number) => `rgb(${i + 1} 2 3)`;
const CSS: Record<Option, [value: unknown, found: RegExp]> = {
  shape: [3, /border-radius:(3px|max\(0px, 3px - 3px\))/], contentPadding: [5, /padding-top:5px/], textStyle: [{ fontSize: "21px" }, /font-size:21px/],
};

describe.each(Object.entries(CASES))("the look of %s", (_, { name, draw, colors, parts = [], without = [] }) => {
  const options = (Object.keys(CSS) as Option[]).filter((option) => !without.includes(option));
  const changes = (): Look => ({
    ...Object.fromEntries(options.map((option) => [option, CSS[option][0]])), colors: Object.fromEntries(colors.map((color, i) => [color, colorAt(i)])),
  });
  const expectChanges = (rules: string[]) => {
    const css = rules.join("");
    for (const option of options) expect(css, option).toMatch(CSS[option][1]);
    colors.forEach((color, i) => expect(css, color).toContain(colorAt(i)));
  };

  it("can be changed on the component, in a theme around it, and in the theme of the app", () => {
    expectChanges(rulesOf(() => draw(changes())));
    expectChanges(rulesOf(() => ComposeUiTheme({ components: { [name]: changes() } }, () => draw({}))));
    expectChanges(rulesOf(() => draw({}), composeUiTheme({ components: { [name]: changes() } })));
  });

  it("listens to the component first, then to the theme around it, then to that of the app", () => {
    const [color] = colors;
    const css = (own: Look, around: Look) => rulesOf(() => ComposeUiTheme({ components: { [name]: around } }, () => draw(own)), composeUiTheme({ components: { [name]: { colors: { [color]: "rgb(10 9 9)" } } } })).join("");
    expect(css({}, {})).toContain("rgb(10 9 9)");
    expect(css({}, { colors: { [color]: "rgb(8 9 9)" } })).toMatch(/^(?![\s\S]*rgb\(10 9 9\))[\s\S]*rgb\(8 9 9\)/);
    expect(css({ colors: { [color]: "rgb(7 9 9)" } }, { colors: { [color]: "rgb(8 9 9)" } })).toMatch(/^(?![\s\S]*rgb\((8|10) 9 9\))[\s\S]*rgb\(7 9 9\)/);
  });

  it("lets people reach its parts and its outermost element, in every state", () => {
    const own = (id: string): ModifierChain => Modifier.attr("data-own", id).background("rgb(7 7 7)").color("rgb(6 6 6)").css({ "border-color": "rgb(5 5 5)" });
    const isInside = name === "segmentedButton";
    const content = () => draw({ parts: Object.fromEntries(parts.map((part) => [part, own(part)])), modifier: own("outermost") });
    const rules = rulesOf(content);
    const box = show(content);
    expect(isInside ? box.firstElementChild!.firstElementChild : box.firstElementChild).toBe(box.querySelector("[data-own=outermost]"));
    for (const part of [...parts, "outermost"]) {
      const el = box.querySelector(`[data-own=${part}]`);
      expect(el, part).not.toBeNull();
      const mine = [...el!.classList].flatMap((c) => rules.filter((rule) => rule.includes(`.${c}:`) || rule.includes(`.${c}{`)));
      // Whatever is said about these in a state would win over what was given.
      expect(mine.filter((rule) => !rule.startsWith("@layer k.base") && /[{;](background|color|border-color|border):/.test(rule)), part).toEqual([]);
      expect(mine.filter((rule) => /\{background:/.test(rule)).length, part).toBe(1);
    }
  });

  it("keeps its names, roles, and elements", () => {
    const plain = (content: () => void) => render(content).html.replace(/ (class|style)="[^"]*"/g, "");
    expect(plain(() => draw({ ...changes(), parts: Object.fromEntries(parts.map((part) => [part, Modifier.padding(1)])), modifier: Modifier.margin(1) }))).toBe(plain(() => draw({})));
  });

  it("takes every color, corner, duration, and size of text from the theme", () => {
    const rules = rulesOf(() => draw({})).map((rule) => rule.replace(/^@layer k\.\w+/, "").replace(/url\("[^"]*"\)/g, "")).filter((rule) => !rule.includes("forced-colors"));
    expect(rules.filter((rule) => /#[\da-f]{3,8}\b|\b(rgba?|hsla?|white|black|gray|red|orange)\b[^-]/i.test(rule))).toEqual([]);
    expect(rules.filter((rule) => /border-radius:[^v]*\d/.test(rule) && !/border-radius:(50%|inherit|calc\(var|max\(0px, )/.test(rule))).toEqual([]);
    expect(rules.filter((rule) => /transition[^}]*[\s:]\.?\d+m?s/.test(rule) || /font-size:[\d.]+(px|rem)/.test(rule))).toEqual([]);
  });

  it("is taken over from exported HTML as it is", () => {
    const { html } = render(() => draw(changes()));
    const box = document.createElement("div");
    box.innerHTML = html;
    // A group with arrow keys decides after that which of its buttons Tab stops at.
    const now = () => box.innerHTML.replace(/ tabindex="-?\d"/g, "");
    const before = now();
    app = renderComposable(box, routed(() => draw(changes())));
    expect(now()).toBe(before);
  });
});

describe("height tells what a thing does", () => {
  const SIDE = /--key-up|0 var\(--ui-sizes-edgeSmall\) 0/;
  const css = (content: () => void) => rulesOf(content).join("");
  it.each<[string, () => void]>([
    ["a card", () => Card(save)], ["a chip that only informs", () => AssistChip({ label: "Paid" })], ["a badge", () => Badge({ count: 1 })], ["a row", () => ListItem({ onClick: none }, save)],
    ["a quiet button", () => Button({ variant: "text" }, save)], ["a segment that is not chosen", () => MultiChoiceSegmentedButtonRow({ label: "a" }, () => SegmentedButton({ selected: false, onClick: none }, save))],
  ])("%s lies flat", (_, content) => expect(css(content)).not.toMatch(SIDE));
  it.each<[string, () => void]>([
    ["a card that is a button", () => Card({ onClick: none }, save)], ["a card that is a link", () => Card({ href: "/" }, save)], ["a chip that does something", () => AssistChip({ label: "Call", onClick: none })],
    ["the floating button", () => FloatingActionButton({ contentDescription: "Write" }, icon)], ["the chosen segment", () => MultiChoiceSegmentedButtonRow({ label: "a" }, () => SegmentedButton({ selected: true, onClick: none }, save))],
  ])("%s stands out", (_, content) => expect(css(content)).toMatch(SIDE));

  it("what is on stays down, also under the pointer", () => {
    for (const content of [() => ToggleButton({ checked: true, onCheckedChange: none }, save), () => FilterChip({ label: "a", selected: true, onClick: none }), () => Card({ selected: true, onClick: none }, save)]) {
      const rules = rulesOf(content).filter((rule) => rule.includes("--key-up:"));
      expect(rules.filter((rule) => rule.startsWith("@layer k.base"))).toEqual([expect.stringContaining("{--key-up:0px}")]);
      expect(rules.filter((rule) => rule.startsWith("@layer k.hover"))).toEqual([]);
    }
  });

  it("a card stays up while something inside of it is pressed", () => {
    expect(css(() => Card({ onClick: none }, save))).toContain("[data-k-card]:has(:is(a,button,input,select,textarea,label,summary,[role=button]):active){--key-up:var(--ui-sizes-edge)!important}");
  });
});

describe("density", () => {
  it("is a value of the theme, for a part and for the whole app", () => {
    const part = render(() => ComposeUiTheme({ density: "compact" }, () => Button({}, save))).html;
    const whole = render(() => Button({}, save), composeUiTheme({ density: "compact" })).css;
    for (const css of [part, whole]) for (const size of ["--ui-sizes-control:34px", "--ui-sizes-edge:2px", "--ui-sizes-large:44px"]) expect(css).toContain(size);
    // Made from the height, so it has to be said again for a part.
    expect(part).toContain("--ui-sizes-row:max(var(--ui-sizes-control), var(--ui-sizes-touch))");
  });
  it("gives way to a size that is given", () => {
    expect(render(save, composeUiTheme({ density: "compact", groups: { sizes: { control: 38 } } })).css).toContain("--ui-sizes-control:38px");
  });
  it("keeps 44px for fingers", () => {
    const { html, css } = render(() => { Button({}, save); IconButton({ contentDescription: "a" }, icon); AssistChip({ label: "a", onClick: none }); });
    expect(html.match(/data-k-touch/g)).toHaveLength(3);
    expect(css).toContain("@media (pointer:coarse){:root{--ui-sizes-touch:44px}}");
  });
});

describe("the theme of the app", () => {
  it("says how components look, without a composable around the pages", () => {
    const theme = composeUiTheme({ components: { button: { shape: 1 }, card: { contentPadding: 2 } } });
    const css = (content: () => void, given?: typeof theme) => rulesOf(content, given).join("");
    expect(css(() => Button({}, save), theme)).toContain("border-radius:1px");
    expect(css(() => Card(save), theme)).toContain("padding-top:2px");
    expect(css(() => Button({}, save))).not.toContain("border-radius:1px");
  });
  it("adds up with a theme around, option by option", () => {
    const css = rulesOf(() => ComposeUiTheme({ components: { button: { shape: 2 } } }, () => Button({}, save)), composeUiTheme({ components: { button: { shape: 1, contentPadding: 6 } } })).join("");
    expect(css).toContain("border-radius:2px");
    expect(css).toContain("padding-top:6px");
    expect(css).not.toContain("border-radius:1px");
  });
  it("can be asked for by any design system: useTheme() returns the copy that the app gave", () => {
    const { theme, useTheme } = defineTheme({ name: "shop", colors: { ink: "black" } });
    const copy = copyTheme(theme, { colors: { ink: "navy" } });
    const seen: unknown[] = [];
    const Reader = () => { seen.push(useTheme()); Element("i", {}); };
    renderToString(Reader, copy);
    renderToString(Reader);
    expect(seen[0]).toBe(copy);
    expect(seen[1]).toBe(theme);
  });
});

describe("less motion", () => {
  it("leaves keys where they are, and changes colors at once", () => {
    const { css } = render(() => Button({}, save));
    const rule = /@media \(prefers-reduced-motion:reduce\)\{:root\{([^}]*)\}\}/.exec(css)![1];
    for (const value of ["--ui-motion-travel:0", "--ui-motion-press:0ms", "--ui-motion-fast:0ms"]) expect(rule).toContain(value);
    expect(css).toContain("* var(--ui-motion-travel))");
  });
});

it("classicLook has no sides, and works for a part as well", () => {
  const { html } = render(() => ComposeUiTheme(classicLook, () => Button({}, save)));
  for (const value of ["--ui-sizes-edge:0px", "--ui-corners-small:8px", "--ui-colors-primary:light-dark(#1f5fd0,#8db5ff)"]) expect(html).toContain(value);
});

it("a toggle button does not run its content again for a new look", () => {
  const color = mutableStateOf("teal");
  let runs = 0;
  const Words = () => { runs++; Text("Save"); };
  const words = () => Words();
  show(() => ToggleButton({ checked: true, onCheckedChange: none, colors: { selected: color.value } }, words));
  color.value = "navy";
  flushSync();
  expect(runs).toBe(1);
});

it("plate() and Sizes can be used for components of one's own", () => {
  const { css } = renderToString(() => Element("div", { modifier: plate(Colors.selected).heightIn({ min: Sizes.row }) }));
  expect(css).toContain("min-height:var(--ui-sizes-row)");
});
