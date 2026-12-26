import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mutableStateOf, rememberSuggestions, renderComposable, renderToString, type Composition, type Content } from "../src/framework.ts";
import {
  Autocomplete, Button, Dialog, HighlightedText, SearchBar, SearchSuggestion, SearchSuggestionList, Text, type AutocompleteProps, type SearchBarProps,
} from "../src/ui/index.ts";
import { containsWords, findMatches, samePlainText } from "../src/basic/overlay/search-text.ts";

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
  vi.restoreAllMocks();
});
const show = (content: Content) => (app = renderComposable(box, content));
const input = () => box.querySelector<HTMLInputElement>("[role=combobox]")!;
const options = () => [...box.querySelectorAll<HTMLElement>("[role=option]")];
const texts = () => options().map((o) => o.textContent);
const active = () => document.getElementById(input().getAttribute("aria-activedescendant") ?? "")?.textContent ?? null;
const status = () => box.querySelector("[role=status]")!.textContent;
const press = (key: string, init: KeyboardEventInit = {}) => {
  const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  input().dispatchEvent(e);
  flushSync();
  return e;
};
const type = (text: string) => {
  input().focus();
  input().value = text;
  input().setSelectionRange(text.length, text.length);
  input().dispatchEvent(new Event("input"));
  flushSync();
};
const clickInput = () => {
  input().focus();
  input().click();
  flushSync();
};

describe("finding text", () => {
  it("ignores accents, capitals, and the order of words", () => {
    expect(findMatches("Café crème", "CREME ca")).toEqual([[0, 2], [5, 10]]);
    expect([containsWords("Bandung, West Java", "java band"), containsWords("Bandung", "bali"), samePlainText(" Café", "cafe")]).toEqual([true, false, true]);
  });
  it("HighlightedText marks what was found", () => {
    expect(renderToString(() => HighlightedText("West Java", { query: "java" })).html).toMatch(/<span[^>]*>West <\/span><mark[^>]*>Java<\/mark>/);
    expect(renderToString(() => HighlightedText("West Java", { query: "" })).html).not.toContain("<mark");
  });
});

describe("Autocomplete", () => {
  const CITIES = ["Bandung", "Bali", "Jakarta"];
  const setup = (props: Partial<AutocompleteProps<string>> = {}, initial = "") => {
    const value = mutableStateOf(initial);
    const onSelect = vi.fn();
    show(() => Autocomplete({
      label: "City", value: value.value, onValueChange: (v) => (value.value = v), options: CITIES, onSelect, resultsText: (n) => `${n} results`, ...props,
    }));
    return { value, onSelect };
  };

  it("filters while typing, walks with the arrow keys, and chooses with Enter", () => {
    const { value, onSelect } = setup();
    expect([input().getAttribute("aria-expanded"), input().hasAttribute("aria-controls")]).toEqual(["false", false]);
    type("ba");
    expect([texts(), status(), active()]).toEqual([["Bandung", "Bali"], "2 results", null]);
    expect(document.getElementById(input().getAttribute("aria-controls")!)!.getAttribute("role")).toBe("listbox");
    press("ArrowDown");
    press("ArrowDown");
    expect(active()).toBe("Bali");
    press("ArrowDown");
    expect(active()).toBeNull();
    press("ArrowUp");
    expect(active()).toBe("Bali");
    expect(press("Enter").defaultPrevented).toBe(true);
    expect([value.value, options().length, document.activeElement]).toEqual(["Bali", 0, input()]);
    expect(onSelect).toHaveBeenCalledWith("Bali");
  });

  it("shows everything when opened without typing, and closes with Escape only", () => {
    setup({}, "Bali");
    clickInput();
    expect(texts()).toEqual(CITIES);
    expect(press("Escape").defaultPrevented).toBe(true);
    expect(options()).toEqual([]);
    expect(press("Escape").defaultPrevented).toBe(false);
  });

  it("Escape closes the list and leaves the dialog open", () => {
    const dismiss = vi.fn();
    show(() => Dialog({ open: true, onDismissRequest: dismiss, label: "Form" }, () =>
      Autocomplete({ label: "City", value: "", onValueChange: () => {}, options: CITIES, onSelect: () => {} })));
    clickInput();
    expect(options().length).toBe(3);
    expect(press("Escape").defaultPrevented).toBe(true);
    expect([options().length, dismiss.mock.calls.length]).toEqual([0, 0]);
  });

  it("never acts on keys of an input method", () => {
    const { onSelect } = setup();
    type("ba");
    press("ArrowDown");
    press("Enter", { isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("free text is submitted, listed text goes back to what was chosen", () => {
    const submit = vi.fn();
    const free = setup({ onSubmit: submit });
    type("Atlantis");
    press("Enter");
    expect([free.value.value, submit.mock.calls.length]).toEqual(["Atlantis", 1]);
    app!.dispose();

    const listed = setup({ accepts: "listed" }, "Bali");
    type("Atlantis");
    input().dispatchEvent(new Event("blur"));
    flushSync();
    expect(listed.value.value).toBe("Bali");
    type("JAKARTA");
    input().dispatchEvent(new Event("blur"));
    expect([listed.value.value, listed.onSelect.mock.calls]).toEqual(["Jakarta", [["Jakarta"]]]);
  });

  it("select cannot be typed in, but letters and Space work", () => {
    const { value } = setup({ accepts: "select" });
    expect(input().readOnly).toBe(true);
    input().focus();
    press(" ");
    expect(options().length).toBe(3);
    press("j");
    expect(active()).toBe("Jakarta");
    press(" ");
    expect(value.value).toBe("Jakarta");
    press("b");
    press("b");
    expect(active()).toBe("Bali");
  });

  it("several choices keep the list open, and Backspace removes the last one", () => {
    const chosen = mutableStateOf<string[]>(["Bali"]);
    const removeLast = vi.fn();
    const value = mutableStateOf("");
    show(() => {
      const now = chosen.value;
      Autocomplete({
        label: "Cities", value: value.value, onValueChange: (v) => (value.value = v), options: CITIES, multiple: true, isSelected: (c) => now.includes(c),
        onSelect: (c) => { chosen.value = [...now, c]; }, onRemoveLast: removeLast, chips: () => { for (const c of now) Text(`[${c}]`); },
      });
    });
    type("jak");
    options()[0].click();
    flushSync();
    expect([chosen.value, value.value, options().map((o) => o.getAttribute("aria-selected"))]).toEqual([["Bali", "Jakarta"], "", ["false", "true", "true"]]);
    expect(box.textContent).toContain("[Bali][Jakarta]");
    press("Backspace");
    expect(removeLast).toHaveBeenCalledOnce();
  });

  it("skips unavailable options, and says so when there is nothing", () => {
    const { onSelect } = setup({ optionEnabled: (c) => c !== "Bandung", emptyText: "No city found" });
    clickInput();
    options()[0].click();
    press("ArrowDown");
    expect([onSelect.mock.calls.length, active()]).toEqual([0, "Bali"]);
    type("zzz");
    expect([options().length, status()]).toEqual([0, "No city found"]);
  });
});

describe("rememberSuggestions", () => {
  it("waits for a pause, drops late answers, and keeps the older ones meanwhile", async () => {
    vi.useFakeTimers();
    const query = mutableStateOf("");
    const answers = new Map<string, (found: string[]) => void>();
    const load = vi.fn((q: string, _signal: AbortSignal) => new Promise<string[]>((resolve) => answers.set(q, resolve)));
    let seen!: ReturnType<typeof rememberSuggestions<string>>;
    show(() => { seen = rememberSuggestions(query.value, { load, delayMillis: 100 }); });
    const ask = async (q: string, wait: number) => {
      query.value = q;
      flushSync();
      await vi.advanceTimersByTimeAsync(wait);
      flushSync();
    };
    await ask("b", 50);
    await ask("ba", 150);
    expect(load.mock.calls.map((c) => c[0])).toEqual(["ba"]);
    expect(seen.isLoading).toBe(true);
    await ask("bal", 150);
    expect(load.mock.calls[0][1].aborted).toBe(true);
    answers.get("bal")!(["Bali"]);
    await vi.advanceTimersByTimeAsync(0);
    answers.get("ba")!(["too late"]);
    await vi.advanceTimersByTimeAsync(0);
    flushSync();
    expect(seen).toEqual({ options: ["Bali"], isLoading: false, error: null });
    await ask("bali", 50);
    expect(seen).toMatchObject({ options: ["Bali"], isLoading: true });
    load.mockRejectedValueOnce(new Error("offline"));
    await ask("x", 150);
    expect(seen).toMatchObject({ options: [], isLoading: false, error: new Error("offline") });
  });
});

describe("SearchBar", () => {
  const setup = (props: Partial<SearchBarProps> = {}, wide = true) => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: wide } as MediaQueryList);
    const [value, expanded] = [mutableStateOf(""), mutableStateOf(false)];
    const [search, pick, clear] = [vi.fn(), vi.fn(), vi.fn()];
    const App = () => SearchBar({
      value: value.value, onValueChange: (v) => (value.value = v), expanded: expanded.value, onExpandedChange: (v) => (expanded.value = v),
      onSearch: search, label: "Search", clearLabel: "Clear", closeLabel: "Close search", ...props,
    }, () => {
      Button({ onClick: clear }, () => Text("Clear history"));
      SearchSuggestionList({ label: "Recent searches" }, () => {
        for (const text of ["coffee", "tea"]) SearchSuggestion({ onClick: () => pick(text) }, () => Text(text));
      });
    });
    show(App);
    return { value, expanded, search, pick, App };
  };

  it("opens with the focus, and searches for the typed text", () => {
    const { expanded, search } = setup();
    input().focus();
    flushSync();
    expect([expanded.value, texts()]).toEqual([true, ["coffee", "tea"]]);
    type(" green tea ");
    press("Enter");
    expect([search.mock.calls, expanded.value]).toEqual([[["green tea"]], false]);
  });

  it("gets the focus when the app opens it", () => {
    const { expanded } = setup();
    expanded.value = true;
    flushSync();
    expect(document.activeElement).toBe(input());
  });

  it("walks through suggestions, whatever is between them", () => {
    const { pick, search } = setup();
    input().focus();
    flushSync();
    press("ArrowDown");
    press("ArrowDown");
    expect(active()).toBe("tea");
    press("Enter");
    expect([pick.mock.calls, search.mock.calls.length]).toEqual([[["tea"]], 0]);
  });

  it("Escape closes it first, and empties it after that; tabbing out closes it too", () => {
    const { value, expanded } = setup();
    type("tea");
    press("Escape");
    expect([expanded.value, value.value]).toEqual([false, "tea"]);
    press("Escape");
    expect(value.value).toBe("");
    press("ArrowDown");
    expect(expanded.value).toBe(true);
    input().dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: box.querySelector("button") }));
    expect(expanded.value).toBe(true);
    input().dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body }));
    expect(expanded.value).toBe(false);
  });

  it("shows the focus around the whole bar, and leaves out an empty panel", () => {
    const { css } = renderToString(() => SearchBar({
      label: "Search", clearLabel: "Clear", closeLabel: "Close", value: "x", expanded: true, onValueChange() {}, onExpandedChange() {}, onSearch() {},
    }, () => SearchSuggestionList({ label: "Found" }, () => {})));
    expect(css).toContain("[data-k-field]:has(:is(input,textarea):focus-visible){outline:2px solid");
    expect(css).toContain("[data-k-search-panel]:not(:has(:not([role=listbox]))){display:none}");
    setup();
    input().focus();
    flushSync();
    expect(input().closest("[data-k-field]")).toBe(input().parentElement);
    expect(box.querySelector("[data-k-search-panel]")).not.toBeNull();
  });

  it("the button empties it and keeps the focus", () => {
    const { value } = setup();
    type("tea");
    box.querySelector<HTMLElement>("[aria-label=Clear]")!.click();
    flushSync();
    expect([value.value, document.activeElement]).toEqual(["", input()]);
  });

  it("covers a phone from an icon, keeps the page in place, and comes back to the icon", () => {
    const { expanded } = setup({ collapsedToIcon: true }, false);
    const icon = box.querySelector<HTMLElement>("[aria-label=Search]")!;
    icon.click();
    expect([expanded.value, document.activeElement, document.documentElement.style.overflow]).toEqual([true, input(), "hidden"]);
    box.querySelector<HTMLElement>("[aria-label='Close search']")!.click();
    expect([expanded.value, document.activeElement, document.documentElement.style.overflow]).toEqual([false, icon, ""]);
  });

  it("is taken over from exported HTML without changes", () => {
    const { App } = setup();
    app!.dispose();
    box.innerHTML = renderToString(App).html;
    const before = box.innerHTML;
    show(App);
    expect(box.innerHTML).toBe(before);
  });

  it("explains a suggestion outside a search bar", () => {
    expect(() => show(() => SearchSuggestion({ onClick: () => {} }, () => Text("x")))).toThrow(/inside the content of a SearchBar/);
  });
});
