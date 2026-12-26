import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mutableStateOf, renderComposable, type Composition, type Step } from "../src/framework.ts";
import { accepted, readNumber, stepped, writeNumber } from "../src/basic/steps/number-steps.ts";
import { NumberStepper, Stepper, type NumberStepperProps, type StepperProps } from "../src/ui/index.ts";

let app: Composition | undefined;
let box: HTMLElement;
beforeEach(() => {
  box = document.createElement("div");
  document.body.append(box);
});
afterEach(() => {
  app?.dispose();
  box.remove();
  vi.useRealTimers();
});

const steps: Step[] = [{ label: "Cart" }, { label: "Address" }, { label: "Gift", optional: true }, { label: "Payment" }];

describe("Stepper", () => {
  const show = (p: Partial<StepperProps> = {}) => { app = renderComposable(box, () => Stepper({ label: "Order", steps, current: 2, ...p })); };
  const heads = () => [...box.querySelectorAll("li")].map((li) => li.firstElementChild!);

  it("is a list that says what is done, open, and optional", () => {
    show();
    expect(box.querySelector("nav")!.getAttribute("aria-label")).toBe("Order");
    expect(heads().map((el) => [el.localName, el.getAttribute("aria-current"), /, (.*)$/.exec(el.textContent!)?.[1]])).toEqual([
      ["div", null, "done"], ["div", null, "done"], ["div", "step", "optional"], ["div", null, undefined],
    ]);
  });
  it.each([["back", [0, 1]], ["free", [0, 1, 3]], ["none", []]] as const)("%s decides which steps are buttons", (navigation, buttons) => {
    show({ navigation, onStepClick: () => {} });
    expect(heads().flatMap((el, i) => (el.localName === "button" ? [i] : []))).toEqual(buttons);
  });
  it("leaves a step out that is switched off, and marks one that is wrong", () => {
    show({ steps: [{ label: "Cart", enabled: false }, { label: "Address", status: "error" }, ...steps.slice(2)], onStepClick: () => {}, labels: { error: "fehlerhaft" } });
    expect(heads().map((el) => el.localName)).toEqual(["div", "button", "div", "div"]);
    expect(heads()[1].textContent).toContain(", fehlerhaft");
  });
  it("goes back and keeps the focus on the open step", () => {
    const at = mutableStateOf(2);
    app = renderComposable(box, () => Stepper({ label: "Order", steps, current: at.value, onStepClick: (i) => { at.value = i; } }));
    const button = box.querySelector<HTMLElement>("button")!;
    button.focus();
    button.click();
    flushSync();
    expect([at.value, document.activeElement?.getAttribute("aria-current")]).toEqual([0, "step"]);
  });
  it("everything is done after the last one", () => {
    show({ current: 4 });
    expect(box.querySelectorAll("[data-k-step-mark=done]").length).toBe(4);
    expect(box.querySelector("[aria-current]")).toBeNull();
  });
  it("draws the content of the open step, in its item when it is vertical", () => {
    app = renderComposable(box, () => Stepper({ label: "Order", steps, current: 1, orientation: "vertical" }, (i) => { document.title = `step ${i}`; }));
    expect(document.title).toBe("step 1");
  });
});

describe("numbers", () => {
  it("steps without the errors of binary numbers, and from uneven values to the next even one", () => {
    expect([stepped(0.2, 1, { step: 0.1 }), stepped(7, 1, { step: 5 }), stepped(7, -1, { step: 5 }), stepped(1, 1, { step: 3, min: 1 }), stepped(9, 1, { max: 9 }), stepped(5, -10, { min: 0 }), stepped(1e-7, 1, { step: 1e-7 })])
      .toEqual([0.3, 10, 5, 4, 9, 0, 2e-7]);
    expect([accepted(1.6, {}), accepted(7, { step: 5 }), accepted(99, { max: 10 }), accepted(0.123, { step: 0.01 })]).toEqual([2, 7, 10, 0.12]);
  });
  it.each([
    ["1,5", "id", 1.5], ["1.5", "id", 1.5], ["1.000", "id", 1000], ["1.000", "en", 1], ["1,000", "en", 1000], ["1.000.000,5", "id", 1000000.5], ["1,000,000.5", "en", 1000000.5],
    ["\u22123", "en", -3], ["٣٫٥", "ar-EG", 3.5], ["12 000", "fr", 12000], [".5", "en", 0.5], ["", "en", null], ["-", "en", null], ["1.2.3", "en", null],
  ])("reads %s in %s as %s", (text, locale, value) => expect(readNumber(text, locale)).toBe(value));
  it("writes them as the language does", () => expect([writeNumber(1.5, "id"), writeNumber(-0.25, "en"), writeNumber(1e-7, "en")]).toEqual(["1,5", "-0.25", "0.0000001"]));
});

describe("NumberStepper", () => {
  const value = mutableStateOf(2);
  const show = (p: Partial<NumberStepperProps> = {}) => {
    value.value = 2;
    app = renderComposable(box, () => NumberStepper({ label: "Guests", value: value.value, onValueChange: (next) => { value.value = next; }, min: 1, max: 30, name: "guests", ...p }));
  };
  const input = () => box.querySelector<HTMLInputElement>("[role=spinbutton]")!;
  const buttons = () => [...box.querySelectorAll("button")];
  const press = (key: string, init: KeyboardEventInit = {}) => {
    input().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
    flushSync();
    return value.value;
  };
  const type = (text: string) => {
    input().value = text;
    input().dispatchEvent(new InputEvent("input", { bubbles: true }));
    flushSync();
  };

  it("is a spin button with a name and limits", () => {
    show({ valueText: (n) => `${n} guests` });
    expect(["aria-valuenow", "aria-valuemin", "aria-valuemax", "aria-valuetext", "inputmode"].map((name) => input().getAttribute(name))).toEqual(["2", "1", "30", "2 guests", "numeric"]);
    expect(document.getElementById(input().getAttribute("aria-labelledby")!)!.textContent).toBe("Guests");
    expect(buttons().map((b) => [b.getAttribute("aria-label"), b.tabIndex])).toEqual([["Decrease", -1], ["Increase", -1]]);
  });
  it("listens to the keys", () => {
    show();
    expect([press("ArrowUp"), press("ArrowDown"), press("PageUp"), press("PageDown"), press("End"), press("ArrowUp"), press("Home")]).toEqual([3, 2, 12, 2, 30, 30, 1]);
  });
  it("takes typing, and keeps to the limits once it is done", () => {
    show();
    type("7");
    expect(value.value).toBe(7);
    type("70");
    expect([value.value, input().value]).toEqual([7, "70"]);
    press("Enter");
    expect([value.value, input().value]).toEqual([30, "30"]);
    type("");
    input().dispatchEvent(new FocusEvent("blur"));
    flushSync();
    expect([value.value, input().value]).toEqual([30, "30"]);
  });
  it("goes on while a button is held, and stops at the end", () => {
    vi.useFakeTimers();
    show({ max: 5 });
    const [, more] = buttons();
    more.dispatchEvent(new PointerEvent("pointerdown", { button: 0, isPrimary: true, bubbles: true }));
    vi.advanceTimersByTime(399);
    expect(value.value).toBe(2);
    vi.advanceTimersByTime(200);
    expect(value.value).toBeGreaterThan(2);
    vi.advanceTimersByTime(5000);
    flushSync();
    expect([value.value, more.getAttribute("aria-disabled"), more.disabled]).toEqual([5, "true", false]);
    more.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    more.click();
    expect(value.value).toBe(5);
    buttons()[0].click();
    expect(value.value).toBe(4);
  });
  it("sends a number that every server can read", () => {
    show({ locale: "id", step: 0.5 });
    press("ArrowUp");
    expect([input().value, box.querySelector<HTMLInputElement>("input[type=hidden]")!.value]).toEqual(["2,5", "2.5"]);
  });
  it("does nothing while it is switched off or only shows", () => {
    show({ readOnly: true });
    expect(press("ArrowUp")).toBe(2);
    expect(buttons().every((b) => b.disabled)).toBe(true);
  });
});
