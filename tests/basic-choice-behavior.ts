/** What people who use the keyboard or a screen reader rely on. Every function takes a component, so a styled one and its Basic sibling pass the same tests. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Element as Tag, flushSync, mutableStateOf, renderComposable, renderToString, type Composition, type Content, type ToggleableState } from "../src/framework.ts";

export const screen = () => {
  let box!: HTMLElement;
  let app: Composition | undefined;
  beforeEach(() => {
    box = document.createElement("div");
    document.body.append(box);
  });
  afterEach(() => {
    app?.dispose();
    app = undefined;
    box.remove();
    vi.useRealTimers();
  });
  return {
    show: (content: Content) => { app = renderComposable(box, content); },
    $: <E extends HTMLElement = HTMLInputElement>(selector: string) => box.querySelector<E>(selector)!,
    $$: <E extends HTMLElement = HTMLInputElement>(selector: string) => [...box.querySelectorAll<E>(selector)],
    /** The page as it was exported, taken over by the browser. Which spaces a style has does not matter. */
    takeOver: (content: Content) => {
      const read = () => box.innerHTML.replace(/ style="([^"]*)"/g, (_, style: string) => ` style="${style.replace(/\s|;$/g, "")}"`);
      box.innerHTML = renderToString(content).html;
      const before = read();
      app = renderComposable(box, content);
      return { before, after: read() };
    },
  };
};
export const press = (el: Element, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  return event;
};
export const pointer = (el: Element, type: string, at: { x?: number; y?: number } = {}) =>
  el.dispatchEvent(new PointerEvent(`pointer${type}`, { clientX: at.x ?? 0, clientY: at.y ?? 0, isPrimary: true, pointerId: 1, button: 0, bubbles: true }));
/** What a screen reader calls it. */
export const nameOf = (el: HTMLElement): string =>
  (el.getAttribute("aria-label") ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.closest("label")?.textContent ?? el.textContent ?? "").trim();
const set = (input: HTMLInputElement | HTMLSelectElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  flushSync();
};

const { show, $, $$, takeOver } = screen();

interface ButtonCase { text: string; onClick?: () => void; enabled?: boolean; type?: "button" | "submit"; loading?: boolean; loadingLabel?: string }
export const behavesLikeButton = (name: string, Component: (p: ButtonCase) => void): void => void describe(`${name} as a button`, () => {
  it("is a real button that does not submit a form by accident", () => {
    const click = vi.fn();
    show(() => Component({ text: "Save", onClick: click }));
    expect([$("button").type, nameOf($("button")), $$("button").length]).toEqual(["button", "Save", 1]);
    $("button").click();
    expect(click).toHaveBeenCalledOnce();
  });
  it("cannot be pressed when it is off", () => {
    const click = vi.fn();
    show(() => Component({ text: "Save", onClick: click, enabled: false }));
    $("button").click();
    expect([$<HTMLButtonElement>("button").disabled, click.mock.calls.length]).toEqual([true, 0]);
  });
  it("keeps the focus while loading, announces it, and ignores presses", () => {
    const loading = mutableStateOf(false);
    const [click, submit] = [vi.fn(() => { loading.value = true; }), vi.fn((e: Event) => e.preventDefault())];
    show(() => Tag("form", { on: { submit } }, () => Component({ text: "Save", type: "submit", onClick: click, loading: loading.value, loadingLabel: "Saving" })));
    const button = $("button");
    button.focus();
    button.click();
    flushSync();
    button.click();
    expect([click.mock.calls.length, submit.mock.calls.length, document.activeElement === button]).toEqual([1, 1, true]);
    expect([button.getAttribute("aria-busy"), button.getAttribute("aria-disabled"), button.disabled]).toEqual(["true", "true", false]);
    expect($("[role=status]").textContent).toBe("Saving");
    loading.value = false;
    flushSync();
    expect([$("button") === button, button.hasAttribute("aria-busy"), $("[role=status]").textContent]).toEqual([true, false, ""]);
  });
});

interface CheckedCase { label: string; checked: boolean; onCheckedChange: (checked: boolean) => void; enabled?: boolean; name?: string }
export const behavesLikeToggleButton = (name: string, Component: (p: CheckedCase) => void): void => void describe(`${name} as a toggle button`, () => {
  it("says whether it is pressed and asks for the opposite", () => {
    const on = mutableStateOf(false);
    show(() => Component({ label: "Follow", checked: on.value, onCheckedChange: (v) => (on.value = v) }));
    expect([$("button").getAttribute("aria-pressed"), nameOf($("button"))]).toEqual(["false", "Follow"]);
    $("button").click();
    flushSync();
    expect([$("button").getAttribute("aria-pressed"), on.value]).toEqual(["true", true]);
  });
});

export const behavesLikeCheckbox = (name: string, Component: (p: CheckedCase) => void): void => void describe(`${name} as a checkbox`, () => {
  it("is a native checkbox with a name", () => {
    const on = mutableStateOf(false);
    show(() => Component({ label: "Agree", checked: on.value, onCheckedChange: (v) => (on.value = v), name: "agree" }));
    expect([$("input").type, $("input").name, nameOf($("input")), $("input").tabIndex]).toEqual(["checkbox", "agree", "Agree", 0]);
    $("input").click();
    flushSync();
    expect([on.value, $("input").checked]).toEqual([true, true]);
  });
  it("follows the app when it says no", () => {
    show(() => Component({ label: "Agree", checked: false, onCheckedChange: () => {} }));
    $("input").click();
    expect($("input").checked).toBe(false);
  });
  it("can be off", () => {
    const change = vi.fn();
    show(() => Component({ label: "Agree", checked: false, onCheckedChange: change, enabled: false }));
    $("input").click();
    expect([$("input").disabled, change.mock.calls.length]).toEqual([true, 0]);
  });
});

export const behavesLikeSwitch = (name: string, Component: (p: CheckedCase) => void): void => void describe(`${name} as a switch`, () => {
  const isOn = () => ($("[role=switch]").getAttribute("aria-checked") ?? String($("[role=switch]").checked)) === "true";
  it("calls itself a switch, has a name, and says whether it is on", () => {
    const on = mutableStateOf(false);
    show(() => Component({ label: "Sound", checked: on.value, onCheckedChange: (v) => (on.value = v) }));
    expect([nameOf($("[role=switch]")), $("[role=switch]").tabIndex, isOn()]).toEqual(["Sound", 0, false]);
    $("[role=switch]").click();
    flushSync();
    expect([on.value, isOn()]).toEqual([true, true]);
  });
  it("can be off", () => {
    const change = vi.fn();
    show(() => Component({ label: "Sound", checked: true, onCheckedChange: change, enabled: false }));
    $("[role=switch]").click();
    expect([$("[role=switch]").disabled, isOn(), change.mock.calls.length]).toEqual([true, true, 0]);
  });
});

interface TriStateCase { label: string; state: ToggleableState; onClick: () => void }
export const behavesLikeTriState = (name: string, Component: (p: TriStateCase) => void): void => void describe(`${name} as a checkbox for a group`, () => {
  it("shows that only some are on, also after a click that changes nothing", () => {
    const state = mutableStateOf<ToggleableState>("indeterminate");
    const click = vi.fn();
    show(() => Component({ label: "All", state: state.value, onClick: click }));
    expect([$("input").indeterminate, nameOf($("input"))]).toEqual([true, "All"]);
    $("input").click();
    expect([click.mock.calls.length, $("input").indeterminate, $("input").checked]).toEqual([1, true, false]);
    state.value = "on";
    flushSync();
    expect([$("input").indeterminate, $("input").checked]).toEqual([false, true]);
  });
});

interface ChoiceCase { label: string; value: string; onValueChange: (value: string) => void; options: { value: string; label: string }[]; enabled?: boolean }
const options = [{ value: "a", label: "Apple" }, { value: "b", label: "Banana" }, { value: "c", label: "Cherry" }];
export const behavesLikeRadioGroup = (name: string, Component: (p: ChoiceCase) => void): void => void describe(`${name} as a radio group`, () => {
  const chosen = () => $$("input").filter((x) => x.checked).map((x) => x.value);
  it("is a named group of native radio buttons, so the arrow keys work", () => {
    const value = mutableStateOf("b");
    show(() => Component({ label: "Fruit", value: value.value, onValueChange: (v) => (value.value = v), options }));
    const group = $("fieldset");
    expect(group.getAttribute("aria-label") ?? group.querySelector("legend")?.textContent).toBe("Fruit");
    expect([$$("input").map((x) => x.type), new Set($$("input").map((x) => x.name)).size, $$("input").map(nameOf)])
      .toEqual([["radio", "radio", "radio"], 1, ["Apple", "Banana", "Cherry"]]);
    $("input[value=c]").click();
    flushSync();
    expect([value.value, chosen()]).toEqual(["c", ["c"]]);
  });
  it("keeps the old choice when the app says no", () => {
    show(() => Component({ label: "Fruit", value: "a", onValueChange: () => {}, options }));
    $("input[value=c]").click();
    expect(chosen()).toEqual(["a"]);
  });
  it("can be off as a whole", () => {
    show(() => Component({ label: "Fruit", value: "a", onValueChange: () => {}, options, enabled: false }));
    expect($<HTMLFieldSetElement>("fieldset").disabled).toBe(true);
  });
});

export const behavesLikeSelect = (name: string, Component: (p: ChoiceCase) => void): void => void describe(`${name} as a select`, () => {
  it("is a native <select> with a name, right in exported HTML too", () => {
    const value = mutableStateOf("b");
    const App = () => Component({ label: "Fruit", value: value.value, onValueChange: (v) => (value.value = v), options });
    expect(renderToString(App).html).toContain('<option value="b" selected>Banana</option>');
    show(App);
    const select = $<HTMLSelectElement>("select");
    expect([select.value, nameOf(select).startsWith("Fruit"), $$("select").length]).toEqual(["b", true, 1]);
    set(select, "c");
    expect(value.value).toBe("c");
  });
  it("can be off", () => {
    show(() => Component({ label: "Fruit", value: "b", onValueChange: () => {}, options, enabled: false }));
    expect($<HTMLSelectElement>("select").disabled).toBe(true);
  });
});

interface SliderCase { label: string; value: number; onValueChange: (value: number) => void; min?: number; max?: number; step?: number; valueText?: string; enabled?: boolean }
export const behavesLikeSlider = (name: string, Component: (p: SliderCase) => void, orientation: "vertical" | null = null): void => void describe(`${name} as a slider`, () => {
  it("is a native slider that says its name and value", () => {
    const value = mutableStateOf(30);
    show(() => Component({ label: "Rain", value: value.value, onValueChange: (v) => (value.value = v), min: 10, max: 90, step: 5, valueText: `${value.value} mm` }));
    const input = $("input");
    expect([input.type, input.min, input.max, input.step, input.value]).toEqual(["range", "10", "90", "5", "30"]);
    expect([nameOf(input), input.getAttribute("aria-valuetext"), input.getAttribute("aria-orientation")]).toEqual(["Rain", "30 mm", orientation]);
    set(input, "45");
    expect([value.value, input.getAttribute("aria-valuetext")]).toEqual([45, "45 mm"]);
  });
  it("follows the app when it says no, and can be off", () => {
    show(() => Component({ label: "Rain", value: 30, onValueChange: () => {}, enabled: false }));
    set($("input"), "45");
    expect([$("input").value, $("input").disabled]).toEqual(["30", true]);
  });
  if (orientation === null) {
    it("has more to the left in languages written from right to left", () => {
      const value = mutableStateOf(30);
      show(() => Component({ label: "Rain", value: value.value, onValueChange: (v) => (value.value = v) }));
      const input = $("input");
      expect(press(input, "ArrowLeft").defaultPrevented).toBe(false);
      // happy-dom does not know the steps of a slider.
      input.stepUp = () => { input.value = String(Number(input.value) + 1); };
      input.stepDown = () => { input.value = String(Number(input.value) - 1); };
      input.style.setProperty("direction", "rtl");
      press(input, "ArrowLeft");
      flushSync();
      expect(value.value).toBe(31);
      press(input, "ArrowRight");
      expect(value.value).toBe(30);
    });
  }
});

interface RangeCase {
  label: string; startLabel: string; endLabel: string; value: { start: number; end: number }; onValueChange: (value: { start: number; end: number }) => void;
  onValueChangeFinished?: (value: { start: number; end: number }) => void; step?: number; minDistance?: number; valueText?: (value: number) => string;
}
/** Handles of 20px on a track of 120px, so a value is as many px from the start, plus 10. */
export const behavesLikeRangeSlider = (name: string, Component: (p: RangeCase) => void): void => void describe(`${name} as a slider with two ends`, () => {
  const value = mutableStateOf({ start: 20, end: 60 });
  const finished = vi.fn();
  const start = () => {
    value.value = { start: 20, end: 60 };
    finished.mockClear();
    show(() => Component({
      label: "Price", startLabel: "Lowest", endLabel: "Highest", value: value.value, onValueChange: (v) => (value.value = v), onValueChangeFinished: finished,
      step: 10, minDistance: 20, valueText: (v) => `${v} k`,
    }));
    const track = $("input").parentElement!;
    Object.defineProperty(track, "offsetWidth", { value: 120 });
    track.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 44 }) as DOMRect;
    return track;
  };
  it("is a named group with two named native sliders that keep their distance", () => {
    start();
    expect($("[role=group]").getAttribute("aria-label")).toBe("Price");
    expect($$("input").map((x) => [x.type, nameOf(x), x.getAttribute("aria-valuetext")])).toEqual([["range", "Lowest", "20 k"], ["range", "Highest", "60 k"]]);
    set($("input"), "50");
    expect([value.value, $("input").value]).toEqual([{ start: 40, end: 60 }, "40"]);
    expect(finished).toHaveBeenLastCalledWith({ start: 40, end: 60 });
  });
  it("moves the end next to the pointer and gives it the focus", () => {
    const track = start();
    pointer(track, "down", { x: 100 });
    flushSync();
    expect([value.value, document.activeElement === $$("input")[1]]).toEqual([{ start: 20, end: 90 }, true]);
    pointer(track, "move", { x: 0 });
    pointer(track, "up", { x: 0 });
    expect(value.value).toEqual({ start: 20, end: 40 });
    expect(finished).toHaveBeenLastCalledWith({ start: 20, end: 40 });
  });
  it("goes back when a finger turns out to scroll the page", () => {
    const track = start();
    pointer(track, "down", { x: 100 });
    flushSync();
    pointer(track, "cancel");
    expect(value.value).toEqual({ start: 20, end: 60 });
  });
});

interface TabsCase { label: string; tabs: { id: string; label: string; enabled?: boolean }[]; selected: string; onSelect: (id: string) => void }
export const behavesLikeTabs = (name: string, Component: (p: TabsCase, panel: (id: string) => void) => void): void => void describe(`${name} as tabs`, () => {
  const tabs = [{ id: "a", label: "A" }, { id: "b", label: "B", enabled: false }, { id: "c", label: "C" }, { id: "d", label: "D" }];
  const tab = mutableStateOf("a");
  const start = () => {
    tab.value = "a";
    show(() => Component({ label: "Plans", tabs, selected: tab.value, onSelect: (id) => (tab.value = id) }, (id) => Tag("p", { text: `panel ${id}` })));
  };
  const chosen = () => $("[aria-selected=true]");
  const go = (key: string, init?: KeyboardEventInit) => {
    const event = press(document.activeElement!, key, init);
    flushSync();
    return event;
  };
  it("link the tabs and the panel, with one Tab stop for all tabs", () => {
    start();
    expect([$("[role=tablist]").getAttribute("aria-label"), $$("[role=tab]").map((x) => x.tabIndex)]).toEqual(["Plans", [0, -1, -1, -1]]);
    const panel = $("[role=tabpanel]");
    expect([panel.textContent, panel.getAttribute("aria-labelledby"), chosen().getAttribute("aria-controls"), panel.tabIndex]).toEqual(["panel a", chosen().id, panel.id, 0]);
    $$("[role=tab]")[2].click();
    flushSync();
    expect([$("[role=tabpanel]").textContent, $("[role=tabpanel]").getAttribute("aria-labelledby")]).toEqual(["panel c", chosen().id]);
  });
  it("move with the arrow keys, Home, and End, past what is off and around the ends", () => {
    start();
    chosen().focus();
    const seen = ["ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"].map((key) => {
      go(key);
      expect(document.activeElement).toBe(chosen());
      return tab.value;
    });
    expect(seen).toEqual(["c", "d", "a", "d", "a", "d"]);
  });
  it("leave the shortcuts of the browser alone", () => {
    start();
    chosen().focus();
    expect([go("ArrowRight", { altKey: true }).defaultPrevented, tab.value]).toEqual([false, "a"]);
  });
  it("follow the reading direction", () => {
    start();
    $("[role=tablist]").style.setProperty("direction", "rtl");
    chosen().focus();
    go("ArrowLeft");
    expect(tab.value).toBe("c");
  });
});

interface DisclosureCase { title: string; initiallyOpen?: boolean; group?: string }
export const behavesLikeDisclosure = (name: string, Component: (p: DisclosureCase, content: Content) => void): void => void describe(`${name} as something that opens`, () => {
  it("is a <details>, so it works without JavaScript and in the search of the browser", () => {
    show(() => Component({ title: "Question", group: "faq", initiallyOpen: true }, () => Tag("p", { text: "Answer" })));
    const details = $<HTMLDetailsElement>("details");
    expect([details.open, details.getAttribute("name"), details.firstElementChild!.localName, $("summary").textContent]).toEqual([true, "faq", "summary", "Question"]);
    expect(details.textContent).toBe("QuestionAnswer");
  });
  it("leaves open what someone opened before the page came to life", () => {
    const App = () => Component({ title: "Question" }, () => Tag("p", { text: "Answer" }));
    const { before, after } = takeOver(App);
    expect(after).toBe(before);
  });
});
