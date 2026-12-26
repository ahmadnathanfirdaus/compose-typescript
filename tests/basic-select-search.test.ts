import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BasicFieldLabel, BasicMultiSelect, BasicSearchableSelect, CompositionLocalProvider, Element, LocalSelectLabels, Modifier, flushSync, mutableStateOf, rememberField, rememberRemoteOptions,
  renderComposable, renderToString, type BasicMultiSelectProps, type BasicSearchableSelectProps, type Content, type SearchableOption,
} from "../src/framework.ts";
import { MultiSelect, SearchableSelect } from "../src/ui/index.ts";
import { $, all, press, show, useScreen } from "./basic-overlay-behavior.ts";

const CITIES: SearchableOption<number>[] = [
  { id: 1, label: "Bandung", description: "West Java" }, { id: 2, label: "Denpasar", description: "Bali" }, { id: 3, label: "Springfield", description: "Illinois" },
  { id: 4, label: "Springfield", description: "Ohio" }, { id: 5, label: "Café Town", enabled: false },
];
const trigger = () => $("button[role=combobox]");
const search = () => $<HTMLInputElement>("input[role=combobox]");
const options = () => all("[role=option]");
const texts = () => options().map((o) => o.textContent);
const active = () => document.getElementById(search().getAttribute("aria-activedescendant") ?? "")?.textContent ?? null;
const status = () => $("[role=dialog] [role=status], dialog [role=status]").textContent;
const click = (el: HTMLElement) => {
  el.click();
  flushSync();
};
const type = (text: string) => {
  search().value = text;
  search().setSelectionRange(text.length, text.length);
  search().dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const key = (name: string, init?: KeyboardEventInit) => press(document.activeElement!, name, init);

type Single = Omit<BasicSearchableSelectProps<SearchableOption<number>, number>, "value" | "onValueChange">;
type Several = Omit<BasicMultiSelectProps<SearchableOption<number>, number>, "value" | "onValueChange">;
const singles: Record<string, typeof BasicSearchableSelect> = { SearchableSelect: SearchableSelect as never, BasicSearchableSelect };
const several: Record<string, typeof BasicMultiSelect> = { MultiSelect: MultiSelect as never, BasicMultiSelect };

describe.each(Object.entries(singles))("%s", (_, Component) => {
  useScreen();
  const setup = (more: Partial<Single> = {}, initial: number | null = null) => {
    const value = mutableStateOf(initial);
    const onValueChange = vi.fn((id: number | null) => { value.value = id; });
    show(() => Element("form", {}, () => Component({ label: "City", value: value.value, onValueChange, options: CITIES, placeholder: "Choose", ...more })));
    return { value, onValueChange };
  };

  it("opens a panel with the focus in the search field, and closes back to the control", () => {
    setup();
    expect([trigger().getAttribute("aria-haspopup"), trigger().getAttribute("aria-expanded"), trigger().textContent]).toEqual(["dialog", "false", "Choose"]);
    click(trigger());
    expect([trigger().getAttribute("aria-expanded"), document.activeElement === search(), texts().length]).toEqual(["true", true, 5]);
    expect(document.getElementById(trigger().getAttribute("aria-controls")!)?.getAttribute("role")).toBe("dialog");
    expect(document.getElementById(search().getAttribute("aria-controls")!)?.getAttribute("role")).toBe("listbox");
    key("Escape");
    expect([trigger().getAttribute("aria-expanded"), document.activeElement === trigger(), all("[role=dialog]").length]).toEqual(["false", true, 0]);
  });

  it("knows the choice by its id, also when two have the same label", () => {
    const { onValueChange } = setup();
    click(trigger());
    type("spring");
    expect([texts().length, status(), active()]).toEqual([2, "2 results", options()[0].textContent]);
    key("ArrowDown");
    expect(key("Enter").defaultPrevented).toBe(true);
    expect(onValueChange.mock.calls).toEqual([[4, CITIES[3]]]);
    expect([trigger().textContent!.trim(), document.activeElement === trigger()]).toEqual(["Springfield", true]);
    click(trigger());
    expect([options().map((o) => o.getAttribute("aria-selected")), active()]).toEqual([["false", "false", "false", "true", "false"], options()[3].textContent]);
  });

  it("finds words in any order, without accents, and in the description", () => {
    setup();
    click(trigger());
    type("cafe");
    expect([texts().length, active()]).toEqual([1, null]);
    type("ohio spring");
    expect(texts().length).toBe(1);
    type("zzz");
    expect([texts().length, status(), search().getAttribute("aria-expanded"), search().hasAttribute("aria-controls")]).toEqual([0, "Nothing found", "false", false]);
  });

  it("walks past options that are off, around the end, and by pages", () => {
    setup();
    click(trigger());
    expect(active()).toContain("Bandung");
    key("ArrowUp");
    expect(active()).toContain("Ohio");
    key("ArrowDown");
    expect(active()).toContain("Bandung");
    key("PageDown");
    expect(active()).toContain("Ohio");
    key("Home", { ctrlKey: true });
    expect(active()).toContain("Bandung");
    expect(key("Home").defaultPrevented).toBe(false);
    click(options()[4]);
    expect(trigger().textContent).toContain("Choose");
  });

  it("opens with the arrow keys, and with what was typed on the closed control", () => {
    setup();
    trigger().focus();
    key("ArrowDown");
    expect(document.activeElement).toBe(search());
    key("Escape");
    key("d");
    expect([search().value, texts().length > 0, document.activeElement === search()]).toEqual(["d", true, true]);
    key("Escape");
    click(trigger());
    expect(search().value).toBe("");
  });

  it("can be cleared only when that is allowed", () => {
    const { value } = setup({ clearable: true }, 2);
    trigger().focus();
    key("Delete");
    expect([value.value, document.activeElement === trigger()]).toEqual([null, true]);
  });
  it("cannot be cleared otherwise", () => {
    const { value } = setup({}, 2);
    trigger().focus();
    key("Delete");
    expect(value.value).toBe(2);
  });

  it("shows groups once, in the order in which they come", () => {
    const fruit = (id: number, label: string, group: string) => ({ id, label, group });
    setup({ options: [fruit(1, "Apple", "Fruit"), fruit(2, "Leek", "Vegetables"), fruit(3, "Banana", "Fruit")] });
    click(trigger());
    const groups = all("[role=group]");
    expect(groups.map((g) => [g.getAttribute("aria-label"), g.querySelectorAll("[role=option]").length])).toEqual([["Fruit", 2], ["Vegetables", 1]]);
  });

  it("sends the id with a form", () => {
    setup({ name: "city" }, 3);
    expect([...new FormData($<HTMLFormElement>("form"))]).toEqual([["city", "3"]]);
  });
  it("sends nothing while it is off or empty, and is required then", () => {
    setup({ name: "city", required: true });
    expect([[...new FormData($<HTMLFormElement>("form"))], $<HTMLFormElement>("form").checkValidity(), trigger().getAttribute("aria-required")]).toEqual([[], false, "true"]);
  });

  it("opens with the next key when the browser points at it because it is empty", () => {
    setup({ required: true });
    const proxy = $<HTMLInputElement>("form input[required]");
    proxy.focus();
    expect([press(proxy, "Tab").defaultPrevented, all("[role=dialog]").length]).toEqual([false, 0]);
    press(proxy, "b");
    expect([search().value, document.activeElement === search()]).toEqual(["b", true]);
    click(options()[0]);
    expect($("form input[required]")).toBeNull();
  });

  it("opens as a sheet on phones", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const { value } = setup();
    click(trigger());
    vi.unstubAllGlobals();
    expect([$("dialog").hasAttribute("open"), $("dialog").getAttribute("aria-label"), document.activeElement === search()]).toEqual([true, "City", true]);
    click(options()[1]);
    expect([value.value, $("dialog").hasAttribute("open")]).toEqual([2, false]);
  });

  it("does not open while it is off or only for reading", () => {
    setup({ readOnly: true }, 1);
    click(trigger());
    trigger().focus();
    key("ArrowDown");
    expect([all("[role=dialog]").length, trigger().getAttribute("aria-readonly")]).toEqual([0, "true"]);
  });

  it("shows the label of an id whose option is not there, and keeps the one of a chosen option", () => {
    const list = mutableStateOf(CITIES);
    const value = mutableStateOf<number | null>(9);
    show(() => Component({ label: "City", value: value.value, onValueChange: (id) => (value.value = id), options: list.value, labelFor: (id) => (id === 9 ? "Medan" : undefined) }));
    expect(trigger().textContent).toContain("Medan");
    click(trigger());
    click(options()[0]);
    list.value = [];
    flushSync();
    expect(trigger().textContent).toContain("Bandung");
  });

  it("reads objects of the app", () => {
    const value = mutableStateOf<string | null>("b");
    const people = [{ code: "a", name: "Ann" }, { code: "b", name: "Ben" }];
    show(() => Component({ label: "Person", value: value.value, onValueChange: (id) => (value.value = id), options: people, optionId: (p) => p.code, optionLabel: (p) => p.name }));
    expect(trigger().textContent).toContain("Ben");
  });

  it("takes its words from the app", () => {
    show(() => CompositionLocalProvider([LocalSelectLabels.provides({ search: "Cari", empty: "Tidak ada" })], () => {
      Component({ label: "City", value: null as number | null, onValueChange: () => {}, options: [] as SearchableOption<number>[], labels: { empty: "Kosong" } });
    }));
    click(trigger());
    expect([search().getAttribute("aria-label"), status()]).toEqual(["Cari", "Kosong"]);
  });

  it("asks for more near the end only once, and offers to try again", () => {
    const [onLoadMore, onRetry] = [vi.fn(), vi.fn()];
    const failed = mutableStateOf(false);
    show(() => Component({ label: "City", value: null as number | null, onValueChange: () => {}, options: CITIES, onLoadMore, onRetry, failed: failed.value }));
    click(trigger());
    expect([status(), options()[0].getAttribute("aria-setsize")]).toEqual(["5 or more results", "-1"]);
    // Not around the end, because the rest is still to come.
    for (let i = 0; i < 6; i++) key("ArrowDown");
    expect(active()).toContain("Ohio");
    failed.value = true;
    flushSync();
    click(all("button").find((b) => b.textContent === "Try again")!);
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe.each(Object.entries(several))("%s", (_, Component) => {
  useScreen();
  const setup = (more: Partial<Several> = {}, initial: number[] = []) => {
    const value = mutableStateOf(initial);
    const onValueChange = vi.fn((ids: number[]) => { value.value = ids; });
    show(() => Element("form", {}, () => Component({ label: "Cities", value: value.value, onValueChange, options: CITIES, ...more })));
    return { value, onValueChange };
  };

  it("stays open while people choose, and takes away what is chosen again", () => {
    const { value, onValueChange } = setup();
    click(trigger());
    expect($("[role=listbox]").getAttribute("aria-multiselectable")).toBe("true");
    key("Enter");
    key("ArrowDown");
    key("Enter");
    expect([value.value, onValueChange.mock.lastCall?.[1 as never], document.activeElement === search()]).toEqual([[1, 2], [CITIES[0], CITIES[1]], true]);
    click(options()[0]);
    expect([value.value, options().map((o) => o.getAttribute("aria-selected"))]).toEqual([[2], ["false", "true", "false", "false", "false"]]);
  });

  it("keeps what was typed, so several matches can be chosen", () => {
    const { value } = setup();
    click(trigger());
    type("spring");
    key("Enter");
    key("ArrowDown");
    key("Enter");
    expect([value.value, search().value]).toEqual([[3, 4], "spring"]);
  });

  it("Backspace takes the last one away, on the closed control and in the empty search field", () => {
    const { value } = setup({}, [1, 2, 3]);
    trigger().focus();
    key("Backspace");
    expect(value.value).toEqual([1, 2]);
    click(trigger());
    type("x");
    key("Backspace");
    expect(value.value).toEqual([1, 2]);
    type("");
    key("Backspace");
    expect(value.value).toEqual([1]);
  });

  it("turns the others off at the limit", () => {
    const { value } = setup({ maxChosen: 2 }, [1, 2]);
    click(trigger());
    expect([status(), options().map((o) => o.getAttribute("aria-disabled"))]).toEqual(["You can choose up to 2", [null, null, "true", "true", "true"]]);
    click(options()[2]);
    expect(value.value).toEqual([1, 2]);
    click(options()[0]);
    expect(value.value).toEqual([2]);
  });

  it("sends every id with a form", () => {
    setup({ name: "city" }, [3, 1]);
    expect([...new FormData($<HTMLFormElement>("form"))]).toEqual([["city", "3"], ["city", "1"]]);
  });
});

describe("choosing everything that is shown", () => {
  useScreen();
  it.each([[undefined, [2, 3, 4]], [2, [2, 3]]])("stops at a limit of %s", (maxChosen, expected) => {
    const value = mutableStateOf([2]);
    show(() => BasicMultiSelect({
      label: "Cities", value: value.value, onValueChange: (ids) => (value.value = ids), options: CITIES, maxChosen,
      footer: ({ chooseShown, addableCount }) => Element("button", { text: `All ${addableCount}`, on: { click: chooseShown } }),
    }));
    click(trigger());
    type("spring");
    click(all("button").find((b) => b.textContent!.startsWith("All"))!);
    expect(value.value).toEqual(expected);
  });
});

describe("the label of a field that opens a list", () => {
  useScreen();
  it("only moves the focus, as it does for a select", () => {
    show(() => {
      const field = rememberField({ label: "City" });
      BasicFieldLabel(field);
      BasicSearchableSelect({ field, label: "City", value: null as number | null, onValueChange: () => {}, options: CITIES });
    });
    click($("label"));
    expect([document.activeElement === trigger(), all("[role=dialog]").length]).toEqual([true, 0]);
    expect(document.getElementById(trigger().getAttribute("aria-labelledby")!)?.textContent).toBe("City");
  });
});

describe("rememberRemoteOptions", () => {
  useScreen();
  afterEach(() => vi.useRealTimers());
  const settle = async (ms = 0) => {
    await vi.advanceTimersByTimeAsync(ms);
    flushSync();
  };
  const page = (labels: string[], nextCursor: string | null = null) => ({ items: labels.map((label) => ({ id: label, label })), nextCursor });

  it("loads when the list opens, waits while people type, and drops answers that come too late", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async (query: string, _cursor: string | null, _signal: AbortSignal) => {
      await new Promise((done) => setTimeout(done, query === "b" ? 900 : 50));
      return page([`${query || "all"} 1`]);
    });
    const value = mutableStateOf<string | null>(null);
    show(() => {
      const source = rememberRemoteOptions<SearchableOption<string>>({ load });
      BasicSearchableSelect({ label: "City", value: value.value, onValueChange: (id) => (value.value = id), ...source });
    });
    expect(load).not.toHaveBeenCalled();
    click(trigger());
    expect(status()).toBe("Loading");
    await settle(60);
    expect(texts()).toEqual(["all 1"]);
    type("b");
    // The first option still belongs to the old words.
    key("Enter");
    expect(value.value).toBeNull();
    await settle(300);
    type("ba");
    type("ban");
    await settle(249);
    expect(load.mock.calls.map(([query]) => query)).toEqual(["", "b"]);
    await settle(1000);
    expect([load.mock.calls.map(([query]) => query), load.mock.calls[1][2].aborted, texts()]).toEqual([["", "b", "ban"], true, ["ban 1"]]);
    key("Enter");
    expect(value.value).toBe("ban 1");
  });

  it("adds pages, once per option, and can try again after a failure", async () => {
    vi.useFakeTimers();
    let isDown = false;
    const load = async (_query: string, cursor: string | null) => {
      if (isDown) throw new Error("down");
      return cursor ? page(["b", "c"]) : page(["a", "b"], "next");
    };
    let source!: ReturnType<typeof rememberRemoteOptions<SearchableOption<string>>>;
    show(() => {
      source = rememberRemoteOptions<SearchableOption<string>>({ load });
      BasicSearchableSelect({ label: "City", value: null as string | null, onValueChange: () => {}, ...source });
    });
    click(trigger());
    await settle();
    isDown = true;
    source.onLoadMore!();
    await settle();
    expect([texts(), status(), source.onLoadMore]).toEqual([["a", "b"], "This could not be loaded", undefined]);
    isDown = false;
    source.onRetry();
    await settle();
    expect([texts(), source.onLoadMore, status()]).toEqual([["a", "b", "c"], undefined, "3 results"]);
  });
});

describe("exported HTML", () => {
  it.each<[string, Content]>([
    ["BasicSearchableSelect", () => BasicSearchableSelect({ label: "City", value: 1, onValueChange: () => {}, options: CITIES, name: "city" })],
    ["SearchableSelect", () => SearchableSelect({ label: "City", value: 1, onValueChange: () => {}, options: CITIES, clearable: true, name: "city" })],
    ["MultiSelect", () => MultiSelect({ label: "City", value: [1, 2], onValueChange: () => {}, options: CITIES, clearable: true, required: true })],
  ])("of %s is taken over without changes", (_, draw) => {
    const App = () => Element("main", {}, draw);
    const box = document.createElement("div");
    document.body.replaceChildren(box);
    box.innerHTML = renderToString(App).html;
    const before = [...box.querySelectorAll("*")];
    const app = renderComposable(box, App);
    expect([...box.querySelectorAll("*")]).toEqual(before);
    app.dispose();
  });
  it("has no list, and reaches the control with a modifier", () => {
    const { html } = renderToString(() => BasicSearchableSelect({ label: "City", value: null as number | null, onValueChange: () => {}, options: CITIES, modifier: Modifier.testTag("control") }));
    expect(html).not.toContain("listbox");
    expect(html).toMatch(/<button[^>]*data-testid="control"/);
  });
});
