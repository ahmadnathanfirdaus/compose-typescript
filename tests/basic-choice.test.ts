import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  Accordion, BasicAccordion, BasicButton, BasicCheckbox, BasicDisclosure, BasicRadio, BasicRadioGroup, BasicRangeSlider, BasicSelect, BasicSlider,
  BasicSwitch, BasicTab, BasicTabList, BasicTabPanel, BasicTabs, BasicToggleButton, BasicTriStateCheckbox, Button, Checkbox, Element as Tag, IconButton,
  IconToggleButton, Modifier, RadioGroup, RangeSlider, Select, Slider, Switch, Tabs, Text, ToggleButton, TriStateCheckbox, VerticalSlider,
  flushSync, key, mutableStateOf, renderToString, touchTarget, type Content, type SliderMark,
} from "../src/index.ts";
import {
  behavesLikeButton, behavesLikeCheckbox, behavesLikeDisclosure, behavesLikeRadioGroup, behavesLikeRangeSlider, behavesLikeSelect, behavesLikeSlider,
  behavesLikeSwitch, behavesLikeTabs, behavesLikeToggleButton, behavesLikeTriState, pointer, press, screen,
} from "./basic-choice-behavior.ts";

const none = () => {};
const say = (text: string) => () => Tag("span", { text });
const knob = () => Tag("i");

behavesLikeButton("Button", ({ text, ...p }) => Button(p, say(text)));
behavesLikeButton("IconButton", ({ text, ...p }) => IconButton({ ...p, contentDescription: text }, none));
behavesLikeButton("BasicButton", ({ text, ...p }) => BasicButton(p, say(text)));
behavesLikeToggleButton("ToggleButton", ({ label, ...p }) => ToggleButton(p, say(label)));
behavesLikeToggleButton("IconToggleButton", ({ label, ...p }) => IconToggleButton({ ...p, contentDescription: label }, none));
behavesLikeToggleButton("BasicToggleButton", ({ label, ...p }) => BasicToggleButton(p, say(label)));

behavesLikeCheckbox("Checkbox", (p) => Checkbox(p));
behavesLikeCheckbox("BasicCheckbox", ({ label, ...p }) => BasicCheckbox({ ...p, contentDescription: label }));
behavesLikeCheckbox("BasicCheckbox with content", ({ label, ...p }) => BasicCheckbox(p, say(label)));
behavesLikeTriState("TriStateCheckbox", (p) => TriStateCheckbox(p));
behavesLikeTriState("BasicTriStateCheckbox", ({ label, ...p }) => BasicTriStateCheckbox({ ...p, contentDescription: label }));
behavesLikeTriState("BasicTriStateCheckbox with content", ({ label, ...p }) => BasicTriStateCheckbox(p, say(label)));
behavesLikeSwitch("Switch", (p) => Switch(p));
behavesLikeSwitch("BasicSwitch", ({ label, ...p }) => BasicSwitch({ ...p, contentDescription: label }));
behavesLikeSwitch("BasicSwitch with content", ({ label, ...p }) => BasicSwitch(p, say(label)));

behavesLikeRadioGroup("RadioGroup", (p) => RadioGroup(p));
behavesLikeRadioGroup("BasicRadioGroup", ({ options, ...p }) =>
  BasicRadioGroup(p, () => { for (const o of options) key(o.value, () => BasicRadio({ value: o.value, contentDescription: o.label })); }));
behavesLikeRadioGroup("BasicRadioGroup with content", ({ options, ...p }) =>
  BasicRadioGroup(p, () => { for (const o of options) key(o.value, () => BasicRadio({ value: o.value }, say(o.label))); }));
behavesLikeSelect("Select", (p) => Select(p));
behavesLikeSelect("BasicSelect", ({ label, ...p }) => BasicSelect({ ...p, contentDescription: label }));
behavesLikeSelect("BasicSelect with content", (p) => BasicSelect({ ...p, contentDescription: p.label }, ({ label }) => Tag("b", { text: label })));

behavesLikeSlider("Slider", (p) => Slider(p));
behavesLikeSlider("BasicSlider", ({ label, valueText, ...p }) => BasicSlider({ ...p, contentDescription: label, valueText: () => valueText ?? "" }));
behavesLikeSlider("BasicSlider with parts", ({ label, valueText, ...p }) => BasicSlider({ ...p, contentDescription: label, valueText: () => valueText ?? "", thumb: knob }));
behavesLikeSlider("VerticalSlider", (p) => VerticalSlider(p), "vertical");
behavesLikeSlider("vertical BasicSlider", ({ label, valueText, ...p }) =>
  BasicSlider({ ...p, orientation: "vertical", contentDescription: label, valueText: () => valueText ?? "" }), "vertical");
behavesLikeSlider("vertical BasicSlider with parts", ({ label, valueText, ...p }) =>
  BasicSlider({ ...p, orientation: "vertical", contentDescription: label, valueText: () => valueText ?? "", thumb: knob }), "vertical");
behavesLikeRangeSlider("RangeSlider", (p) => RangeSlider(p));
behavesLikeRangeSlider("BasicRangeSlider", (p) => BasicRangeSlider({ ...p, thumb: knob }));

behavesLikeTabs("Tabs", (p, panel) => Tabs(p, panel));
const PlainTabs = ({ label, tabs, ...p }: Parameters<Parameters<typeof behavesLikeTabs>[1]>[0], panel: (id: string) => void) => BasicTabs(p, () => {
  BasicTabList({ label }, () => { for (const t of tabs) key(t.id, () => BasicTab({ id: t.id, enabled: t.enabled }, say(t.label))); });
  BasicTabPanel({}, panel);
});
behavesLikeTabs("BasicTabs", PlainTabs);
behavesLikeDisclosure("Accordion", (p, content) => Accordion(p, content));
behavesLikeDisclosure("BasicDisclosure", ({ title, initiallyOpen, group }, content) => BasicDisclosure({ header: say(title), initiallyExpanded: initiallyOpen, group }, content));

const { show, $, $$, takeOver } = screen();
const submitted = (form: HTMLFormElement) => [...new FormData(form)].map(([name, value]) => `${name}=${String(value)}`).join("&");

describe("BasicButton", () => {
  it("has a second action for a long press, Shift+Enter, and the context menu", () => {
    vi.useFakeTimers();
    const [click, long] = [vi.fn(), vi.fn()];
    const enabled = mutableStateOf(true);
    show(() => BasicButton({ onClick: click, onLongClick: long, onLongClickLabel: "Hold to delete", loading: !enabled.value }, say("Open")));
    const button = $("button");
    expect([button.getAttribute("aria-description"), button.getAttribute("aria-keyshortcuts")]).toEqual(["Hold to delete", "Shift+Enter"]);
    pointer(button, "down");
    vi.advanceTimersByTime(600);
    pointer(button, "up");
    button.click();
    expect([long.mock.calls.length, click.mock.calls.length]).toEqual([1, 0]);
    vi.advanceTimersByTime(100);
    expect([press(button, "Enter").defaultPrevented, press(button, "Enter", { shiftKey: true }).defaultPrevented]).toEqual([false, true]);
    button.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(long).toHaveBeenCalledTimes(3);
    enabled.value = false;
    flushSync();
    press(button, "Enter", { shiftKey: true });
    expect(long).toHaveBeenCalledTimes(3);
  });
  it("tells its content about its state", () => {
    const { html } = renderToString(() => BasicToggleButton({ checked: true, onCheckedChange: none, loading: true, enabled: false }, (state) => Tag("b", { text: JSON.stringify(state) })));
    expect(html).toContain("{&quot;isEnabled&quot;:false,&quot;isLoading&quot;:true,&quot;isChecked&quot;:true}");
  });
});

describe("choices with content", () => {
  it("draw their state, and a click anywhere on them changes it", () => {
    const on = mutableStateOf(false);
    show(() => BasicSwitch({ checked: on.value, onCheckedChange: (v) => (on.value = v), modifier: Modifier.id("outer"), inputModifier: Modifier.id("inner") },
      ({ isChecked, isEnabled }) => Tag("b", { text: `${isChecked} ${isEnabled}` })));
    expect([$("label").id, $("input").id]).toEqual(["outer", "inner"]);
    $("b").click();
    flushSync();
    expect([on.value, $("b").textContent]).toEqual([true, "true true"]);
  });
  it("are one element without content", () => {
    for (const App of [() => BasicCheckbox({ checked: true, onCheckedChange: none, modifier: Modifier.id("x"), inputModifier: Modifier.attr("data-in", "") })]) {
      expect(renderToString(App).html).toBe('<input id="x" data-in="" type="checkbox" checked>');
    }
    expect(renderToString(() => BasicSwitch({ checked: false, onCheckedChange: none })).html).toBe('<input switch type="checkbox" role="switch">');
  });
  it("send their value with a form", () => {
    show(() => Tag("form", {}, () => {
      BasicCheckbox({ checked: true, onCheckedChange: none, name: "agree", value: "yes" }, none);
      BasicSwitch({ checked: false, onCheckedChange: none, name: "sound" }, none);
      BasicRadioGroup({ value: "b", onValueChange: none, name: "size" }, () => { for (const v of ["a", "b"]) key(v, () => BasicRadio({ value: v }, none)); });
      BasicSelect({ value: "y", onValueChange: none, name: "color", options: [{ value: "x", label: "X" }, { label: "More", options: [{ value: "y", label: "Y" }] }] }, none);
      BasicSlider({ value: 30, onValueChange: none, name: "volume", thumb: knob });
      BasicRangeSlider({ value: { start: 1, end: 5 }, onValueChange: none, startLabel: "a", endLabel: "b", startName: "from", endName: "to", thumb: knob });
    }));
    expect(submitted($<HTMLFormElement>("form"))).toBe("agree=yes&size=b&color=y&volume=30&from=1&to=5");
  });
  it("leave Modifier.ref() to the app", () => {
    const refs = [{ current: null }, { current: null }, { current: null }] as { current: HTMLElement | null }[];
    show(() => {
      BasicCheckbox({ checked: true, onCheckedChange: none, modifier: Modifier.ref(refs[0]) });
      BasicTriStateCheckbox({ state: "on", onClick: none, inputModifier: Modifier.ref(refs[1]) }, none);
      BasicSelect({ value: "", onValueChange: none, options: [], modifier: Modifier.ref(refs[2]) });
    });
    expect(refs.map((r) => r.current?.localName)).toEqual(["input", "input", "select"]);
  });
  it("a radio button knows when its group is off, and needs one", () => {
    const { html } = renderToString(() => BasicRadioGroup({ value: "a", onValueChange: none, enabled: false }, () => BasicRadio({ value: "a" }, (state) => Tag("b", { text: Object.values(state).join() }))));
    expect(html).toContain("<b>true,false</b>");
    expect(() => show(() => BasicRadio({ value: "a" }))).toThrow(/BasicRadioGroup/);
  });
  it("a select shows the chosen text to the eye only, and knows groups", () => {
    const value = mutableStateOf("");
    const options = [{ value: "a", label: "Apple" }, { label: "Tropical", enabled: false, options: [{ value: "m", label: "Mango" }] }];
    show(() => BasicSelect({ value: value.value, onValueChange: (v) => (value.value = v), options, placeholder: "Choose" }, ({ label, selected }) => Tag("b", { text: `${label}/${selected?.value}` })));
    expect([$("b").textContent, $("b").parentElement!.getAttribute("aria-hidden")]).toEqual(["Choose/undefined", "true"]);
    expect([$("optgroup").getAttribute("label"), $("optgroup").hasAttribute("disabled")]).toEqual(["Tropical", true]);
    value.value = "m";
    flushSync();
    expect($("b").textContent).toBe("Mango/m");
  });
});

describe("a drawn slider", () => {
  it("tells where everything goes, with one mark per step", () => {
    const marks: SliderMark[] = [];
    show(() => BasicSlider({
      value: 6, onValueChange: none, min: 2, max: 10, step: 2, track: none, fill: none, mark: (m) => void marks.push(m),
      thumb: (state) => Tag("b", { text: JSON.stringify(state) }),
    }));
    expect(marks.map((m) => [m.value, m.fraction, m.isInside])).toEqual([[2, 0, true], [4, 0.25, true], [6, 0.5, true], [8, 0.75, false], [10, 1, false]]);
    const slider = $("[data-k-slider]");
    expect([slider.style.getPropertyValue("--k-slider-end"), slider.style.getPropertyValue("--k-slider-thumb")]).toEqual(["0.5", "20px"]);
    expect(JSON.parse($("b").textContent!)).toMatchObject({ value: 6, fraction: 0.5, isDragging: false, isEnabled: true });
    expect($$("[data-k-part]").every((x) => x.getAttribute("aria-hidden") === "true")).toBe(true);
  });
  it("goes up when it is vertical, and tells when it is dragged", () => {
    const value = mutableStateOf(0);
    const finished = vi.fn();
    show(() => BasicSlider({
      value: value.value, onValueChange: (v) => (value.value = v), onValueChangeFinished: finished, orientation: "vertical", thumb: ({ isDragging }) => Tag("b", { text: String(isDragging) }),
    }));
    const slider = $("[data-k-slider]");
    Object.defineProperty(slider, "offsetHeight", { value: 120 });
    slider.getBoundingClientRect = () => ({ left: 0, top: 0, width: 44, height: 120 }) as DOMRect;
    pointer(slider, "down", { y: 40 });
    flushSync();
    expect([value.value, $("b").textContent, document.activeElement === $("input")]).toEqual([70, "true", true]);
    pointer(slider, "up", { y: 40 });
    flushSync();
    expect([$("b").textContent, finished.mock.calls]).toEqual(["false", [[70]]]);
  });
});

describe("BasicTabs", () => {
  const tab = mutableStateOf("a");
  const start = (keep: "never" | "visited" | "always", activation?: "manual") => {
    tab.value = "a";
    show(() => BasicTabs({ selected: tab.value, onSelect: (id) => (tab.value = id), activation, orientation: "vertical" }, () => {
      BasicTabList({ label: "T" }, () => { for (const id of ["a", "b", "c"]) key(id, () => BasicTab({ id }, say(id))); });
      for (const id of ["a", "b", "c"]) key(id, () => BasicTabPanel({ id, keep }, () => Tag("input", { attrs: { name: id } })));
    }));
  };
  const panels = () => $$("[role=tabpanel]").map((x) => x.querySelector("input")!.name + (x.hidden ? " hidden" : ""));
  const open = (id: string) => {
    tab.value = id;
    flushSync();
  };
  it("make panels when they are needed, and keep them when asked", () => {
    start("never");
    open("c");
    expect(panels()).toEqual(["c"]);
  });
  it("keep a panel once it has been seen", () => {
    start("visited");
    const first = $("input");
    first.value = "typed";
    open("c");
    expect(panels()).toEqual(["a hidden", "c"]);
    open("a");
    expect([$("input") === first, first.value, panels()]).toEqual([true, "typed", ["a", "c hidden"]]);
  });
  it("can make all panels from the start", () => {
    start("always");
    expect(panels()).toEqual(["a", "b hidden", "c hidden"]);
  });
  it("wait for Enter when activation is manual, and go up and down when vertical", () => {
    start("never", "manual");
    $("[role=tab]").focus();
    press(document.activeElement!, "ArrowRight");
    press(document.activeElement!, "ArrowDown");
    flushSync();
    expect([tab.value, document.activeElement!.textContent, $("[role=tablist]").getAttribute("aria-orientation")]).toEqual(["a", "b", "vertical"]);
  });
});

describe("BasicDisclosure", () => {
  const toggle = (open: boolean, at = 0) => {
    const details = $$<HTMLDetailsElement>("details")[at];
    details.open = open;
    details.dispatchEvent(new Event("toggle"));
    flushSync();
    return details;
  };
  it("tells its header whether it is open", () => {
    show(() => BasicDisclosure({ header: ({ isExpanded }) => Tag("b", { text: String(isExpanded) }) }, none));
    toggle(true);
    expect($("b").textContent).toBe("true");
  });
  it("follows state, and stays closed when the app says no", () => {
    const [expanded, change] = [mutableStateOf(false), vi.fn()];
    show(() => BasicDisclosure({ header: none, expanded: expanded.value, onExpandedChange: change }, none));
    expect([toggle(true).open, change.mock.calls]).toEqual([false, [[true]]]);
    expanded.value = true;
    flushSync();
    expect($<HTMLDetailsElement>("details").open).toBe(true);
  });
  it("cannot be opened when it is off", () => {
    show(() => BasicDisclosure({ header: none, enabled: false }, none));
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    $("summary").dispatchEvent(click);
    expect([click.defaultPrevented, $("summary").getAttribute("aria-disabled")]).toEqual([true, "true"]);
  });
  it("in a BasicAccordion, one is open at a time and the arrow keys move between the headers", () => {
    show(() => BasicAccordion({}, () => { for (const id of ["a", "b"]) key(id, () => BasicDisclosure({ header: say(id) }, none)); }));
    expect(new Set($$("details").map((x) => x.getAttribute("name"))).size).toBe(1);
    $("summary").focus();
    press(document.activeElement!, "ArrowUp");
    expect(document.activeElement).toBe($$("summary")[1]);
    show(() => BasicAccordion({ allowMultiple: true }, () => BasicDisclosure({ header: none }, none)));
  });
});

const EVERYTHING: Record<string, Content> = {
  button: () => BasicButton({ loading: true, loadingLabel: "x", onLongClick: none }, none),
  toggle: () => BasicToggleButton({ checked: true, onCheckedChange: none }, none),
  checkbox: () => { BasicCheckbox({ checked: true, onCheckedChange: none }); BasicCheckbox({ checked: true, onCheckedChange: none }, none); },
  triState: () => BasicTriStateCheckbox({ state: "indeterminate", onClick: none }, none),
  switch: () => { BasicSwitch({ checked: true, onCheckedChange: none }); BasicSwitch({ checked: true, onCheckedChange: none }, none); },
  radio: () => BasicRadioGroup({ value: "a", onValueChange: none }, () => { BasicRadio({ value: "a" }); BasicRadio({ value: "b" }, none); }),
  select: () => { const p = { value: "a", onValueChange: none, options: [{ value: "a", label: "A" }] }; BasicSelect(p); BasicSelect(p, none); },
  slider: () => { for (const orientation of ["horizontal", "vertical"] as const) key(orientation, () => { BasicSlider({ value: 1, onValueChange: none, orientation }); BasicSlider({ value: 1, onValueChange: none, orientation, step: 50, track: none, fill: none, thumb: knob, mark: none }); }); },
  range: () => BasicRangeSlider({ value: { start: 1, end: 2 }, onValueChange: none, startLabel: "a", endLabel: "b", track: none, fill: none, thumb: knob }),
  tabs: () => PlainTabs({ label: "T", tabs: [{ id: "a", label: "A" }], selected: "a", onSelect: none }, none),
  disclosure: () => BasicAccordion({}, () => BasicDisclosure({ header: none, initiallyExpanded: true }, none)),
  touch: () => Tag("div", { modifier: touchTarget() }),
};

describe("every Basic choice", () => {
  it.each(Object.entries(EVERYTHING))("%s is taken over from exported HTML without changes", (_, App) => {
    const { before, after } = takeOver(App);
    expect(after).toBe(before);
  });

  const LOOK = /^(color|background.*|border.*|box-shadow|padding.*|margin.*|font.*|line-height|letter-spacing|text-(?!align).*|gap|opacity|transition.*|animation.*|outline.*|fill|stroke)$/;
  /** Taking something away is no look, and neither is putting a handle in the middle of its place. */
  const NOTHING = /^(0|none|transparent|inherit|auto|calc\(var\(--k-slider-thumb\)\/-2\))$/;
  // The ring of the focus is the one of the base CSS, only moved. The options of a drawn select get back the colors of the browser.
  const ALLOWED = ["outline:2px solid var(--k-primary,Highlight)", "outline-offset:2px", "color:CanvasText", "background:Canvas"];
  it.each(Object.entries(EVERYTHING))("%s has no look", (_, App) => {
    const base = renderToString(none).css;
    const { css } = renderToString(App);
    expect(css.startsWith(base)).toBe(true);
    // With forced colors every color is one that the person chose.
    const own = css.slice(base.length).replace(/@media \(forced-colors:active\)\{(?:[^{}]*\{[^{}]*\})*\}/g, "");
    const declarations = [...own.matchAll(/\{([^{}]*)\}/g)].flatMap(([, body]) => body.split(";")).filter(Boolean);
    const look = declarations.filter((d) => {
      const at = d.indexOf(":");
      return LOOK.test(d.slice(0, at)) && !NOTHING.test(d.slice(at + 1)) && !ALLOWED.includes(d);
    });
    expect(look).toEqual([]);
  });

  it("needs nothing of the styled components", () => {
    const folder = "src/basic/choice";
    for (const file of readdirSync(folder)) {
      const imports = [...readFileSync(`${folder}/${file}`, "utf8").matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
      expect(imports.filter((x) => x.includes("/ui/") && !/\/ui\/(element\.ts|layout\/)/.test(x)), file).toEqual([]);
    }
  });
});

it("Text can name a choice", () => {
  show(() => BasicCheckbox({ checked: false, onCheckedChange: none }, () => Text("Agree")));
  expect($("input").labels![0].textContent).toBe("Agree");
});
