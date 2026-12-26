import { readdirSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BasicFieldLabel, BasicFieldMessage, BasicRichText, BasicSecureTextField, BasicText, BasicTextArea, BasicTextCounter, BasicTextField, CompositionLocalProvider,
  Element, Form, LocalContentColor, Modifier, NumberVisualTransformation, ProvideTextStyle, digitsOnly, flushSync, mutableStateOf, rememberField,
  renderComposable, renderToString, type BasicTextFieldProps, type Composition, type Content,
} from "../src/framework.ts";
import { FloatingLabelField, SearchField, UnderlinedField } from "./basic-text-fields-drawn.ts";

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
});
const show = (content: Content) => (app = renderComposable(box, content));
const $ = <E extends HTMLElement = HTMLInputElement>(sel: string) => box.querySelector<E>(sel)!;
const htmlOf = (content: Content) => renderToString(content).html;
const nothing = () => {};
const type = (input: HTMLInputElement | HTMLTextAreaElement, text: string) => {
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const press = (el: Element) => {
  const e = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e.defaultPrevented;
};
/** Everything a declaration of a class or of the lowest layer says, without the base styles every page has. */
const cssOf = (content: Content) => {
  const base = renderToString(nothing).css;
  return renderToString(content).css.slice(base.length);
};

describe("no look", () => {
  const all: Record<string, Content> = {
    BasicText: () => BasicText("a"),
    BasicRichText: () => BasicRichText(() => BasicText("a")),
    BasicTextField: () => BasicTextField({ value: "", onValueChange: nothing }),
    "BasicTextField with a decoration": () => BasicTextField({ value: "", onValueChange: nothing, decorationBox: (field) => field() }),
    BasicTextArea: () => BasicTextArea({ value: "", onValueChange: nothing, autoGrow: true, rows: 2, maxRows: 4 }),
    BasicSecureTextField: () => BasicSecureTextField({ value: "", onValueChange: nothing, decorationBox: (field) => field() }),
    BasicTextCounter: () => BasicTextCounter({ used: 1, max: 5 }),
    "label and message": () => {
      const field = rememberField({ label: "a", error: "b" });
      BasicFieldLabel(field);
      BasicFieldMessage(field);
    },
    Form: () => Form({ onSubmit: nothing }, nothing),
  };
  const LOOK = /(?:^|[{;])(color|background[\w-]*|border[\w-]*|box-shadow|text-shadow|padding[\w-]*|margin[\w-]*|gap|font[\w-]*|letter-spacing|line-height|animation[\w-]*|transition[\w-]*|opacity):([^;}]+)/g;

  for (const [name, content] of Object.entries(all)) {
    it(name, () => {
      // Taking away what the browser draws is no look, and neither is hiding a text that is only read aloud.
      const looks = [...cssOf(content).matchAll(LOOK)].map(([, property, value]) => `${property}:${value}`)
        .filter((declaration) => !/^(padding|border|margin|background)[\w-]*:(0|none|0px|-1px)$/.test(declaration));
      expect(looks).toEqual([]);
    });
  }

  it("needs nothing from Compose UI except elements and layout", () => {
    const folder = `${import.meta.dirname}/../src/basic/text`;
    for (const file of readdirSync(folder)) {
      const imports = [...readFileSync(`${folder}/${file}`, "utf8").matchAll(/from "([^"]*\/ui\/[^"]*)"/g)].map((m) => m[1]);
      expect(imports.filter((path) => !/\/ui\/(element\.ts|layout\/)/.test(path)), file).toEqual([]);
    }
  });
});

describe("BasicText", () => {
  it("is a bare element until something is asked for", () => {
    expect(htmlOf(() => BasicText("a & b"))).toBe("<span>a &amp; b</span>");
    expect(htmlOf(() => BasicText(3, { as: "h1" }))).toBe("<h1>3</h1>");
    expect(htmlOf(() => BasicRichText(() => { BasicText("a"); BasicText("b", { as: "strong" }); }))).toBe("<p><span>a</span><strong>b</strong></p>");
  });

  it("takes the style and color from above, and its own win", () => {
    const css = cssOf(() => ProvideTextStyle({ fontSize: "20px", fontWeight: 700 }, () => {
      CompositionLocalProvider([LocalContentColor.provides("teal")], () => BasicText("a", { style: { fontWeight: 400 } }));
    }));
    expect(css).toContain("font-size:20px");
    expect(css).toContain("font-weight:400");
    expect(css).not.toContain("font-weight:700");
    expect(css).toContain("color:teal");
  });

  it("texts in a paragraph follow the paragraph", () => {
    const { html, css } = renderToString(() => ProvideTextStyle({ fontSize: "20px" }, () => {
      BasicRichText({ style: { fontSize: "30px" } }, () => BasicText("a"));
    }));
    expect(html).toMatch(/<p class="\w+"><span>a<\/span><\/p>/);
    expect(css).toContain("font-size:30px");
    expect(css).not.toContain("font-size:20px");
  });
});

describe("BasicTextField", () => {
  const field = (props: Partial<BasicTextFieldProps> = {}) => {
    const value = mutableStateOf("");
    show(() => BasicTextField({ value: value.value, onValueChange: (v) => (value.value = v), ...props }));
    return value;
  };

  it("is exactly one input", () => {
    expect(htmlOf(() => BasicTextField({ value: "a", onValueChange: nothing }))).toBe('<input type="text" value="a">');
    expect(htmlOf(() => BasicTextArea({ value: "a", onValueChange: nothing }))).toBe('<textarea rows="4">a</textarea>');
  });

  it("does everything a field has to do without a look", () => {
    const submit = vi.fn();
    const focus = vi.fn();
    const value = field({
      label: "Price", name: "price", inputMode: "numeric", enterKeyHint: "done", readOnly: false, invalid: true, required: true, autofocus: true,
      inputTransformation: digitsOnly, visualTransformation: NumberVisualTransformation({ locale: "en" }), maxLength: 5, onSubmit: submit, onFocus: focus,
    });
    const input = $("input");
    expect(["aria-label", "name", "inputmode", "enterkeyhint", "aria-invalid", "required"].map((name) => input.getAttribute(name)))
      .toEqual(["Price", "price", "numeric", "done", "true", ""]);
    expect([document.activeElement, focus.mock.calls.length]).toEqual([input, 1]);
    type(input, "12345678");
    expect([value.value, input.value]).toEqual(["12345", "12,345"]);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, isComposing: true }));
    expect(submit).not.toHaveBeenCalled();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(submit).toHaveBeenCalledOnce();
  });

  it("modifier belongs to the outermost element, inputModifier to the text", () => {
    const attributes = { modifier: Modifier.id("outer"), inputModifier: Modifier.testTag("inner") };
    field(attributes);
    expect($("input").matches("#outer[data-testid=inner]")).toBe(true);
    app!.dispose();
    field({ ...attributes, decorationBox: (text) => text() });
    expect(box.querySelector("div#outer > input[data-testid=inner]")).not.toBeNull();
  });

  it("a click anywhere in the decoration goes to the text, except on other controls", () => {
    const clicked = vi.fn();
    field({
      decorationBox: (text) => {
        BasicText("Rp", { modifier: Modifier.id("prefix") });
        text();
        Element("button", { attrs: { type: "button" }, on: { click: clicked }, text: "x" });
      },
    });
    const [input, button] = [$("input"), $<HTMLButtonElement>("button")];
    button.click();
    expect([clicked.mock.calls.length, document.activeElement]).toEqual([1, document.body]);
    type(input, "100");
    input.setSelectionRange(0, 0);
    $("#prefix").click();
    expect([document.activeElement, input.selectionStart, input.selectionEnd]).toEqual([input, 3, 3]);
    // Once the focus is there, the caret stays where it is.
    input.setSelectionRange(1, 2);
    $("#prefix").click();
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 2]);
    // The focus must not leave the text for a moment, or the keyboard of a phone would close.
    expect([press($("#prefix")), press(button), press(input)]).toEqual([true, true, false]);
  });

  it("tells the decoration about the focus, and keeps the input meanwhile", () => {
    field({ decorationBox: (text, { isFocused, isEnabled }) => { if (isFocused) BasicText("focused"); text(); BasicText(String(isEnabled)); } });
    const input = $("input");
    input.focus();
    flushSync();
    expect([box.textContent, $("input"), document.activeElement]).toEqual(["focusedtrue", input, input]);
    input.blur();
    flushSync();
    expect(box.textContent).toBe("true");
  });

  it("BasicSecureTextField shows and hides the characters", () => {
    const value = mutableStateOf("secret");
    show(() => BasicSecureTextField({
      label: "Password", value: value.value, onValueChange: (v) => (value.value = v),
      decorationBox: (text, { isVisible, toggleVisibility }) => {
        text();
        Element("button", { attrs: { type: "button", "aria-pressed": String(isVisible) }, on: { click: toggleVisibility }, text: "Show" });
      },
    }));
    const [input, button] = [$("input"), $<HTMLButtonElement>("button")];
    expect([input.type, input.getAttribute("spellcheck")]).toEqual(["password", "false"]);
    button.click();
    flushSync();
    expect([input.type, input.value, button.getAttribute("aria-pressed")]).toEqual(["text", "secret", "true"]);
    app!.dispose();
    show(() => BasicSecureTextField({ value: "a", onValueChange: nothing, visible: true }));
    expect($("input").type).toBe("text");
  });

  it("BasicTextArea counts its rows without the padding", () => {
    const css = cssOf(() => BasicTextArea({ value: "", onValueChange: nothing, autoGrow: true, rows: 2, maxRows: 5, verticalPadding: 24 }));
    expect(css).toContain("field-sizing:content");
    expect(css).toContain("min-height:calc(2 * 1lh + 24px)");
    expect(css).toContain("max-height:calc(5 * 1lh + 24px)");
  });
});

describe("label and message", () => {
  const error = mutableStateOf<string | null>(null);
  const App = () => {
    const field = rememberField({ label: "Email", error: error.value, supportingText: "For the receipt" });
    BasicFieldLabel(field);
    BasicTextField({ field, value: "", onValueChange: nothing });
    BasicFieldMessage(field);
  };
  beforeEach(() => { error.value = null; });

  it("are connected with the field", () => {
    show(App);
    const [input, label, message] = [$("input"), $<HTMLLabelElement>("label"), $("p")];
    expect([label.htmlFor, input.getAttribute("aria-labelledby"), input.getAttribute("aria-describedby")]).toEqual([input.id, label.id, message.id]);
    expect([message.textContent, message.hasAttribute("role"), input.hasAttribute("aria-invalid")]).toEqual(["For the receipt", false, false]);
    error.value = "Not an email address";
    flushSync();
    const alert = $("[role=alert]");
    expect([alert.textContent, alert.id, input.getAttribute("aria-invalid")]).toEqual(["Not an email address", message.id, "true"]);
    // An element that only becomes an alert is often not read.
    expect(alert).not.toBe(message);
    expect(box.querySelectorAll("p")).toHaveLength(1);
  });

  it("point at nothing that is not there", () => {
    show(() => BasicTextField({ field: rememberField({ label: "a" }), value: "", onValueChange: nothing }));
    expect($("input").hasAttribute("aria-describedby")).toBe(false);
  });

  it("work for a control of any kind", () => {
    show(() => {
      const field = rememberField({ label: "Terms", error: "Needed" });
      Element("input", { modifier: field.controlModifier, attrs: { type: "checkbox" } });
      BasicFieldLabel(field);
      BasicFieldMessage(field);
    });
    expect($<HTMLLabelElement>("label").control).toBe($("input"));
    expect([$("input").getAttribute("aria-invalid"), $("input").getAttribute("aria-describedby")]).toEqual(["true", $("p").id]);
  });

  it("Form takes people to the first error", () => {
    show(() => Form({ onSubmit: () => { error.value = "Missing"; } }, App));
    $("form").dispatchEvent(new Event("submit", { cancelable: true }));
    expect(document.activeElement).toBe($("input"));
  });

  it("are taken over from exported HTML without changes", () => {
    error.value = "Missing";
    const { html } = renderToString(App);
    box.innerHTML = html;
    const alert = $("[role=alert]");
    show(App);
    expect([box.innerHTML, $("[role=alert]")]).toEqual([html, alert]);
  });
});

describe("fields drawn by an app", () => {
  it("one with only a line below", () => {
    const value = mutableStateOf("");
    show(() => UnderlinedField({ label: "Name", value: value.value, onValueChange: (v) => (value.value = v), error: value.value ? null : "Needed" }));
    const input = $("input");
    expect([$<HTMLLabelElement>("label").control, $("[role=alert]").textContent]).toEqual([input, "Needed"]);
    type(input, "Ada");
    expect([value.value, $("input"), $("[role=alert]")]).toEqual(["Ada", input, null]);
  });

  it("one with a label that floats", () => {
    const value = mutableStateOf("");
    const App = () => FloatingLabelField({ label: "City", value: value.value, onValueChange: (v) => (value.value = v) });
    show(App);
    const [input, label] = [$("input"), $<HTMLLabelElement>("label")];
    const resting = label.className;
    label.click();
    input.focus();
    flushSync();
    const floating = label.className;
    expect(floating).not.toBe(resting);
    type(input, "Paris");
    input.blur();
    flushSync();
    expect(label.className).toBe(floating);
    type(input, "");
    expect(label.className).toBe(resting);
    expect(label.control).toBe(input);
  });

  it("one to search with, and a button that clears it", () => {
    const value = mutableStateOf("tea");
    const search = vi.fn();
    show(() => SearchField({ value: value.value, onValueChange: (v) => (value.value = v), onSearch: search }));
    const input = $("input");
    expect([input.getAttribute("aria-label"), box.querySelectorAll("input,select,textarea").length]).toEqual(["Search", 1]);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(search).toHaveBeenCalledOnce();
    $<HTMLButtonElement>("button").focus();
    $<HTMLButtonElement>("button").click();
    flushSync();
    // The button is gone, so the focus goes to the text instead of getting lost.
    expect([value.value, $("button"), document.activeElement]).toEqual(["", null, input]);
  });
});
