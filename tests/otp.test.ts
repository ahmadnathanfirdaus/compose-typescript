import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushSync, mutableStateOf, renderComposable, type Composition } from "../src/framework.ts";
import { OtpField, type OtpFieldProps } from "../src/ui/index.ts";

let app: Composition | undefined;
let box: HTMLElement;
const value = mutableStateOf("");
let completed: string[] = [];
beforeEach(() => {
  box = document.createElement("div");
  document.body.append(box);
  completed = [];
});
afterEach(() => {
  app?.dispose();
  box.remove();
});
const show = (start = "", p: Partial<OtpFieldProps> = {}) => {
  value.value = start;
  app = renderComposable(box, () => OtpField({ label: "Code", value: value.value, onValueChange: (next) => { value.value = next; }, onComplete: (code) => completed.push(code), ...p }));
};
const input = () => box.querySelector("input")!;
const cells = () => [...box.querySelectorAll("[data-k-otp-cell]")];
const active = () => cells().findIndex((cell) => cell.hasAttribute("data-k-otp-active"));
const type = (text: string, caret = text.length) => {
  input().value = text;
  input().setSelectionRange(caret, caret);
  input().dispatchEvent(new InputEvent("input", { bubbles: true }));
  flushSync();
};
const press = (key: string) => {
  input().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  input().dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
  flushSync();
};
const paste = (text: string) => {
  const e = new Event("paste", { bubbles: true, cancelable: true });
  Object.assign(e, { clipboardData: { getData: () => text } });
  input().dispatchEvent(e);
  flushSync();
};

describe("OtpField", () => {
  it("is one field that phones fill in from a message", () => {
    show("12");
    expect(box.querySelectorAll("input").length).toBe(1);
    expect(["type", "inputmode", "autocomplete", "maxlength"].map((name) => input().getAttribute(name))).toEqual(["text", "numeric", "one-time-code", null]);
    expect(document.getElementById(input().getAttribute("aria-labelledby")!)!.textContent).toBe("Code");
    expect(cells().map((cell) => [cell.textContent, cell.getAttribute("aria-hidden")])).toEqual(["1", "2", "", "", "", ""].map((text) => [text, "true"]));
  });
  it("takes digits only, and says when it is complete", () => {
    show();
    type("12a3");
    expect(value.value).toBe("123");
    type("１２３456789");
    expect([value.value, completed]).toEqual(["123456", ["123456"]]);
  });
  it("takes letters as capitals", () => {
    show("", { accepts: "letters", length: 4 });
    type("ab-1c");
    expect(value.value).toBe("AB1C");
  });
  it("takes a pasted code with signs in it, wherever the focus is", () => {
    show("99", { groups: [3, 3] });
    input().focus();
    paste(" 123-456 ");
    expect([value.value, completed]).toEqual(["123456", ["123456"]]);
    press("Home");
    paste("77");
    expect(value.value).toBe("773456");
    paste("abc");
    expect(value.value).toBe("773456");
  });
  it("moves with the arrow keys and deletes towards the start", () => {
    show("1234");
    input().focus();
    press("End");
    expect(active()).toBe(4);
    press("ArrowLeft");
    press("ArrowLeft");
    expect([active(), input().selectionStart, input().selectionEnd]).toEqual([2, 2, 3]);
    press("Backspace");
    expect([value.value, active()]).toEqual(["124", 1]);
    press("Home");
    expect(active()).toBe(0);
    input().blur();
    flushSync();
    expect(active()).toBe(-1);
  });
  it("puts a sign between groups that nobody has to type", () => {
    show("", { groups: [3, 3] });
    const row = box.querySelector("[data-k-otp]")!;
    expect([...row.children].map((el) => (el.hasAttribute("data-k-otp-cell") ? "0" : el.localName === "input" ? "" : "-")).join("")).toBe("000-000");
  });
  it("hides a PIN", () => {
    show("12", { masked: true, length: 4 });
    expect([input().type, cells()[0].textContent]).toEqual(["password", "\u2022"]);
  });
  it("says what is wrong", () => {
    show("1", { error: "Not right" });
    expect([input().getAttribute("aria-invalid"), document.getElementById(input().getAttribute("aria-describedby")!)!.textContent]).toEqual(["true", "Not right"]);
  });
});
