import { describe, expect, it, vi } from "vitest";
import {
  barScroll, BasicBreadcrumbs, BasicMenu, BasicMenuItem, BasicMenuList, BasicPage, BasicPagination, BasicStepHeader, BasicStepper, BasicSubMenu, BasicTab, BasicTabList, BasicTabs, BasicText, Box, CompositionLocalProvider, Element,
  key, LocalRouter, mutableStateOf, onScrollEnds, renderToString, scrollTabs, scrollToOpenTab, type BarScrollOptions, type Content, type ScrollEnds, type StepState,
} from "../src/framework.ts";
import { hiddenPlaces } from "../src/basic/breadcrumbs/fitting-crumbs.ts";
import { $, all, button, click, focused, press, show, Trigger, useScreen } from "./basic-overlay-behavior.ts";

const none = () => {};
const linked = (content: Content): Content => () => CompositionLocalProvider([LocalRouter.provides({
  match: { path: "/", locale: "en", params: {} }, href: (to: string) => to, query: () => null, navigate: none, prefetch: none, hasLazyPages: false,
} as never)], content);

describe("barScroll()", () => {
  useScreen();
  const Bar = (options: BarScrollOptions, side: "top" | "bottom" = "top"): Content => () => Element("header", { modifier: barScroll(side, options) }, () => Element("button", { text: "In the bar" }));
  const scrollTo = (y: number) => { Object.defineProperty(window, "scrollY", { value: y, configurable: true }); window.dispatchEvent(new Event("scroll")); };
  const state = () => ["data-k-scrolled", "data-k-hidden"].map((name) => $("header").hasAttribute(name));

  it("says when something is below the bar, and hides it on the way down only", () => {
    scrollTo(0);
    show(Bar({ hide: true, threshold: 10 }));
    Object.defineProperty($("header"), "offsetHeight", { value: 50 });
    expect(state()).toEqual([false, false]);
    scrollTo(9);
    expect(state()).toEqual([false, false]);
    scrollTo(80);
    expect(state()).toEqual([true, true]);
    // A finger that is not quite still.
    scrollTo(77);
    expect(state()).toEqual([true, true]);
    scrollTo(60);
    expect(state()).toEqual([true, false]);
    scrollTo(0);
  });

  it("leaves it to CSS where the look has a scroll timeline, unless the bar hides", () => {
    vi.stubGlobal("CSS", { supports: (what: string) => what.includes("animation-timeline") });
    show(Bar({ hasTimeline: true }));
    scrollTo(80);
    expect(state()).toEqual([false, false]);
    vi.unstubAllGlobals();
    scrollTo(0);
  });

  it("moves at the speed that it is given, and not at all without one", () => {
    expect(renderToString(Bar({ hide: true, duration: "150ms", easing: "linear" }, "bottom")).css).toMatch(/--k-bar-time:0s[\s\S]*--k-bar-time:150ms[\s\S]*--k-bar-ease:linear/);
    expect(renderToString(Bar({})).css).not.toContain("--k-bar-time:150ms");
  });
});

describe("tabs that scroll", () => {
  useScreen();
  const ends: ScrollEnds[] = [];
  const Row: Content = () => Element("div", { modifier: onScrollEnds((next) => ends.push(next)) }, () => { for (let i = 0; i < 6; i++) key(i, () => Element("button", { attrs: { role: "tab", "aria-selected": String(i === 4) }, text: `${i}` })); });
  const sized = () => {
    const row = $("div:has(> [role=tab])");
    Object.defineProperties(row, { scrollWidth: { value: 600, configurable: true }, clientWidth: { value: 250 }, scrollHeight: { value: 40 }, clientHeight: { value: 40 } });
    row.getBoundingClientRect = () => new DOMRect(0, 0, 250, 40);
    all("[role=tab]").forEach((tab, i) => { Object.defineProperty(tab, "offsetWidth", { value: 100 }); tab.getBoundingClientRect = () => new DOMRect(i * 100 - row.scrollLeft, 0, 100, 40); });
    const scrollBy = (row.scrollBy = vi.fn() as never) as ReturnType<typeof vi.fn>;
    return { row, scrollBy };
  };

  it("say where there is more, and only when that changes", () => {
    ends.length = 0;
    show(Row);
    const { row } = sized();
    for (const at of [0, 100, 120, 350]) { row.scrollLeft = at; row.dispatchEvent(new Event("scroll")); }
    expect(ends).toEqual([{ start: false, end: false }, { start: false, end: true }, { start: true, end: true }, { start: true, end: false }]);
  });

  it("bring the open one to the middle, or only as far as it has to go", () => {
    show(Row);
    const { row, scrollBy } = sized();
    scrollToOpenTab(row);
    scrollToOpenTab(row, { align: "nearest", animated: false });
    row.scrollLeft = 300;
    scrollToOpenTab(row, { align: "nearest" });
    expect(scrollBy.mock.calls.map(([to]) => [to.left, to.behavior])).toEqual([[325, "smooth"], [250, "instant"]]);
  });

  it("go on by as many as fit", () => {
    show(Row);
    const { row, scrollBy } = sized();
    scrollTabs(row, "end");
    scrollTabs(row, "start");
    expect(scrollBy.mock.calls.map(([to]) => to.left)).toEqual([200, -200]);
  });

  it("name no panel where there is none", () => {
    const tabs = (hasPanels?: boolean) => renderToString(() => BasicTabs({ selected: "a", onSelect: none, hasPanels }, () => BasicTabList({ label: "x" }, () => BasicTab({ id: "a" }, none)))).html;
    expect([tabs().includes("aria-controls"), tabs(false).includes("aria-controls")]).toEqual([true, false]);
  });
});

describe("BasicMenuItem", () => {
  useScreen();
  const open = mutableStateOf(false);
  const Menu = (content: Content): Content => linked(() => Box(() => {
    Trigger("Open", () => { open.value = true; }, { "aria-haspopup": "menu" });
    BasicMenu({ expanded: open.value, onDismissRequest: () => { open.value = false; }, label: "Menu" }, content);
  }));
  const start = (content: Content) => { open.value = false; show(Menu(content)); button("Open").focus(); click(button("Open")); };

  it("can be a link, which the keys find like every other item", () => {
    start(() => {
      BasicMenuItem({ onClick: none }, () => BasicText("One"));
      BasicMenuItem({ href: "/two", newTab: true }, () => BasicText("Two"));
      BasicMenuItem({ href: "/three", enabled: false }, () => BasicText("Three"));
    });
    press(document.activeElement!, "ArrowDown");
    const link = document.activeElement as HTMLAnchorElement;
    expect([link.tagName, link.getAttribute("href"), link.target, link.getAttribute("role"), link.tabIndex]).toEqual(["A", "/two", "_blank", "menuitem", -1]);
    // One that is switched off has no address and is passed over.
    press(link, "ArrowDown");
    expect([focused(), all("a").length]).toEqual(["One", 1]);
  });

  it("gets the focus first with `autoFocus`, and never while a page loads", () => {
    const items = () => { for (const name of ["One", "Two"]) key(name, () => BasicMenuItem({ onClick: none, autoFocus: name === "Two" }, () => BasicText(name))); };
    start(items);
    expect(focused()).toBe("Two");
    expect(renderToString(() => BasicMenuList({ label: "x" }, items)).html).not.toContain("autofocus");
  });
});

describe("BasicMenuList", () => {
  useScreen();
  const chosen = mutableStateOf("Two");
  const List: Content = () => BasicMenuList({ label: "Numbers" }, () => {
    for (const name of ["One", "Two", "Three"]) key(name, () => BasicMenuItem({ onClick: none, autoFocus: chosen.value === name }, () => BasicText(name)));
    BasicSubMenu({ label: "More" }, () => BasicMenuItem({ onClick: none }, () => BasicText("Four")));
  });
  const stops = () => all("[role=menuitem][tabindex='0']").map((item) => item.textContent);

  it("is a menu of the page with one stop for Tab, which begins at the chosen item", () => {
    show(List);
    expect([$("[role=menu]").getAttribute("aria-label"), stops(), document.activeElement === document.body]).toEqual(["Numbers", ["Two"], true]);
  });

  it("has the keys of a menu, and those of a menu inside stay there", () => {
    show(List);
    all("[role=menuitem]")[1].focus();
    press(document.activeElement!, "ArrowDown");
    expect([focused(), stops()]).toEqual(["Three", ["Three"]]);
    press(document.activeElement!, "End");
    press(document.activeElement!, "ArrowRight");
    expect(focused()).toBe("Four");
    press(document.activeElement!, "ArrowDown");
    expect(focused()).toBe("Four");
    press(document.activeElement!, "ArrowLeft");
    expect(focused()).toContain("More");
    press(document.activeElement!, "o");
    expect(focused()).toBe("One");
  });
});

describe("BasicPagination", () => {
  useScreen();
  it("can be switched off as a whole", () => {
    const go = vi.fn();
    show(() => BasicPagination({ label: "Pages", page: 2, pageCount: 3, onPageChange: go, enabled: false }, () => { for (const to of ["previous", 1, 2, "next"] as const) key(to, () => BasicPage({ to, label: `${to}` }, ({ isEnabled }) => BasicText(String(isEnabled)))); }));
    for (const page of all("button")) click(page);
    expect([go.mock.calls.length, all("button").map((x) => x.getAttribute("aria-disabled")), $("[aria-current=page]").textContent]).toEqual([0, ["true", "true", "true", "true"], "false"]);
  });
});

describe("BasicBreadcrumbs", () => {
  it("can keep more than one step at the start, or go on in another line", () => {
    expect([1, 2, 3, 4].map((hidden) => hiddenPlaces(5, hidden, 2))).toEqual([[2], [2, 3], [1, 2, 3], [0, 1, 2, 3]]);
    const items = ["a", "b", "c", "d", "e"].map((label) => ({ label }));
    const draw = (more: object) => renderToString(() => BasicBreadcrumbs({ items, label: "Here", separator: none, more: (hidden) => BasicText(`[${hidden.map((item) => item.label).join("")}]`), maxItems: 3, structuredData: false, ...more }, (item) => BasicText(item.label))).html;
    const seen = (html: string) => html.split("<li").slice(1).filter((li) => !/^[^>]*data-k-away/.test(li)).map((li) => `<li${li}`.replace(/<[^>]*>/g, "")).join(" ");
    expect(seen(draw({}))).toBe("a [bc] d e");
    expect(seen(draw({ keepAtStart: 2 }))).toBe("a b [cd] e");
    expect(seen(draw({ wraps: true }))).toBe("a b c d e");
  });
});

describe("BasicStepHeader", () => {
  useScreen();
  const steps = [{ label: "A" }, { label: "B", optional: true }, { label: "C" }];
  const labels = { done: "done", error: "error", optional: "optional" };

  it("puts the button of a step wherever the step wants it", () => {
    const go = vi.fn();
    show(() => BasicStepper({ steps, current: 1, label: "Order", labels, onStepClick: go, hasOwnHeaders: true }, (step, state: StepState) => {
      Element("i", { text: "before" });
      BasicStepHeader({ clickable: step.label !== "X" }, () => BasicText(`${step.label}${state.index}`));
    }));
    const [first, second] = all("li");
    expect([...first.children].map((child) => child.tagName)).toEqual(["I", "BUTTON"]);
    expect([second.lastElementChild!.tagName, second.lastElementChild!.getAttribute("aria-current"), second.textContent]).toEqual(["DIV", "step", "beforeB1, optional"]);
    click($("button"));
    expect(go).toHaveBeenCalledWith(0, steps[0]);
  });

  it("can be text where the step could be opened, and belongs into a stepper", () => {
    show(() => BasicStepper({ steps, current: 2, label: "Order", labels, onStepClick: none, hasOwnHeaders: true }, (step) => BasicStepHeader({ clickable: false }, () => BasicText(step.label))));
    expect(all("button")).toHaveLength(0);
    expect(() => renderToString(() => BasicStepHeader({}, none))).toThrow("inside a BasicStepper");
  });
});
