import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Modifier, flushSync, mutableStateOf, renderComposable, renderToString, visibleIn, CompositionLocalProvider, LocalRouter, type Content,
} from "../src/index.ts";
import {
  Badge, BottomAppBar, Button, DismissibleNavigationDrawer, FloatingActionButton, ModalNavigationDrawer, NavigationBar, NavigationBarItem,
  NavigationDrawerItem, NavigationRail, NavigationRailItem, NavigationSuiteScaffold, NavigationTabs, PermanentNavigationDrawer, Scaffold, ScaffoldDefaults,
  Tabs, Text, TopAppBar, type TabItem,
} from "../src/ui/index.ts";
import { Router } from "../src/router/router.ts";
import { matchRoute } from "../src/router/routes.ts";
import { renderWithRouter, type TestScreen } from "../src/testing/index.ts";

let screen: TestScreen | undefined;
beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
afterEach(() => {
  screen?.dispose();
  screen = undefined;
  vi.unstubAllGlobals();
  Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
});
const show = (content: Content, url = "/") => (screen = renderWithRouter(content, { url }));
const i18n = { locales: ["id"] };
const routed = (content: Content, path = "/"): Content => {
  const router = new Router({ routes: [], i18n }, matchRoute([], path, i18n), { status: 200 });
  return () => CompositionLocalProvider([LocalRouter.provides(router)], content);
};
const html = (content: Content, path?: string) => renderToString(routed(content, path));
const $ = <E extends HTMLElement>(sel: string) => screen!.container.querySelector<E>(sel)!;
const $$ = (sel: string) => [...screen!.container.querySelectorAll<HTMLElement>(sel)];
const press = (el: Element, name: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
const icon = () => Text("*");
const tagsOf = (out: string) => [...out.matchAll(/<(header|nav|main|a|dialog|footer)\b/g)].map((m) => m[1]);

describe("Scaffold", () => {
  const Page = (more: Partial<Parameters<typeof Scaffold>[0]> = {}) => () => Scaffold({
    topBar: () => TopAppBar({ title: "Home" }),
    bottomBar: () => NavigationBar({ label: "Menu" }, () => NavigationBarItem({ label: "Home", icon, href: "/" })),
    skipLinkLabel: "Skip to content",
    ...more,
  }, () => Text("content"));

  it("has landmarks in reading order, with the skip link first", () => {
    const { html: out } = html(Page());
    expect(tagsOf(out)).toEqual(["a", "header", "main", "nav", "a"]);
    expect(out).toContain('href="#main"');
    expect(out).toMatch(/<main [^>]*id="main"/);
  });

  it("puts a side menu before the content, next to or below the top bar", () => {
    const rail = () => NavigationRail({ label: "Side" }, () => {});
    expect(tagsOf(html(Page({ navigationRail: rail, bottomBar: undefined })).html)).toEqual(["a", "nav", "header", "main"]);
    const below = html(Page({ navigationRail: rail, bottomBar: undefined, sidePlacement: "belowTopBar", topBarHeight: 56 }));
    expect(tagsOf(below.html)).toEqual(["a", "header", "nav", "main"]);
    expect(below.css).toContain("--k-top-bar-height:56px");
    expect(below.css).toContain("--k-side-top:calc(var(--k-top-bar-height) + env(safe-area-inset-top))");
  });

  it("keeps clear of the notch and the home indicator", () => {
    const { css } = html(Page());
    for (const side of ["top", "bottom", "left", "right"]) expect(css).toContain(`env(safe-area-inset-${side})`);
  });

  it("can sit inside a page that already has a <main>", () => {
    const { html: out } = html(Page({ contentAs: "div", contentId: "inner" }));
    expect(out).not.toContain("<main");
    expect(out).toContain('href="#inner"');
  });

  it("hangs the floating button above the bottom bar and tells snackbars how much room there is", () => {
    let report!: () => void;
    vi.stubGlobal("ResizeObserver", class { constructor(run: () => void) { report = run; } observe() {} disconnect() {} });
    show(Page({ floatingActionButton: () => FloatingActionButton({ contentDescription: "Write" }, icon), floatingActionButtonPosition: "center" }));
    const bottom = $("[data-k-fab]").parentElement!;
    Object.defineProperty(bottom, "offsetHeight", { value: 64 });
    Object.defineProperty($("[data-k-fab]"), "offsetHeight", { value: 72 });
    report();
    const root = $("[data-k-scaffold]");
    expect(root.style.getPropertyValue("--k-floating-inset")).toBe("136px");
    // Whatever gets the focus or is typed in stays above the bar.
    expect(document.documentElement.style.getPropertyValue("scroll-padding-bottom")).toBe("64px");
    expect(ScaffoldDefaults.snackbar.toProps().classes).toHaveLength(1);
    expect(bottom.contains($("nav"))).toBe(true);
  });

  it("has no empty bar without a bottom bar and button", () => {
    expect(html(Page({ bottomBar: undefined })).css).not.toContain("position:sticky;bottom");
    expect(html(() => Scaffold({}, () => Text("a"))).html).toMatch(/<main[^>]*><span[^>]*>a<\/span><\/main><\/div><\/div>$/);
  });
});

describe("TopAppBar", () => {
  it("has one heading, whatever its size", () => {
    for (const variant of ["small", "centerAligned", "medium", "large"] as const) {
      const { html: out } = html(() => TopAppBar({ title: "Photos", variant }));
      expect(out.match(/<h1/g)).toHaveLength(1);
      expect(out).toMatch(/^<header/);
    }
    expect(html(() => TopAppBar({ title: "x", titleAs: "span" })).html).not.toContain("<h1");
  });

  it("collapses with CSS: only the large title scrolls out, and its copy is hidden from screen readers", () => {
    const { html: out, css } = html(() => TopAppBar({ title: "Photos", variant: "large" }));
    expect(css).toContain("top:-5.5rem");
    expect(out).toMatch(/data-k-bar-title="" aria-hidden="true"[^>]*><span/);
    expect(css).toMatch(/@supports \(animation-timeline:scroll\(\)\)/);
    expect(css).toMatch(/@supports not \(animation-timeline:scroll\(\)\)/);
    expect(html(() => TopAppBar({ title: "Photos", variant: "large", scrollBehavior: "none" })).css).not.toContain("position:sticky");
  });

  it("takes other content in place of a title, for a header with tabs or a search field", () => {
    const { html: out } = html(() => TopAppBar({ title: () => Text("tabs"), variant: "centerAligned", navigationIcon: () => Text("logo"), actions: () => Text("me") }));
    expect(out.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")).toBe("|logo|tabs|me|");
  });

  const scrollTo = (y: number) => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    window.dispatchEvent(new Event("scroll"));
  };
  it("enterAlways leaves while scrolling down and returns while scrolling up", () => {
    show(() => TopAppBar({ title: "x", scrollBehavior: "enterAlways" }));
    const bar = $("header");
    Object.defineProperty(bar, "offsetHeight", { value: 64 });
    const hidden = () => bar.hasAttribute("data-k-hidden");
    const seen = [30, 60, 100, 200, 197, 150, 0].map((y) => {
      scrollTo(y);
      return hidden();
    });
    expect(seen).toEqual([false, false, true, true, true, false, false]);
  });

  it("without scroll-driven animations, marks the bar as scrolled, once", () => {
    vi.stubGlobal("CSS", { supports: () => false });
    show(() => TopAppBar({ title: "x" }));
    expect($("header").hasAttribute("data-k-scrolled")).toBe(false);
    scrollTo(100);
    expect($("header").hasAttribute("data-k-scrolled")).toBe(true);
    screen!.dispose();
    scrollTo(0);
  });

  it("with them, does not listen to scrolling at all", () => {
    vi.stubGlobal("CSS", { supports: () => true });
    const listen = vi.spyOn(window, "addEventListener");
    show(() => TopAppBar({ title: "x", variant: "large" }));
    expect(listen.mock.calls.filter(([type]) => type === "scroll")).toEqual([]);
    listen.mockRestore();
  });

  it("BottomAppBar holds actions and a floating button, and can hide too", () => {
    const { html: out } = html(() => BottomAppBar({ label: "Edit", hideOnScroll: true, floatingActionButton: () => Text("+") }, () => Text("cut")));
    expect(out).toMatch(/role="group" aria-label="Edit"/);
    expect(out).toContain('data-k-bar-side="bottom"');
  });
});

describe("navigation items", () => {
  const items = () => {
    NavigationBarItem({ label: "Home", icon, href: "/" });
    NavigationBarItem({ label: "Friends", icon, href: "/friends", badge: () => Badge({ count: 3 }), contentDescription: "Friends, 3 requests" });
    NavigationBarItem({ label: "Menu", icon, onClick: () => {}, selected: false });
  };
  it("mark the section that is open, also on a page below it", () => {
    show(() => NavigationBar({ label: "Main" }, items), "/friends/requests");
    const [home, friends] = $$("a");
    expect([home.getAttribute("aria-current"), friends.getAttribute("aria-current")]).toEqual([null, "true"]);
    expect(friends.getAttribute("aria-label")).toBe("Friends, 3 requests");
    screen!.dispose();
    show(() => NavigationBar({ label: "Main" }, items), "/friends");
    expect($$("a").map((a) => a.getAttribute("aria-current"))).toEqual([null, "page"]);
  });
  it("follow the address after navigation, and call onClick without one", async () => {
    const click = vi.fn();
    show(() => NavigationRail({ label: "Main" }, () => {
      NavigationRailItem({ label: "Home", icon, href: "/" });
      NavigationRailItem({ label: "Friends", icon, href: "/friends", selectedIcon: () => Text("full") });
      NavigationRailItem({ label: "Menu", icon, onClick: click, selected: true });
    }));
    $$("a")[1].click();
    await Promise.resolve();
    flushSync();
    expect($$("a").map((a) => a.getAttribute("aria-current"))).toEqual([null, "page"]);
    expect($$("a")[1].textContent).toBe("fullFriends");
    $("button").click();
    expect([click.mock.calls.length, $("button").getAttribute("aria-current")]).toEqual([1, "true"]);
  });
  it("can hide their label, which then becomes the name and tooltip", () => {
    const { html: out } = html(() => NavigationBarItem({ label: "Home", icon, href: "/x", labelVisibility: "never" }));
    expect(out).toContain('title="Home"');
    expect(out).toContain('aria-label="Home"');
    expect(out).not.toContain(">Home<");
  });
  it("keep a disabled item out of reach", () => {
    expect(html(() => NavigationDrawerItem({ label: "x", icon, onClick: () => {}, enabled: false })).html).toContain("disabled");
    expect(html(() => NavigationDrawerItem({ label: "x", icon, href: "/y", enabled: false })).html).not.toContain("href");
  });
});

describe("drawers", () => {
  const items = () => NavigationDrawerItem({ label: "Friends", icon, href: "/friends" });

  it("a permanent one is a labeled <nav>", () => {
    expect(html(() => PermanentNavigationDrawer({ label: "Main" }, items)).html).toMatch(/^<nav [^>]*aria-label="Main"/);
  });
  it("a dismissible one cannot be reached while closed", () => {
    const css = (open: boolean) => html(() => DismissibleNavigationDrawer({ label: "Main", open }, items)).css;
    expect(css(false)).toContain("visibility:hidden");
    expect(css(false)).toContain("margin-inline-start:calc(-1 * (300px + env(safe-area-inset-left)))");
    expect(css(true)).toContain("visibility:visible");
  });
  it("a modal one opens from state and closes with Escape, next to it, or after following a link", () => {
    const open = mutableStateOf(false);
    show(() => ModalNavigationDrawer({ label: "Main", open: open.value, onDismissRequest: () => (open.value = false) }, items));
    const dialog = $<HTMLDialogElement>("dialog");
    expect([dialog.open, $("a").textContent]).toEqual([false, "*Friends"]);
    const closesBy = (action: () => void) => {
      open.value = true;
      flushSync();
      expect(dialog.open).toBe(true);
      action();
      flushSync();
      return !dialog.open;
    };
    expect(closesBy(() => dialog.dispatchEvent(new Event("cancel", { cancelable: true })))).toBe(true);
    expect(closesBy(() => dialog.click())).toBe(true);
    expect(closesBy(() => $("a").click())).toBe(true);
    expect(closesBy(() => $("dialog nav").click())).toBe(false);
  });
});

describe("NavigationSuiteScaffold", () => {
  const Page = () => NavigationSuiteScaffold({
    navigationLabel: "Main",
    items: [{ label: "Home", icon, href: "/" }, { label: "Friends", icon, href: "/friends" }],
  }, () => Text("content"));

  it("has all three forms in the HTML, and CSS that shows one per width", () => {
    const { html: out, css } = html(Page);
    expect(tagsOf(out).filter((t) => t === "nav")).toHaveLength(3);
    const at = (layer: string) => [...css.matchAll(new RegExp(`@layer k\\.${layer}\\{[^@]*(?:@media[^{]*\\{)?\\.\\w+\\{display:(\\w+)\\}`, "g"))].map((m) => m[1]);
    expect(at("base")).toEqual(expect.arrayContaining(["none", "flex"]));
    expect(at("md").sort()).toEqual(["flex", "none"]);
    expect(at("xl").sort()).toEqual(["flex", "none"]);
  });
  it("visibleIn covers a range", () => {
    const { css } = html(() => Text("a", { modifier: visibleIn({ from: "sm", until: "lg", display: "block" }) }));
    expect(css).toMatch(/k\.base\{[^}]*display:none/);
    expect(css).toMatch(/k\.sm\{[^}]*display:block/);
    expect(css).toMatch(/k\.lg\{[^}]*display:none/);
  });
});

describe("Tabs", () => {
  const tabs: TabItem<string>[] = [{ id: "a", label: "A" }, { id: "b", label: "B", enabled: false }, { id: "c", label: "C", icon, badge: () => Badge({ count: 2 }) }];

  it("skip a disabled tab with the arrow keys", () => {
    const tab = mutableStateOf("a");
    show(() => Tabs({ label: "T", tabs, selected: tab.value, onSelect: (t) => (tab.value = t) }, (id) => Text(`panel ${id}`)));
    press($("[role=tab]"), "ArrowRight");
    flushSync();
    expect([tab.value, document.activeElement!.id === $("[aria-selected=true]").id, $("[role=tabpanel]").textContent]).toEqual(["c", true, "panel c"]);
  });

  it("follow the reading direction", () => {
    const tab = mutableStateOf("a");
    show(() => Tabs({ label: "T", tabs, selected: tab.value, onSelect: (t) => (tab.value = t), modifier: Modifier.css({ direction: "rtl" }).style({ direction: "rtl" }) }, () => {}));
    press($("[role=tab]"), "End");
    flushSync();
    press($("[aria-selected=true]"), "ArrowRight");
    expect(tab.value).toBe("a");
  });

  it("bring the selected tab into view by scrolling only their own row", () => {
    const tab = mutableStateOf("a");
    show(() => Tabs({ label: "T", tabs, selected: tab.value, onSelect: (t) => (tab.value = t) }, () => {}));
    const row = $("[role=tablist]");
    const rect = (left: number, width: number) => () => ({ left, width }) as DOMRect;
    Object.defineProperties(row, { scrollWidth: { value: 900 }, clientWidth: { value: 300 } });
    row.getBoundingClientRect = rect(0, 300);
    $$("[role=tab]")[2].getBoundingClientRect = rect(700, 100);
    const scrollBy = (row.scrollBy = vi.fn() as never) as ReturnType<typeof vi.fn>;
    tab.value = "c";
    flushSync();
    expect(scrollBy).toHaveBeenCalledWith({ left: 600, behavior: "smooth" });
  });

  it("have a primary look, and icons without labels that keep a name", () => {
    const look = (more: object) => html(() => Tabs({ label: "T", tabs, selected: "a", onSelect: () => {}, ...more }, () => {}));
    expect(look({ variant: "primary" }).css).toContain("border-bottom:3px solid var(--ui-colors-primary)");
    expect(look({}).css).toContain("border-bottom:2px solid var(--ui-colors-primary)");
    expect(look({ hideLabels: true }).html).toMatch(/aria-label="C"/);
  });
});

describe("NavigationTabs", () => {
  const tabs = [{ label: "Posts", href: "/budi" }, { label: "About", href: "/budi?tab=about" }];
  const current = () => $$("a").map((a) => a.hasAttribute("data-k-current"));

  it("are links, and the most precise address is the open one", () => {
    show(() => NavigationTabs({ label: "Profile", tabs }), "/budi?tab=about");
    flushSync();
    expect([$("nav").getAttribute("aria-label"), current()]).toEqual(["Profile", [false, true]]);
    screen!.dispose();
    show(() => NavigationTabs({ label: "Profile", tabs }), "/budi");
    expect(current()).toEqual([true, false]);
  });

  it("only name the open one to screen readers, also when the address of another matches too", () => {
    show(() => NavigationTabs({ label: "Profile", tabs }), "/budi?tab=about");
    flushSync();
    expect($$("a").map((a) => a.getAttribute("aria-current"))).toEqual(["false", "page"]);
  });
});

it("a whole page is taken over from its exported HTML without changes", () => {
  const Page = () => NavigationSuiteScaffold({
    navigationLabel: "Main", skipLinkLabel: "Skip",
    items: [{ label: "Home", icon, href: "/", badge: () => Badge({ count: 1 }) }],
    topBar: () => TopAppBar({ title: "Title", variant: "medium", actions: () => Button({ loading: false }, () => Text("Go")) }),
    floatingActionButton: () => FloatingActionButton({ contentDescription: "Write", href: "/new" }, icon),
  }, () => {
    Tabs({ label: "T", tabs: [{ id: "a", label: "A" }], selected: "a", onSelect: () => {} }, () => Text("a"));
    ModalNavigationDrawer({ label: "More", open: false, onDismissRequest: () => {} }, () => NavigationDrawerItem({ label: "x", icon, href: "/x" }));
  });
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = html(Page).html;
  const before = container.innerHTML;
  const first = container.firstElementChild;
  const app = renderComposable(container, routed(Page));
  expect(container.innerHTML).toBe(before);
  expect(container.firstElementChild).toBe(first);
  app.dispose();
  container.remove();
});

describe("badges on tabs", () => {
  const html = (look: { iconPosition?: "top"; hideLabels?: boolean }) => renderToString(() => Tabs<string>({
    label: "Sections", tabs: [{ id: "a", label: "Friends", icon: () => Text("ICON"), badge: () => Badge({ count: 4 }) }], selected: "a", onSelect: () => {}, ...look,
  }, () => {})).html;
  const order = (s: string) => ["ICON", ">4<", ">Friends<"].filter((x) => s.includes(x)).sort((x, y) => s.indexOf(x) - s.indexOf(y));

  it("sit on the icon when the label is below it, and after the label otherwise", () => {
    expect(order(html({ iconPosition: "top" }))).toEqual(["ICON", ">4<", ">Friends<"]);
    expect(order(html({}))).toEqual(["ICON", ">Friends<", ">4<"]);
  });
});
