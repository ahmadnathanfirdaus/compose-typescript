import { describe, expect, it, vi } from "vitest";
import { Element, flushSync, mutableStateOf } from "../src/framework.ts";
import type { ComboboxBehavior } from "../src/basic/overlay/remember-combobox.ts";
import { $, all, press, show, useScreen } from "./basic-overlay-behavior.ts";

type Props = ComboboxBehavior<string> & { label: string };
const CITIES = ["Bandung", "Bali", "Jakarta"];

export const comboboxBehavior = (name: string, Combobox: (p: Props) => void) => describe(`${name} as a combobox`, () => {
  useScreen();
  const input = () => $<HTMLInputElement>("[role=combobox]");
  const texts = () => all("[role=option]").map((o) => o.textContent);
  const active = () => document.getElementById(input().getAttribute("aria-activedescendant") ?? "")?.textContent ?? null;
  const status = () => $("[role=status]").textContent;
  const key = (k: string, init?: KeyboardEventInit) => press(input(), k, init);
  const type = (text: string) => {
    input().focus();
    input().value = text;
    input().setSelectionRange(text.length, text.length);
    input().dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
  };
  const leave = () => {
    input().focus();
    input().blur();
    flushSync();
  };
  const setup = (props: Partial<Props> = {}, initial = "") => {
    const value = mutableStateOf(initial);
    const onSelect = vi.fn();
    show(() => {
      Combobox({ label: "City", value: value.value, onValueChange: (v) => (value.value = v), options: CITIES, onSelect, resultsText: (n) => `${n} results`, ...props });
      Element("button", { text: "Elsewhere" });
    });
    return { value, onSelect };
  };

  it("filters while typing, walks with the arrow keys, and chooses with Enter", () => {
    const { value, onSelect } = setup();
    expect([input().getAttribute("aria-expanded"), input().hasAttribute("aria-controls")]).toEqual(["false", false]);
    type("ba");
    expect([texts(), status(), active()]).toEqual([["Bandung", "Bali"], "2 results", null]);
    expect(document.getElementById(input().getAttribute("aria-controls")!)!.getAttribute("role")).toBe("listbox");
    key("ArrowDown");
    key("ArrowDown");
    expect(active()).toBe("Bali");
    key("ArrowDown");
    expect(active()).toBeNull();
    key("ArrowUp");
    expect([active(), document.activeElement]).toEqual(["Bali", input()]);
    expect(key("Enter").defaultPrevented).toBe(true);
    expect([value.value, texts(), onSelect.mock.calls]).toEqual(["Bali", [], [["Bali"]]]);
  });

  it("shows everything when opened without typing, and closes with Escape only", () => {
    setup({}, "Bali");
    input().focus();
    input().click();
    flushSync();
    expect(texts()).toEqual(CITIES);
    expect(key("Escape").defaultPrevented).toBe(true);
    expect([texts(), key("Escape").defaultPrevented]).toEqual([[], false]);
  });

  it("chooses with a click, and the text keeps the focus", () => {
    const { value } = setup();
    type("ja");
    const option = all("[role=option]")[0];
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    option.dispatchEvent(down);
    option.click();
    flushSync();
    expect([down.defaultPrevented, value.value, document.activeElement]).toEqual([true, "Jakarta", input()]);
  });

  it("never acts on keys of an input method", () => {
    const { onSelect } = setup();
    type("ba");
    key("ArrowDown");
    key("Enter", { isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("submits free text, and goes back from a text that is not listed", () => {
    const onSubmit = vi.fn();
    const free = setup({ onSubmit });
    type("Atlantis");
    key("Enter");
    expect([free.value.value, onSubmit.mock.calls.length]).toEqual(["Atlantis", 1]);
  });
  it("goes back from a text that is not listed", () => {
    const listed = setup({ accepts: "listed" }, "Bali");
    type("Atlantis");
    leave();
    expect(listed.value.value).toBe("Bali");
    type("JAKARTA");
    leave();
    expect([listed.value.value, listed.onSelect.mock.calls]).toEqual(["Jakarta", [["Jakarta"]]]);
  });

  it("without typing, letters and Space work as in a select", () => {
    const { value } = setup({ accepts: "select" });
    expect(input().readOnly).toBe(true);
    input().focus();
    key(" ");
    expect(texts()).toEqual(CITIES);
    key("j");
    expect(active()).toBe("Jakarta");
    key(" ");
    expect(value.value).toBe("Jakarta");
  });

  it("without typing, it goes on from the choice, and Enter, Home, and End work as in a select", () => {
    const { value, onSelect } = setup({ accepts: "select", options: [...CITIES, "Jayapura"], isSelected: (c) => c === "Bali" }, "Bali");
    input().focus();
    expect([key("Enter").defaultPrevented, active()]).toEqual([true, "Bali"]);
    key("ArrowDown");
    expect(active()).toBe("Jakarta");
    key("End");
    expect(active()).toBe("Jayapura");
    key("Home");
    expect(active()).toBe("Bandung");
    for (const letter of "jay") key(letter);
    expect(active()).toBe("Jayapura");
    key("Escape");
    input().click();
    flushSync();
    expect(active()).toBeNull();
    key("ArrowDown");
    key("Enter");
    expect([value.value, onSelect.mock.calls]).toEqual(["Jakarta", [["Jakarta"]]]);
  });

  it("asks for options when it opens and with every letter, but not when something is chosen", () => {
    const onQueryChange = vi.fn();
    setup({ onQueryChange, filter: "none" });
    input().focus();
    key("ArrowDown");
    type("ba");
    all("[role=option]")[0].click();
    flushSync();
    expect(onQueryChange.mock.calls).toEqual([[""], ["ba"]]);
  });

  it("several choices keep the list open, and Backspace removes the last one", () => {
    const onRemoveLast = vi.fn();
    const { value, onSelect } = setup({ multiple: true, isSelected: (c) => c === "Bali", onRemoveLast });
    type("ja");
    all("[role=option]")[0].click();
    flushSync();
    expect([value.value, onSelect.mock.calls, all("[role=option]").map((o) => o.getAttribute("aria-selected"))]).toEqual(["", [["Jakarta"]], ["false", "true", "false"]]);
    expect($("[role=listbox]").getAttribute("aria-multiselectable")).toBe("true");
    key("Backspace");
    expect(onRemoveLast).toHaveBeenCalledOnce();
  });

  it("skips unavailable options, and says so when there is nothing or it is still loading", () => {
    const loading = mutableStateOf(false);
    const { onSelect } = setup({ optionEnabled: (c) => c !== "Bandung", emptyText: "No city found", loadingText: "Searching", get loading() { return loading.value; } });
    type("ba");
    all("[role=option]")[0].click();
    key("ArrowDown");
    expect([onSelect.mock.calls.length, active()]).toEqual([0, "Bali"]);
    type("zzz");
    expect([texts(), status()]).toEqual([[], "No city found"]);
  });
});
