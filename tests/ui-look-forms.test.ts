import { afterEach, describe, expect, it } from "vitest";
import { Modifier, flushSync, mutableStateOf, renderComposable, renderToString, type Composition, type ModifierChain } from "../src/framework.ts";
import {
  Autocomplete, Checkbox, ComposeUiTheme, FieldIconButton, HighlightedText, RadioGroup, RangeSlider, SearchBar, SearchSuggestion, SearchSuggestionList, SecureTextField,
  Select, Slider, Switch, Text, TextArea, TextField, TextFieldDefaults, TriStateCheckbox, VerticalSlider, type ComponentName,
} from "../src/ui/index.ts";

let app: Composition | undefined;
afterEach(() => app?.dispose());
const none = () => {};
const show = (content: () => void): HTMLElement => {
  const box = document.createElement("div");
  app = renderComposable(box, content);
  return box;
};
/** Every rule on its own, without those of the page and the theme. */
const rulesOf = (content: () => void): string[] =>
  renderToString(content).css.split(/(?=@layer k\.)/).filter((rule) => rule.includes("{") && !rule.startsWith("@layer k.reset.theme") && !rule.includes("box-sizing"));

type Look = Record<string, unknown>;
interface Case {
  /** Its name in ComposeUiTheme({ components }). */
  name: ComponentName;
  draw: (look: Look) => void;
  colors: string[];
  parts: string[];
  /** What it leaves out, because it has no place for it. */
  without?: ("shape" | "contentPadding")[];
}
const options = [{ value: "a", label: "Apple" }, { value: "b", label: "Banana" }];
const text = { label: "Name", value: "Ada", onValueChange: none, supportingText: "Help" };
const around = { leadingIcon: () => Text("<"), prefix: "Rp", suffix: "kg", maxLength: 9, showCounter: true };
const FIELD_COLORS = ["container", "content", "border", "label", "message", "icon"];
const FIELD_PARTS = ["field", "input", "label", "message", "counter", "icon", "prefix", "suffix"];
const SLIDER = { colors: ["track", "indicator", "thumb", "edge", "mark", "label"], parts: ["track", "indicator", "thumb", "mark", "label", "value"], without: ["contentPadding"] as const };
const search = { label: "Search", value: "x", onValueChange: none, onSearch: none, onExpandedChange: none, clearLabel: "Clear", closeLabel: "Close", expanded: true };

const CASES: Record<string, Case> = {
  TextField: { name: "textField", draw: (p) => TextField({ ...text, ...around, ...p }), colors: FIELD_COLORS, parts: FIELD_PARTS },
  "TextField that is filled": { name: "textField", draw: (p) => TextField({ ...text, ...around, variant: "filled", ...p }), colors: FIELD_COLORS, parts: FIELD_PARTS },
  TextArea: { name: "textArea", draw: (p) => TextArea({ ...text, ...around, ...p }), colors: FIELD_COLORS, parts: FIELD_PARTS },
  SecureTextField: { name: "secureTextField", draw: (p) => SecureTextField({ ...text, showLabel: "Show", ...p }), colors: ["container", "content", "border", "label", "message", "icon"], parts: ["field", "input", "label", "message", "icon"] },
  FieldIconButton: { name: "fieldIconButton", draw: (p) => FieldIconButton({ contentDescription: "Clear", onClick: none, pressed: true, ...p }, () => Text("x")), colors: ["container", "content"], parts: [] },
  Select: { name: "select", draw: (p) => Select({ ...text, value: "a", options, leadingIcon: () => Text("<"), ...p }), colors: [...FIELD_COLORS, "edge"], parts: ["field", "input", "label", "message", "icon", "arrow"] },
  Checkbox: { name: "checkbox", draw: (p) => Checkbox({ label: "Agree", checked: true, onCheckedChange: none, ...p }), colors: ["container", "selected", "selectedContent", "border", "label"], parts: ["box", "label"] },
  TriStateCheckbox: { name: "checkbox", draw: (p) => TriStateCheckbox({ label: "All", state: "indeterminate", onClick: none, ...p }), colors: ["container", "selected", "selectedContent", "border", "label"], parts: ["box", "label"] },
  Switch: { name: "switch", draw: (p) => { Switch({ label: "Sound", checked: true, onCheckedChange: none, ...p }); }, colors: ["selected", "border", "thumb", "edge", "label"], parts: ["track", "thumb", "label"] },
  RadioGroup: { name: "radioGroup", draw: (p) => RadioGroup({ label: "Fruit", value: "a", onValueChange: none, options: [options[0]], name: "fruit", ...p }), colors: ["container", "selected", "selectedContent", "border", "label"], parts: ["label", "options", "option", "box"] },
  Slider: { name: "slider", draw: (p) => Slider({ label: "Rain", value: 40, onValueChange: none, marks: [50], ...p }), ...SLIDER, without: ["contentPadding"] },
  VerticalSlider: { name: "slider", draw: (p) => VerticalSlider({ label: "Rain", value: 40, onValueChange: none, marks: [50], ...p }), ...SLIDER, without: ["contentPadding"] },
  RangeSlider: { name: "rangeSlider", draw: (p) => RangeSlider({ label: "Price", startLabel: "From", endLabel: "To", value: { start: 1, end: 5 }, onValueChange: none, marks: [3], ...p }), ...SLIDER, without: ["contentPadding"] },
  Autocomplete: { name: "autocomplete", draw: (p) => Autocomplete({ ...text, options: ["Ada"], onSelect: none, prefix: "in", accepts: "listed", ...p }), colors: FIELD_COLORS, parts: ["field", "input", "label", "message", "prefix", "icon", "arrow"] },
  "Autocomplete that only opens": { name: "autocomplete", draw: (p) => Autocomplete({ ...text, options: ["Ada"], onSelect: none, accepts: "select", ...p }), colors: [...FIELD_COLORS, "edge"], parts: ["field", "input", "label", "message", "icon", "arrow"] },
  SearchBar: { name: "searchBar", draw: (p) => SearchBar({ ...search, ...p }, () => Text("Recent")), colors: ["container", "content", "border", "icon"], parts: ["field", "input", "icon", "panel"] },
  SearchSuggestion: { name: "searchSuggestion", draw: (p) => SearchBar(search, () => SearchSuggestionList({ label: "Found" }, () => SearchSuggestion({ onClick: none, ...p }, () => Text("tea")))), colors: ["content"], parts: [] },
  HighlightedText: { name: "highlightedText", draw: (p) => HighlightedText("West Java", { query: "java", ...p }), colors: ["content", "match"], parts: ["match"], without: ["shape", "contentPadding"] },
};
/** Colors that nobody else uses, so they are found again. */
const colorAt = (i: number) => `rgb(${i + 1} 2 3)`;
const all = Object.entries(CASES);

describe.each(all)("the look of %s", (_, { name, draw, colors, parts, without = [] }) => {
  const changes = (): Look => ({
    ...(!without.includes("shape") && { shape: 3 }), ...(!without.includes("contentPadding") && { contentPadding: 5 }), textStyle: { fontSize: "21px" },
    colors: Object.fromEntries(colors.map((color, i) => [color, colorAt(i)])),
  });
  const expectChanges = (css: string) => {
    if (!without.includes("shape")) expect(css).toMatch(/border-radius:3px|max\(0px, 3px - 3px\)/);
    if (!without.includes("contentPadding")) expect(css).toMatch(/padding(-top|-inline-start)?:(5px|calc\(5px)/);
    expect(css).toContain("font-size:21px");
    colors.forEach((color, i) => expect(css, color).toContain(colorAt(i)));
  };

  it("can be changed, on the component and in a theme around it", () => {
    expectChanges(rulesOf(() => draw(changes())).join(""));
    expectChanges(rulesOf(() => ComposeUiTheme({ components: { [name]: changes() } }, () => draw({}))).join(""));
  });

  it("listens to the component before the theme", () => {
    const css = rulesOf(() => ComposeUiTheme({ components: { [name]: { colors: { [colors[0]]: "rgb(9 9 9)" }, textStyle: { fontSize: "33px" } } } },
      () => draw({ colors: { [colors[0]]: "rgb(8 8 8)" } }))).join("");
    expect(css).toContain("rgb(8 8 8)");
    expect(css).not.toContain("rgb(9 9 9)");
    expect(css).toContain("font-size:33px");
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
      // Whatever is said about these in a state would win over what was given.
      const inStates = mine.filter((rule) => !rule.startsWith("@layer k.base") && /[{;](background|color|border-color|border):/.test(rule));
      expect(inStates, part).toEqual([]);
      expect(mine.filter((rule) => /\{background:/.test(rule)).length, part).toBe(1);
    }
  });

  it("puts the modifier on one element, and that is the outermost one", () => {
    const box = show(() => draw({ modifier: Modifier.attr("data-outer", "").alpha(0.25) }));
    const own = box.querySelectorAll("[data-outer]");
    expect(own.length).toBe(1);
    if (name !== "searchSuggestion") expect(box.firstElementChild).toBe(own[0]);
  });

  it("keeps its names, roles, and elements", () => {
    // `mark` and `icon` may be there or not; everything else about the page is the same.
    const plain = (content: () => void) => renderToString(content).html.replace(/ (class|style)="[^"]*"/g, "");
    expect(plain(() => draw({ ...changes(), parts: Object.fromEntries(parts.map((part) => [part, Modifier.padding(1)])) }))).toBe(plain(() => draw({})));
  });

  it("takes every color from the theme", () => {
    const fixed = rulesOf(() => draw({})).map((rule) => rule.replace(/url\("[^"]*"\)/g, "")).filter((rule) => /#[\da-f]{3,8}\b|\b(rgba?|hsla?|white|black|gray|red|orange)\b[^-]/i.test(rule.replace(/^@layer k\.\w+/, "")));
    expect(fixed.filter((rule) => !rule.includes("forced-colors"))).toEqual([]);
  });
});

describe("fields", () => {
  const cssOf = (content: () => void) => rulesOf(content).join("");

  it("stay marked as wrong when their border is another one", () => {
    const css = cssOf(() => TextField({ ...text, error: "No", colors: { border: "teal" } }));
    expect(css).toContain("border:1px solid var(--ui-colors-error)");
    expect(css).not.toContain("teal");
    expect(cssOf(() => TextField({ ...text, error: "No", colors: { error: "crimson" } }))).toContain("border:1px solid crimson");
  });

  it("have a line around them, or a quiet one below in toolbars", () => {
    expect(cssOf(() => TextField(text))).toContain("border:1px solid var(--ui-colors-controlOutline)");
    const filled = cssOf(() => TextField({ ...text, variant: "filled" }));
    expect(filled).toContain("background:var(--ui-colors-tray)");
    expect(filled).toContain("inset 0 -1px 0 var(--ui-colors-controlOutline)");
  });

  it("are a key when they open something, and a well when they take something in", () => {
    const side = "--key-up";
    expect(cssOf(() => Select({ ...text, options }))).toContain(side);
    expect(cssOf(() => Autocomplete({ ...text, options: [], onSelect: none, accepts: "select" }))).toContain(side);
    expect(cssOf(() => Autocomplete({ ...text, options: [], onSelect: none }))).not.toContain(side);
    expect(cssOf(() => TextField(text))).not.toContain(side);
  });

  it("lie flat while they take nothing in", () => {
    for (const p of [{ enabled: false }, { readOnly: true }]) expect(cssOf(() => TextField({ ...text, ...p }))).toContain("box-shadow:none");
  });

  it("give their box to people who draw a field themselves", () => {
    expect(TextFieldDefaults.modifier("outlined", { isInvalid: true }).equals(TextFieldDefaults.modifier("outlined"))).toBe(false);
  });

  it("a list for an Autocomplete can be reached too", () => {
    const box = show(() => Autocomplete({
      ...text, value: "", options: ["Ada"], isSelected: () => true, onSelect: none,
      parts: { list: Modifier.id("list"), option: Modifier.attr("data-own", "option"), check: Modifier.attr("data-own", "check") },
    }));
    box.querySelector("input")!.click();
    flushSync();
    expect([box.querySelector("#list")?.getAttribute("popover"), box.querySelector("[data-own=option]")?.getAttribute("role"), box.querySelector("[data-own=check]")?.localName])
      .toEqual(["manual", "option", "svg"]);
  });
});

describe("choices and sliders", () => {
  it("send their value with a form", () => {
    const form = document.createElement("form");
    app = renderComposable(form, () => {
      Switch({ label: "Sound", checked: true, onCheckedChange: none, name: "sound", value: "yes" });
      Switch({ label: "Light", checked: false, onCheckedChange: none, name: "light" });
      RadioGroup({ label: "Fruit", value: "b", onValueChange: none, options, name: "fruit" });
      Slider({ label: "Rain", value: 40, onValueChange: none, name: "rain" });
      RangeSlider({ label: "Price", startLabel: "a", endLabel: "b", value: { start: 1, end: 5 }, onValueChange: none, startName: "from", endName: "to" });
    });
    expect([...new FormData(form)].map(([key, value]) => `${key}=${String(value)}`).join("&")).toBe("sound=yes&fruit=b&rain=40&from=1&to=5");
  });

  it("a switch that is off has the color of its track", () => {
    const css = rulesOf(() => Switch({ label: "Sound", checked: false, onCheckedChange: none, colors: { track: "teal", selected: "navy" } })).join("");
    expect(css).toContain("background:teal");
    expect(css).not.toContain("navy");
  });

  it("the thumb goes down while it is dragged", () => {
    const value = mutableStateOf(40);
    const box = show(() => Slider({ label: "Rain", value: value.value, onValueChange: (v) => (value.value = v), parts: { thumb: Modifier.id("thumb") } }));
    const track = box.querySelector("[data-k-slider]")!;
    const before = box.querySelector("#thumb")!.className;
    track.dispatchEvent(new PointerEvent("pointerdown", { isPrimary: true, pointerId: 1, button: 0, bubbles: true }));
    flushSync();
    expect(box.querySelector("#thumb")!.className).not.toBe(before);
    track.dispatchEvent(new PointerEvent("pointerup", { isPrimary: true, pointerId: 1, button: 0, bubbles: true }));
    flushSync();
    expect(box.querySelector("#thumb")!.className).toBe(before);
  });
});
