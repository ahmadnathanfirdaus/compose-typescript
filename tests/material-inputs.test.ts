import { afterEach, describe, expect, it, vi } from "vitest";
import { Element, flushSync, Form, mutableStateOf, rememberFormState, Rules, type SliderRange } from "../src/framework.ts";
import {
  Autocomplete, Checkbox, FormControlLabel, FormGroup, FormHelperText, FormLabel, MaterialTheme, NumberField, Radio, RadioGroup, Rating, Select, Slider, SvgIcon, Switch, TextField, ToggleButton, ToggleButtonGroup,
  TransferList, Typography, type AutocompleteOption,
} from "../src/material/index.ts";
import { checkLook, disposeAll, render, rulesOf, show, stylesOf } from "./material-looks.ts";

afterEach(() => { disposeAll(); vi.useRealTimers(); });
const none = () => {};
const check = { checked: true, onCheckedChange: none };
const text = { label: "Name", value: "", onValueChange: none };
const icon = () => SvgIcon("M1 1z");
const SIZES = [{ value: "s", label: "Small" }, { value: "l", label: "Large" }, { value: "x", label: "Extra", enabled: false }];
const MESSAGE = ["helperText"];
const FIELD = ["label", "field", "input"];
const LINES = ["content", "border", "focused", "icon"];

checkLook("Checkbox", { name: "checkbox", draw: (p) => Checkbox({ label: "Agree", ...check, ...p }), colors: ["checked", "label"], parts: ["control", "input", "icon", "label"] });
checkLook("Checkbox that is off", { name: "checkbox", draw: (p) => Checkbox({ contentDescription: "Agree", ...check, checked: false, helperText: "Help", ...p }), colors: ["unchecked", "helperText"], parts: ["control", "input", "icon", "helperText"], without: ["textStyle"] });
checkLook("Checkbox that is wrong", { name: "checkbox", draw: (p) => Checkbox({ label: "Agree", ...check, error: "Agree first", ...p }), colors: ["error"], parts: MESSAGE });
checkLook("Radio", { name: "radio", draw: (p) => RadioGroup({ value: "s", onValueChange: none, contentDescription: "Size", modifier: p.modifier as never }, () => Radio({ value: "s", label: "Small", ...p, modifier: undefined })), colors: ["checked", "label"], parts: ["control", "input", "icon", "label"] });
checkLook("RadioGroup", { name: "radioGroup", draw: (p) => RadioGroup({ label: "Size", value: "s", onValueChange: none, helperText: "Help", ...p }, () => Radio({ value: "s", label: "Small" })), colors: ["label", "helperText"], parts: ["label", "options", "helperText"] });
checkLook("Switch", { name: "switch", draw: (p) => Switch({ label: "News", ...check, ...p }), colors: ["checked", "label"], parts: ["control", "input", "thumb", "track", "label"] });
checkLook("Switch that is off", { name: "switch", draw: (p) => Switch({ contentDescription: "News", ...check, checked: false, ...p }), colors: ["thumb", "track"], parts: ["thumb", "track"], without: ["textStyle"] });
checkLook("FormControlLabel", { name: "formControlLabel", draw: (p) => FormControlLabel({ label: "Agree", ...p }, none), colors: ["content"], parts: ["label"] });
checkLook("FormGroup", { name: "formGroup", draw: (p) => FormGroup({ label: "Toppings", error: "Choose one", ...p }, none), colors: ["error"], parts: ["label", "options", "helperText"] });
checkLook("FormLabel", { name: "formLabel", draw: (p) => FormLabel("Name", p), colors: ["content"] });
checkLook("FormHelperText", { name: "formHelperText", draw: (p) => FormHelperText("Help", p), colors: ["content"] });
checkLook("Slider", { name: "slider", draw: (p) => Slider({ label: "Volume", value: 20, onValueChange: none, marks: [{ value: 0, label: "0" }], valueLabelDisplay: "on", helperText: "Help", ...p }), colors: ["track", "rail", "thumb", "valueLabel", "label", "helperText"], parts: ["label", "slider", "rail", "track", "thumb", "mark", "markLabel", "valueLabel", "helperText"], without: ["contentPadding"] });
checkLook("Rating", { name: "rating", draw: (p) => Rating({ label: "Food", value: 2, onValueChange: none, helperText: "Help", ...p }), colors: ["filled", "empty", "label", "helperText"], parts: ["icon", "label", "helperText"], without: ["shape", "contentPadding"] });
for (const variant of ["outlined", "filled", "standard"] as const) {
  checkLook(`TextField, ${variant}`, { name: "textField", draw: (p) => TextField({ ...text, variant, startAdornment: icon, endAdornment: "kg", helperText: "Help", ...p }), colors: [...LINES, "container", "label", "helperText"], parts: [...FIELD, "startAdornment", "endAdornment", "helperText", ...(variant === "outlined" ? ["outline"] : [])] });
}
checkLook("TextField that is wrong", { name: "textField", draw: (p) => TextField({ ...text, multiline: true, error: "Name?", ...p }), colors: ["error"], parts: [...FIELD, ...MESSAGE] });
checkLook("Select", { name: "select", draw: (p) => Select({ label: "Size", value: "s", onValueChange: none, options: SIZES, ...p }), colors: [...LINES, "container", "label"], parts: [...FIELD, "arrow"] });
checkLook("Select of the browser", { name: "select", draw: (p) => Select({ label: "Size", value: "s", onValueChange: none, options: SIZES, native: true, ...p }), colors: [...LINES, "container", "label"], parts: [...FIELD, "arrow"] });
checkLook("Autocomplete", { name: "autocomplete", draw: (p) => Autocomplete({ label: "Names", multiple: true, value: ["Ana"], onValueChange: none, options: ["Ana"], ...p }), colors: ["content", "border", "focused", "container", "label"], parts: [...FIELD, "chip", "clear", "arrow"] });
checkLook("NumberField", { name: "numberField", draw: (p) => NumberField({ label: "Guests", value: 2, onValueChange: none, ...p }), colors: [...LINES, "container", "label"], parts: [...FIELD, "outline", "increase", "decrease"] });
checkLook("NumberField with buttons at the sides", { name: "numberField", draw: (p) => NumberField({ label: "Guests", value: 2, onValueChange: none, buttons: "sides", helperText: "Help", ...p }), colors: ["container", "content", "border", "focused", "label", "helperText"], parts: [...FIELD, "increase", "decrease", "helperText"] });
checkLook("ToggleButton", { name: "toggleButton", draw: (p) => ToggleButton({ checked: false, onCheckedChange: none, ...p }, () => Typography("Bold")), colors: ["container", "content", "border"] });
checkLook("ToggleButton that is on", { name: "toggleButton", draw: (p) => ToggleButton({ checked: true, onCheckedChange: none, ...p }, () => Typography("Bold")), colors: ["selected", "border"] });
checkLook("ToggleButtonGroup", { name: "toggleButtonGroup", draw: (p) => ToggleButtonGroup({ contentDescription: "Format", value: ["b"], onValueChange: none, ...p }, () => ToggleButton({ value: "b" }, () => Typography("Bold"))), colors: ["selected", "border"] });
checkLook("TransferList", { name: "transferList", draw: (p) => TransferList({ options: [{ id: 1, label: "One" }, { id: 2, label: "Two" }], value: [2], onValueChange: none, labels: { available: "All", chosen: "Mine" }, helperText: "Help", showSelectAll: true, ...p }), colors: ["container", "content", "helperText"], parts: ["list", "header", "option", "button", "helperText"] });

/** The element, after something was done to it. */
const settle = () => flushSync();
const press = (el: Element, key: string, init: KeyboardEventInit = {}) => { const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }); el.dispatchEvent(e); settle(); return e; };
const click = (el: Element) => { (el as HTMLElement).click(); settle(); };
const type = (input: HTMLInputElement, value: string) => { input.focus(); input.value = value; input.dispatchEvent(new Event("input", { bubbles: true })); settle(); };
const wait = async (ms = 0) => { await new Promise((done) => setTimeout(done, ms)); settle(); };

describe("Checkbox, Radio, and Switch", () => {
  it("are native inputs with a name, and a press on the label counts", () => {
    const [agreed, news, size] = [mutableStateOf(false), mutableStateOf(false), mutableStateOf("s")];
    const box = show(() => {
      Checkbox({ label: "Agree", checked: agreed.value, onCheckedChange: (x) => { agreed.value = x; }, name: "agreed", value: "yes", required: true });
      Switch({ contentDescription: "News", checked: news.value, onCheckedChange: (x) => { news.value = x; } });
      RadioGroup({ label: "Size", value: size.value, onValueChange: (x) => { size.value = x; }, name: "size" }, () => { Radio({ value: "s", label: "Small" }); Radio({ value: "l", label: "Large" }); });
    });
    const checkbox = box.querySelector<HTMLInputElement>("[name=agreed]")!;
    expect([checkbox.type, checkbox.value, checkbox.required, checkbox.closest("label")!.textContent]).toEqual(["checkbox", "yes", true, "Agree\u2009*"]);
    expect(box.querySelector("label label")).toBeNull();
    click(checkbox.closest("label")!);
    const toggle = box.querySelector("[role=switch]")!;
    expect(toggle.getAttribute("aria-label")).toBe("News");
    click(toggle);
    click(box.querySelector("input[value=l]")!);
    expect([agreed.value, news.value, size.value]).toEqual([true, true, "l"]);
    expect(box.querySelector("fieldset")!.firstElementChild!.tagName).toBe("LEGEND");
  });
  it("a checkbox can be neither on nor off, and stays the same element", () => {
    const [checked, partly] = [mutableStateOf(false), mutableStateOf(true)];
    const onCheckedChange = vi.fn((x: boolean) => { checked.value = x; partly.value = false; });
    const box = show(() => Checkbox({ contentDescription: "All", checked: checked.value, indeterminate: partly.value, onCheckedChange }));
    const input = box.querySelector("input")!;
    expect(input.indeterminate).toBe(true);
    click(input);
    expect([onCheckedChange.mock.calls, input.indeterminate, input.checked, box.querySelector("input") === input]).toEqual([[[true]], false, true, true]);
  });
  it("are switched off by what is around them", () => {
    const box = show(() => {
      FormGroup({ label: "Toppings", enabled: false }, () => Checkbox({ label: "Cheese", ...check }));
      RadioGroup({ label: "Size", value: "s", onValueChange: none, enabled: false }, () => Radio({ value: "s", label: "Small" }));
      FormControlLabel({ label: "News", enabled: false }, () => Switch({ ...check }));
    });
    expect([...box.querySelectorAll("input")].map((x) => x.disabled)).toEqual([true, true, true]);
    expect(box.querySelector("[data-m-ripple]")).toBeNull();
  });
  it("a Radio alone says what it needs", () => expect(() => render(() => Radio({ value: "a" }))).toThrow("inside a RadioGroup"));
});

describe("fields", () => {
  it("connect the label and the message, and say what is wrong", () => {
    const error = mutableStateOf<string | null>(null);
    const box = show(() => TextField({ ...text, helperText: "As in your passport", error: error.value, required: true }));
    const input = box.querySelector("input")!;
    const described = () => document.getElementById(input.getAttribute("aria-describedby")!)!.textContent;
    expect([box.querySelector("label")!.getAttribute("for"), described(), input.hasAttribute("aria-invalid")]).toEqual([input.id, "As in your passport", false]);
    error.value = "We need it";
    settle();
    expect([described(), input.getAttribute("aria-invalid"), box.querySelector("input") === input]).toEqual(["We need it", "true", true]);
    expect(box.querySelector("fieldset")!.getAttribute("aria-hidden")).toBe("true");
  });
  it("keep the label up for what CSS cannot see", () => {
    const float = (content: () => void) => /data-k-float="(\w*)"/.exec(render(content).html)![1];
    expect([float(() => TextField(text)), float(() => TextField({ ...text, shrink: true })), float(() => TextField({ ...text, startAdornment: "Rp" })), float(() => NumberField({ label: "Guests", value: 0, onValueChange: none }))]).toEqual(["", "up", "up", "up"]);
    const select = (value: string, native = false) => float(() => Select({ label: "Size", value, onValueChange: none, options: SIZES, native, name: "size" }));
    expect([select(""), select("s"), select("", true), select("s", true)]).toEqual(["", "up", "", "up"]);
  });
  it("name themselves without a label that is seen", () => {
    const box = show(() => TextField({ ...text, hiddenLabel: true }));
    expect(box.querySelector("label")!.textContent).toBe("Name");
    expect(box.querySelector("legend")!.textContent).toBe("");
  });
  it("can have several lines", () => {
    const { html } = render(() => TextField({ ...text, multiline: true, rows: 3, maxRows: 5 }));
    expect(html).toMatch(/<textarea[^>]* rows="3"/);
  });
  it("get lower with the density, and label and text together", () => {
    const label = stylesOf(() => TextField(text), "label").transform;
    expect(label).toContain("calc(16px - var(--material-sizes-denseStep) * 1.5)");
    expect(stylesOf(() => TextField(text), "input")["padding-top"]).toContain("16.5px - var(--material-sizes-denseStep) * 1.5");
  });
  it("take their defaults from a theme", () => {
    expect(render(() => MaterialTheme({ components: { textField: { variant: "standard" }, formHelperText: { colors: { content: "rgb(1 2 3)" } } } }, () => TextField({ ...text, helperText: "Help" }))).html).toContain('data-m-field="standard"');
    expect(rulesOf(() => MaterialTheme({ components: { formHelperText: { colors: { content: "rgb(1 2 3)" } } } }, () => TextField({ ...text, helperText: "Help" }))).join("")).toContain("rgb(1 2 3)");
  });
});

describe("Select", () => {
  const options = (box: Element) => [...box.querySelectorAll<HTMLElement>("[role=option]")];
  it("opens with a press, chooses with the keyboard, and sends the value", () => {
    const value = mutableStateOf("s");
    const box = show(() => Select({ label: "Size", name: "size", value: value.value, onValueChange: (x) => { value.value = x; }, options: [...SIZES, { label: "Others", options: [{ value: "o", label: "Own" }] }] }));
    const field = box.querySelector<HTMLInputElement>("[role=combobox]")!;
    expect([field.value, field.readOnly, field.hasAttribute("name")]).toEqual(["Small", true, false]);
    field.focus();
    expect(press(field, "Enter").defaultPrevented).toBe(true);
    expect(options(box).map((o) => [o.textContent, o.getAttribute("aria-selected"), o.getAttribute("aria-disabled")])).toEqual([["Small", "true", null], ["Large", "false", null], ["Extra", "false", "true"], ["Own", "false", null]]);
    press(field, "ArrowDown");
    press(field, "Enter");
    expect([value.value, field.value, box.querySelector<HTMLInputElement>("[name=size]")!.value]).toEqual(["l", "Large", "l"]);
  });
  it("chooses several, and draws them", () => {
    const value = mutableStateOf<string[]>(["s"]);
    const box = show(() => Select({ label: "Sizes", multiple: true, name: "size", value: value.value, onValueChange: (x) => { value.value = x; }, options: SIZES, renderValue: (chosen) => Element("b", { text: String(chosen.length) }) }));
    const field = box.querySelector<HTMLInputElement>("[role=combobox]")!;
    click(field);
    click(options(box)[1]);
    expect([value.value, field.value, box.querySelector("b")!.textContent, options(box).length]).toEqual([["s", "l"], "Small, Large", "2", 3]);
    click(options(box)[0]);
    expect([value.value, [...box.querySelectorAll<HTMLInputElement>("[name=size]")].map((x) => x.value)]).toEqual([["l"], ["l"]]);
  });
  it("can be that of the browser", () => {
    const onValueChange = vi.fn();
    const box = show(() => Select({ label: "Size", native: true, value: "", onValueChange, options: SIZES, name: "size", error: "Choose" }));
    const select = box.querySelector("select")!;
    expect([select.options.length, select.getAttribute("aria-invalid"), box.querySelector("label")!.getAttribute("for")]).toEqual([4, "true", select.id]);
    select.value = "l";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    expect(onValueChange).toHaveBeenCalledWith("l");
  });
});

describe("Autocomplete", () => {
  const FILMS = [{ id: 1, label: "Alien", group: "A" }, { id: 2, label: "Brazil", group: "B" }, { id: 3, label: "Amélie", group: "A" }];
  const input = (box: Element) => box.querySelector<HTMLInputElement>("[role=combobox]")!;
  const texts = (box: Element) => [...box.querySelectorAll("[role=option]")].map((o) => o.textContent);

  it("keeps the id, and goes back to the choice from a text that is none", () => {
    const value = mutableStateOf<number | null>(2);
    const onValueChange = vi.fn((id: number | null) => { value.value = id; });
    const box = show(() => Autocomplete({ label: "Film", name: "film", options: FILMS, value: value.value, onValueChange }));
    expect(input(box).value).toBe("Brazil");
    type(input(box), "ame");
    expect(texts(box)).toEqual(["Amélie"]);
    press(input(box), "ArrowDown");
    press(input(box), "Enter");
    expect([onValueChange.mock.calls, input(box).value, box.querySelector<HTMLInputElement>("[name=film]")!.value]).toEqual([[[3, FILMS[2]]], "Amélie", "3"]);
    type(input(box), "nothing");
    expect([texts(box), box.querySelector("[role=status]")!.textContent]).toEqual([[], "No options"]);
    input(box).blur();
    settle();
    expect([input(box).value, value.value]).toEqual(["Amélie", 3]);
    type(input(box), "");
    expect(value.value).toBeNull();
  });
  it("puts what belongs together below one name", () => {
    const box = show(() => Autocomplete({ label: "Film", options: FILMS, value: null, onValueChange: none }));
    click(input(box));
    expect([texts(box), box.querySelectorAll("[role=group]").length]).toEqual([["Alien", "Amélie", "Brazil"], 2]);
  });
  it("chooses several as chips, and takes them away again", () => {
    const value = mutableStateOf<number[]>([1]);
    const box = show(() => Autocomplete({ label: "Films", multiple: true, options: FILMS, value: value.value, onValueChange: (ids) => { value.value = ids; } }));
    type(input(box), "bra");
    click(box.querySelector("[role=option]")!);
    expect([value.value, input(box).value]).toEqual([[1, 2], ""]);
    click(box.querySelector("[aria-label='Remove Alien']")!);
    press(input(box), "Backspace");
    expect(value.value).toEqual([]);
  });
  it("keeps the focus when the last chip is taken away with the keyboard, and sends nothing then", async () => {
    const value = mutableStateOf<number[]>([1]);
    const box = show(() => Autocomplete({ label: "Films", name: "films", multiple: true, options: FILMS, value: value.value, onValueChange: (ids) => { value.value = ids; } }));
    const remove = box.querySelector<HTMLElement>("[aria-label='Remove Alien']")!;
    remove.focus();
    press(remove, "Delete");
    await wait();
    expect([value.value, document.activeElement === input(box), box.querySelector<HTMLInputElement>("[name=films]")!.disabled]).toEqual([[], true, true]);
  });
  it("shows a number for more than it has room for", () => {
    expect(render(() => Autocomplete({ label: "Films", multiple: true, limitTags: 1, options: FILMS, value: [1, 2, 3], onValueChange: none })).html).toContain(">+2<");
  });
  it("takes any text, one or several", () => {
    const [one, many] = [mutableStateOf(""), mutableStateOf<string[]>([])];
    const box = show(() => {
      Autocomplete({ label: "Color", freeSolo: true, options: ["Red"], value: one.value, onValueChange: (x) => { one.value = x; } });
      Autocomplete({ label: "Tags", freeSolo: true, multiple: true, options: ["new"], value: many.value, onValueChange: (x) => { many.value = x; } });
    });
    const [color, tags] = box.querySelectorAll<HTMLInputElement>("[role=combobox]");
    type(color, "Teal");
    color.blur();
    settle();
    type(tags, "hot");
    expect(press(tags, "Enter").defaultPrevented).toBe(true);
    expect([one.value, many.value, tags.value]).toEqual(["Teal", ["hot"], ""]);
  });
  it("marks what was typed, and reads objects of the app", () => {
    const box = show(() => Autocomplete({ label: "Guest", options: [{ mail: "a@b.co", name: "Ana Putri" }], optionId: (x) => x.mail, optionLabel: (x) => x.name, value: null, onValueChange: none, highlightMatches: true }));
    type(input(box), "put");
    expect([...box.querySelectorAll("mark")].map((x) => x.textContent)).toEqual(["Put"]);
  });
  it("knows the type of the ids when it reads several objects of the app", () => {
    const value = mutableStateOf<string[]>([]);
    const people = [{ mail: "a@b.co", name: "Ana" }, { mail: "c@d.co", name: "Budi" }];
    const box = show(() => Autocomplete({ label: "Guests", multiple: true, options: people, optionId: (x) => x.mail, optionLabel: (x) => x.name, value: value.value, onValueChange: (mails) => { value.value = mails; } }));
    click(input(box));
    click(box.querySelectorAll("[role=option]")[1]);
    expect(value.value).toEqual(["c@d.co"]);
  });
  it("asks a server, and has a button that opens and closes", () => {
    const onQueryChange = vi.fn();
    const box = show(() => Autocomplete({ label: "City", options: [] as AutocompleteOption<string>[], value: null, onValueChange: none, filter: "none", loading: true, onQueryChange }));
    click(box.querySelector("[aria-label=Open]")!);
    expect([box.querySelector("[role=status]")!.textContent, document.activeElement === input(box)]).toEqual(["Loading\u2026", true]);
    type(input(box), "ba");
    click(box.querySelector("[aria-label=Close]")!);
    expect([onQueryChange.mock.calls, input(box).getAttribute("aria-expanded")]).toEqual([[[""], ["ba"]], "false"]);
  });
});

describe("Slider, Rating, and NumberField", () => {
  it("a slider has one native input for each value", () => {
    const value = mutableStateOf<SliderRange>({ start: 20, end: 40 });
    const box = show(() => {
      Slider({ label: "Volume", value: 5, onValueChange: none, valueText: (x) => `${x} dB`, name: "volume", orientation: "vertical" });
      Slider({ label: "Price", value: value.value, onValueChange: (x) => { value.value = x; }, startLabel: "From", endLabel: "To", name: "price", minDistance: 5 });
    });
    const [volume, from, to] = box.querySelectorAll<HTMLInputElement>("input");
    expect([volume.getAttribute("aria-valuetext"), volume.getAttribute("aria-orientation"), document.getElementById(volume.getAttribute("aria-labelledby")!)!.textContent]).toEqual(["5 dB", "vertical", "Volume"]);
    expect([from, to].map((x) => [x.getAttribute("aria-label"), x.name])).toEqual([["From", "price"], ["To", "price"]]);
    from.value = "60";
    from.dispatchEvent(new Event("input", { bubbles: true }));
    expect(value.value).toEqual({ start: 35, end: 40 });
  });
  it("the thumb goes to the very ends, and shows its value when it is told to", () => {
    const { html } = render(() => Slider({ contentDescription: "Volume", value: 100, onValueChange: none, valueLabelDisplay: "auto", marks: [{ value: 0, label: "Low" }, 100] }));
    expect(html).toContain("--k-slider-thumb:0px");
    expect([html.match(/data-k-part="mark"/g)!.length, html.includes("Low"), html.includes('data-m-value="auto"')]).toEqual([2, true, true]);
  });
  it("a sign that is always there does not cover the name above it", () => {
    const rulesWith = (p: { label?: string; valueLabelDisplay?: "on" | "auto" }) => rulesOf(() => Slider({ contentDescription: "Volume", value: 5, onValueChange: none, ...p })).join("");
    expect(rulesWith({ label: "Volume", valueLabelDisplay: "on" })).toContain("margin-top:34px");
    expect(rulesWith({ label: "Volume", valueLabelDisplay: "auto" })).not.toContain("margin-top:34px");
    expect(rulesWith({ valueLabelDisplay: "on" })).not.toContain("margin-top:34px");
  });
  it("a rating is given with radio buttons, taken back, and shown as a picture", async () => {
    const value = mutableStateOf(0);
    const box = show(() => { Rating({ label: "Food", value: value.value, onValueChange: (x) => { value.value = x; } }); Rating({ label: "Average", value: 3.5 }); });
    click(box.querySelector("input[value='4']")!);
    expect(value.value).toBe(4);
    click(box.querySelector("input[value='4']")!);
    await wait(1);
    expect(value.value).toBe(0);
    expect(box.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Average: 3.5 of 5");
  });
  it.each(["end", "sides"] as const)("a number goes up and down with its keys and its buttons at the %s", (buttons) => {
    const value = mutableStateOf(2);
    const box = show(() => NumberField({ label: "Guests", buttons, value: value.value, onValueChange: (x) => { value.value = x; }, min: 1, max: 4, name: "guests" }));
    const field = box.querySelector("[role=spinbutton]")!;
    press(field, "ArrowUp");
    press(field, "End");
    expect([value.value, box.querySelector("[aria-label=Increase]")!.getAttribute("aria-disabled")]).toEqual([4, "true"]);
    click(box.querySelector("[aria-label=Decrease]")!);
    expect([value.value, box.querySelector("label")!.getAttribute("for"), box.querySelector<HTMLInputElement>("[name=guests]")!.value]).toEqual([3, field.id, "3"]);
  });
});

describe("ToggleButtonGroup", () => {
  const buttons = () => { for (const value of ["a", "b"]) ToggleButton({ value }, () => Typography(value)); };
  it("has any number on, at most one, or exactly one", () => {
    const [many, one, exact] = [mutableStateOf(["a"]), mutableStateOf<string | null>("a"), mutableStateOf("a")];
    const box = show(() => {
      ToggleButtonGroup({ contentDescription: "1", value: many.value, onValueChange: (x) => { many.value = x; } }, buttons);
      ToggleButtonGroup({ contentDescription: "2", exclusive: true, value: one.value, onValueChange: (x) => { one.value = x; } }, buttons);
      ToggleButtonGroup({ contentDescription: "3", exclusive: true, required: true, value: exact.value, onValueChange: (x) => { exact.value = x; } }, buttons);
    });
    const [a1, b1, a2, , a3, b3] = box.querySelectorAll("button");
    click(b1); click(a1); click(a2); click(a3); click(b3);
    expect([many.value, one.value, exact.value]).toEqual([["b"], null, "b"]);
    expect([...box.children].map((x) => x.getAttribute("role"))).toEqual(["group", "group", "radiogroup"]);
    expect([b1.getAttribute("aria-pressed"), b3.getAttribute("role"), b3.getAttribute("aria-checked")]).toEqual(["true", "radio", "true"]);
  });
});

describe("TransferList", () => {
  it("moves what is marked, and has a checkbox for all", () => {
    const value = mutableStateOf<number[]>([]);
    const box = show(() => TransferList({ options: [1, 2, 3], optionId: (x) => x, optionLabel: (x) => `Item ${x}`, value: value.value, onValueChange: (x) => { value.value = x; }, labels: { available: "All", chosen: "Mine" }, showSelectAll: true }));
    expect([...box.querySelectorAll("[role=listbox]")].map((x) => x.getAttribute("aria-label"))).toEqual(["All", "Mine"]);
    click(box.querySelectorAll("[role=option]")[1]);
    expect(box.textContent).toContain("1/3 selected");
    expect(box.querySelector<HTMLInputElement>("input[aria-label=All]")!.indeterminate).toBe(true);
    click(box.querySelector("[aria-label='Move selected to Mine']")!);
    expect(value.value).toEqual([2]);
  });
  it("has its message where the lists begin", () => {
    const styles = stylesOf(() => TransferList({ options: [{ id: 1, label: "One" }], value: [], onValueChange: none, labels: { available: "All", chosen: "Mine" }, helperText: "Help" }), "div");
    expect([styles.display, styles["justify-content"]]).toEqual(["grid", "center"]);
  });
});

describe("a form", () => {
  it("connects every kind of field, shows what is wrong, and goes to the first mistake", async () => {
    const onSubmit = vi.fn();
    const box = show(() => {
      const form = rememberFormState({
        initial: { email: "", size: "", film: null as string | null, agreed: false, sound: false, plan: "", stars: 0, guests: 0, volume: 5, countries: [] as number[] },
        rules: {
          email: Rules.required("Email?"), size: Rules.required("Size?"), film: Rules.required("Film?"), agreed: Rules.required("Agree?"), sound: Rules.required("Sound?"), plan: Rules.required("Plan?"), stars: Rules.range({ min: 1 }, "Stars?"),
          guests: Rules.range({ min: 1 }, "Guests?"), volume: Rules.range({ min: 6 }, "Volume?"), countries: Rules.required("Countries?"),
        },
        onSubmit: (values) => { onSubmit(values); },
      });
      Form({ state: form, label: "All" }, () => {
        TextField({ label: "Email", ...form.field("email") });
        Select({ label: "Size", options: SIZES, ...form.field("size") });
        Autocomplete({ label: "Film", options: ["Alien"], ...form.field("film") });
        Checkbox({ label: "Agree", ...form.field("agreed") });
        Switch({ label: "Sound", ...form.field("sound") });
        RadioGroup({ label: "Plan", ...form.field("plan") }, () => Radio({ value: "free", label: "Free" }));
        Rating({ label: "Stars", ...form.field("stars") });
        NumberField({ label: "Guests", ...form.field("guests") });
        Slider({ label: "Volume", ...form.field("volume") });
        TransferList({ options: [{ id: 1, label: "Chile" }], labels: { available: "All", chosen: "Trip" }, ...form.field("countries") });
      });
    });
    const send = async () => { box.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await wait(); };
    await send();
    const errors = [...box.querySelectorAll("p")].map((x) => x.textContent);
    expect(errors).toEqual(["Email?", "Size?", "Film?", "Agree?", "Sound?", "Plan?", "Stars?", "Guests?", "Volume?", "Countries?"]);
    expect(document.activeElement).toBe(box.querySelector("[name=email]"));
    expect(box.querySelector("[role=listbox]")!.getAttribute("aria-invalid")).toBe("true");
    type(box.querySelector("[name=email]")!, "a@b.co");
    for (const [label, option] of [["Size", "Small"], ["Film", "Alien"]]) {
      const field = document.getElementById([...box.querySelectorAll("label")].find((x) => x.textContent!.startsWith(label))!.getAttribute("for")!)!;
      click(field);
      click([...box.querySelectorAll("[role=option]")].find((x) => x.textContent === option && x.closest("[popover]"))!);
    }
    for (const name of ["agreed", "sound", "plan"]) click(box.querySelector(`input[name=${name}]`)!);
    click(box.querySelector("input[name=stars][value='3']")!);
    press(box.querySelector("[role=spinbutton]")!, "ArrowUp");
    const volume = box.querySelector<HTMLInputElement>("[name=volume]")!;
    volume.value = "9";
    volume.dispatchEvent(new Event("input", { bubbles: true }));
    settle();
    click(box.querySelector("[aria-label='Move all to Trip']")!);
    await send();
    expect(onSubmit.mock.calls).toEqual([[{ email: "a@b.co", size: "s", film: "Alien", agreed: true, sound: true, plan: "free", stars: 3, guests: 1, volume: 9, countries: [1] }]]);
  });
});

it("everything comes from a server as well", () => {
  const { html } = render(() => FormGroup(() => { Checkbox({ label: "a", ...check }); Autocomplete({ label: "b", options: ["x"], value: "x", onValueChange: none }); FormLabel("c", { required: true }); FormHelperText("d"); }));
  expect(html).toContain('value="x"');
  expect(html).not.toContain("[object");
});
