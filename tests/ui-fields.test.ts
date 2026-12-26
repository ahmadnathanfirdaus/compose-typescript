import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NumberVisualTransformation, PasswordVisualTransformation, PatternVisualTransformation, allCaps, digitsOnly, flushSync, keepOnly, mutableStateOf,
  renderComposable, renderToString, toggleableStateOf, type Composition, type Content, type ToggleableState, type VisualTransformation,
} from "../src/framework.ts";
import {
  FieldIconButton, RangeSlider, SecureTextField, Text, TextArea, TextField, TriStateCheckbox, VerticalSlider, type TextFieldProps,
} from "../src/ui/index.ts";
import { moveEnd, nearestEnd, snapToStep } from "../src/basic/choice/slider-math.ts";
import { applyEdit } from "../src/basic/text/text-edit.ts";

let box: HTMLElement;
let app: Composition | undefined;
beforeEach(() => {
  document.body.innerHTML = "";
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
});
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement = HTMLInputElement>(sel: string) => box.querySelector<E>(sel)!;

/** A field bound to state, and a way to edit it like a browser does: change the text on screen and move the caret. */
const field = (initial: string, props: Partial<TextFieldProps> = {}) => {
  const value = mutableStateOf(initial);
  show(() => TextField({ label: "Field", value: value.value, onValueChange: (v) => (value.value = v), ...props }));
  const input = $("input");
  input.focus();
  const fire = (type: string, init: object = {}) => input.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), init));
  /** Replaces the text between `from` and `to` on screen. */
  const edit = (from: number, to: number, text: string, inputType = "insertText") => {
    input.value = input.value.slice(0, from) + text + input.value.slice(to);
    input.setSelectionRange(from + text.length, from + text.length);
    fire("input", { inputType });
  };
  return { value, input, fire, edit, type: (text: string) => { for (const c of text) edit(input.selectionStart!, input.selectionStart!, c); } };
};
const key = (el: Element, k: string, init: KeyboardEventInit & { keyCode?: number } = {}) => {
  const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init });
  if (init.keyCode) Object.defineProperty(e, "keyCode", { value: init.keyCode });
  el.dispatchEvent(e);
  return e;
};

describe("decorations", () => {
  it("a plain field stays inside its label, without extra ids", () => {
    field("a");
    expect($("input").closest("label")!.textContent).toBe("Field");
    expect($("input").id).toBe("");
  });

  it("icons, prefix, and suffix do not become part of the name", () => {
    const clear = vi.fn();
    field("5", {
      prefix: "Rp", suffix: "per day", trailingIcon: () => FieldIconButton({ contentDescription: "Clear", onClick: clear }, () => Text("x")),
    });
    const label = document.getElementById($("input").getAttribute("aria-labelledby")!)!;
    expect(label.textContent).toBe("Field");
    expect($("label").getAttribute("for")).toBe($("input").id);
    const button = $<HTMLButtonElement>("button");
    button.click();
    expect(clear).toHaveBeenCalledOnce();
    // Pressing the button must not take the focus away from the text.
    const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    button.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
  });

  it("keeps the same field when an icon comes and goes", () => {
    const icon = mutableStateOf(false);
    show(() => TextField({ label: "Field", value: "", onValueChange: () => {}, trailingIcon: icon.value ? () => Text("i") : undefined }));
    const before = $("input");
    icon.value = true;
    flushSync();
    expect($("input")).toBe(before);
  });

  it("is taken over from exported HTML without changes", () => {
    const App = () => TextField({ label: "Price", value: "1500000", onValueChange: () => {}, prefix: "Rp", visualTransformation: NumberVisualTransformation({ locale: "id" }), showCounter: true, maxLength: 9 });
    const { html } = renderToString(App);
    expect(html).toContain('value="1.500.000"');
    box.innerHTML = html;
    const before = box.innerHTML;
    show(App);
    expect(box.innerHTML).toBe(before);
  });
});

describe("number transformation", () => {
  const rupiah = NumberVisualTransformation({ locale: "id" });
  it("groups while typing and keeps the value plain", () => {
    const { value, input, type } = field("", { visualTransformation: rupiah });
    type("1500000");
    expect([value.value, input.value, input.selectionStart]).toEqual(["1500000", "1.500.000", 9]);
  });

  it("keeps the caret behind the same digit when a separator appears before it", () => {
    const { value, input, edit } = field("123456", { visualTransformation: rupiah });
    expect(input.value).toBe("123.456");
    edit(2, 2, "9");
    expect([value.value, input.value, input.selectionStart]).toEqual(["1293456", "1.293.456", 4]);
  });

  it("deleting a separator deletes the digit next to it", () => {
    const { value, input, edit } = field("123456", { visualTransformation: rupiah });
    edit(3, 4, "", "deleteContentBackward");
    expect([value.value, input.value, input.selectionStart]).toEqual(["12456", "12.456", 2]);
    edit(2, 3, "", "deleteContentForward");
    expect([value.value, input.value]).toEqual(["1256", "1.256"]);
  });

  it("accepts formatted text from the clipboard, and nothing but digits", () => {
    const { value, input, edit } = field("", { visualTransformation: rupiah });
    edit(0, 0, "Rp 2.750.000", "insertFromPaste");
    expect([value.value, input.value]).toEqual(["2750000", "2.750.000"]);
    edit(9, 9, "x");
    expect([value.value, input.value, input.selectionStart]).toEqual(["2750000", "2.750.000", 9]);
  });

  it("follows the locale, also for decimals and Indian grouping", () => {
    const shown = (locale: string, value: string, maximumFractionDigits = 2) => NumberVisualTransformation({ locale, maximumFractionDigits }).filter(value).text;
    expect([shown("en", "1234567.5"), shown("id", "1234567.5"), shown("en-IN", "1234567")]).toEqual(["1,234,567.5", "1.234.567,5", "12,34,567"]);
    const { value, input, type } = field("", { visualTransformation: NumberVisualTransformation({ locale: "id", maximumFractionDigits: 2 }) });
    type("1234,567.8");
    expect([value.value, input.value]).toEqual(["1234.56", "1.234,56"]);
  });

  it("counts maxLength in digits", () => {
    const { value, input, type } = field("", { visualTransformation: rupiah, maxLength: 4 });
    type("123456");
    expect([value.value, input.hasAttribute("maxlength")]).toEqual(["1234", false]);
  });
});

describe("pattern transformation", () => {
  it("fills the pattern and shows signs only once something follows them", () => {
    const { value, input, type, edit } = field("", { visualTransformation: PatternVisualTransformation("+62 ###-####") });
    type("812");
    expect(input.value).toBe("+62 812");
    type("3");
    expect([value.value, input.value, input.selectionStart]).toEqual(["8123", "+62 812-3", 9]);
    type("45678");
    expect([value.value, input.value]).toEqual(["8123456", "+62 812-3456"]);
    edit(0, input.value.length, "+62 811-2222", "insertFromPaste");
    expect(value.value).toBe("8112222");
  });
  it("explains a pattern that has no place for anything", () => {
    expect(() => PatternVisualTransformation("--")).toThrow(/no place for a character/);
  });
  it("mapping of the caret survives a round trip", () => {
    const transformations: [VisualTransformation, string][] = [
      [NumberVisualTransformation({ locale: "en" }), "1234567"], [PatternVisualTransformation("(##) ##-##"), "123456"], [PasswordVisualTransformation(), "abc"],
    ];
    for (const [t, value] of transformations) {
      const { offsetMapping: m } = t.filter(value);
      for (let i = 0; i <= value.length; i++) expect(m.transformedToOriginal(m.originalToTransformed(i))).toBe(i);
    }
  });
  it("works out an edit in the middle from the caret alone", () => {
    const t = PatternVisualTransformation("#### ####");
    expect(applyEdit({ value: "11112222", shown: t.filter("11112222"), typed: "11 2222", caret: 2 }, t)).toEqual({ value: "112222", caret: 2 });
  });
});

describe("input", () => {
  it("filters what is typed and keeps the caret in place", () => {
    const { value, input, edit } = field("12", { inputTransformation: digitsOnly });
    edit(1, 1, "a5b");
    expect([value.value, input.value, input.selectionStart]).toEqual(["152", "152", 2]);
    expect([allCaps()("abc"), keepOnly(/[a-z]/)("a1b2")]).toEqual(["ABC", "ab"]);
  });

  it("keeps the caret when the app refuses a character", () => {
    const value = mutableStateOf("1234");
    show(() => TextField({ label: "x", value: value.value, onValueChange: (v) => { if (/^\d*$/.test(v)) value.value = v; } }));
    const input = $("input");
    input.focus();
    input.value = "12a34";
    input.setSelectionRange(3, 3);
    input.dispatchEvent(new Event("input"));
    expect([input.value, input.selectionStart]).toEqual(["1234", 2]);
  });

  it("leaves the field alone while an input method composes, and never submits then", () => {
    const submit = vi.fn();
    const { value, input, fire } = field("", { inputTransformation: allCaps(), onSubmit: submit });
    fire("compositionstart");
    input.value = "ka";
    fire("input", { isComposing: true });
    expect([input.value, value.value]).toEqual(["ka", ""]);
    key(input, "Enter", { isComposing: true });
    fire("compositionend");
    expect([input.value, value.value]).toEqual(["KA", "KA"]);
    // Safari sends this one after the composition.
    key(input, "Enter", { keyCode: 229 });
    expect(submit).not.toHaveBeenCalled();
    key(input, "Enter");
    expect(submit).toHaveBeenCalledOnce();
  });

  it("reports plain text while composing, and formats numbers right away", () => {
    const plain = field("");
    plain.fire("compositionstart");
    plain.input.value = "k";
    plain.fire("input");
    expect(plain.value.value).toBe("k");
    app!.dispose();
    const number = field("123", { inputMode: "numeric", visualTransformation: NumberVisualTransformation({ locale: "id" }) });
    number.fire("compositionstart");
    number.edit(3, 3, "4");
    expect(number.input.value).toBe("1.234");
  });

  it("onKeyEvent comes first", () => {
    const submit = vi.fn();
    const { input } = field("", { onSubmit: submit, onKeyEvent: (e) => e.key === "Enter" });
    expect(key(input, "Enter").defaultPrevented).toBe(true);
    expect(submit).not.toHaveBeenCalled();
  });

  it("autofocus takes the focus, unless someone is already typing elsewhere", () => {
    const other = document.createElement("input");
    document.body.append(other);
    show(() => TextField({ label: "x", value: "", onValueChange: () => {}, autofocus: true }));
    expect(document.activeElement).toBe($("input"));
    app!.dispose();
    other.focus();
    show(() => TextField({ label: "x", value: "", onValueChange: () => {}, autofocus: true }));
    expect(document.activeElement).toBe(other);
  });

  it("SecureTextField shows and hides the password", () => {
    const value = mutableStateOf("secret");
    show(() => SecureTextField({ label: "Password", value: value.value, onValueChange: (v) => (value.value = v), showLabel: "Show password" }));
    const [input, button] = [$("input"), $<HTMLButtonElement>("button")];
    expect([input.type, button.getAttribute("aria-pressed")]).toEqual(["password", "false"]);
    button.click();
    flushSync();
    expect([input.type, input.value, button.getAttribute("aria-pressed")]).toEqual(["text", "secret", "true"]);
  });

  it("the counter shows at once and is announced near the limit, after a pause", async () => {
    vi.useFakeTimers();
    const value = mutableStateOf("a");
    show(() => TextArea({ label: "Bio", value: value.value, onValueChange: () => {}, maxLength: 20, showCounter: true, counterLabel: (used, max) => `${max - used} left` }));
    expect(box.textContent).toContain("1/20");
    value.value = "a".repeat(15);
    flushSync();
    expect($("[role=status]").textContent).toBe("");
    await vi.advanceTimersByTimeAsync(1100);
    flushSync();
    expect($("[role=status]").textContent).toBe("5 left");
  });

  it("autoGrow leaves the height to CSS, between two sizes", () => {
    const { css, html } = renderToString(() => TextArea({ label: "x", value: "", onValueChange: () => {}, autoGrow: true, rows: 2, maxRows: 6 }));
    expect(css).toContain("field-sizing:content");
    expect(css).toContain("min-height:calc(2 * 1lh + max(8px, var(--ui-sizes-control) - 2px - 1lh))");
    expect(css).toContain("max-height:calc(6 * 1lh + max(8px, var(--ui-sizes-control) - 2px - 1lh))");
    expect(html).toContain('rows="2"');
  });
});

describe("choices and sliders", () => {
  it("TriStateCheckbox shows a dash, also after a click that changes nothing", () => {
    const state = mutableStateOf<ToggleableState>(toggleableStateOf([true, false]));
    const click = vi.fn();
    show(() => TriStateCheckbox({ label: "All", state: state.value, onClick: click }));
    expect($("input").indeterminate).toBe(true);
    $("input").click();
    expect([click.mock.calls.length, $("input").indeterminate, $("input").checked]).toEqual([1, true, false]);
    state.value = "on";
    flushSync();
    expect([$("input").indeterminate, $("input").checked]).toEqual([false, true]);
    expect([toggleableStateOf([]), toggleableStateOf([true, true])]).toEqual(["off", "on"]);
  });

  it("computes steps, distances, and the nearest end", () => {
    const scale = { min: 0, max: 1, step: 0.1 };
    expect([snapToStep(0.31, scale), snapToStep(5, scale)]).toEqual([0.3, 1]);
    expect(moveEnd({ start: 2, end: 6 }, "start", 9, { min: 0, max: 10, step: 1 }, 2)).toEqual({ start: 4, end: 6 });
    expect([nearestEnd({ start: 2, end: 8 }, 3), nearestEnd({ start: 5, end: 5 }, 5), nearestEnd({ start: 5, end: 5 }, 7)]).toEqual(["start", null, "end"]);
  });

  it("RangeSlider moves its ends with the keyboard and by dragging, and keeps them apart", () => {
    const value = mutableStateOf({ start: 20, end: 60 });
    const finished = vi.fn();
    show(() => RangeSlider({
      label: "Price", startLabel: "Lowest", endLabel: "Highest", value: value.value, onValueChange: (v) => (value.value = v), onValueChangeFinished: finished,
      step: 10, minDistance: 20, valueText: (v) => `${v} k`,
    }));
    const [start, end] = box.querySelectorAll("input");
    expect([start.getAttribute("aria-label"), end.getAttribute("aria-valuetext")]).toEqual(["Lowest", "60 k"]);
    start.value = "50";
    start.dispatchEvent(new Event("input"));
    expect([value.value, start.value]).toEqual([{ start: 40, end: 60 }, "40"]);

    const track = start.parentElement!;
    Object.defineProperty(track, "offsetWidth", { value: 120 });
    track.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 44 }) as DOMRect;
    const pointer = (type: string, clientX: number) =>
      track.dispatchEvent(new PointerEvent(`pointer${type}`, { clientX, isPrimary: true, pointerId: 1, button: 0, bubbles: true }));
    pointer("down", 100);
    flushSync();
    expect([value.value.end, document.activeElement]).toEqual([90, end]);
    expect(box.textContent).toContain("90 k90 k");
    pointer("move", 0);
    pointer("up", 0);
    flushSync();
    expect(value.value).toEqual({ start: 40, end: 60 });
    expect(finished).toHaveBeenLastCalledWith({ start: 40, end: 60 });
  });

  it("VerticalSlider is a native slider that starts at the bottom", () => {
    const { html, css } = renderToString(() => VerticalSlider({ label: "Volume", value: 30, onValueChange: () => {}, valueText: "30%" }));
    expect(html).toContain('aria-orientation="vertical"');
    expect(css).toContain("writing-mode:vertical-lr");
  });
});
