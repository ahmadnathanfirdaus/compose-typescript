import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SnackbarHostState, CompositionLocalProvider, LocalRouter, Modifier, flushSync, mutableStateOf, renderComposable, renderToString, type Composition, type Content, type ModifierChain,
} from "../src/framework.ts";
import {
  Accordion, AlertDialog, Badge, BottomAppBar, BottomSheetScaffold, Button, CircularProgressIndicator, ComposeUiTheme, Dialog, DismissibleNavigationDrawer, Drawer, DropdownMenu,
  DropdownMenuCheckboxItem, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioItem, DropdownSubMenu, FullScreenDialog, LinearProgressIndicator, LoadingOverlay, ModalBottomSheet,
  ModalNavigationDrawer, NavigationBar, NavigationBarItem, NavigationDrawerItem, NavigationProgress, NavigationRail, NavigationRailItem, NavigationTabs, PermanentNavigationDrawer,
  Popup, PullToRefreshBox, RichTooltip, Scaffold, Skeleton, SkeletonCard, SnackbarHost, SwipeToDismissBox, Tabs, Text, Tooltip, TopAppBar, type ComponentName,
} from "../src/ui/index.ts";
import { Router } from "../src/router/router.ts";
import { matchRoute } from "../src/router/routes.ts";

const nothing = () => {};
const text = () => Text("x");
const icon = () => Text("*");
const router = new Router({ routes: [], i18n: { locales: ["en"] } }, matchRoute([], "/", { locales: ["en"] }), { status: 200 });
const routed = (content: Content): Content => () => CompositionLocalProvider([LocalRouter.provides(router)], content);

type Prop = "shape" | "textStyle" | "contentPadding";
interface Case {
  key: ComponentName;
  draw: (p: any) => void;
  colors: string[];
  parts?: string[];
  /** What this component does not have. */
  without?: Prop[];
}
const modal = { open: true, onDismissRequest: nothing, label: "Info" };
const menu = { expanded: true, onDismissRequest: nothing, label: "Actions" };
const floating = ["container", "content", "edge", "border"];
const place = ["content", "selected", "selectedContent", "edge", "border"];
const tabs = [{ id: "a", label: "A", href: "/", icon, selected: true }, { id: "b", label: "B", href: "/b" }];
const said = new SnackbarHostState();
said.show({ text: "Saved", action: { label: "Undo", onClick: nothing }, dismissLabel: "Close" });
const twice = (Item: typeof NavigationDrawerItem) => (p: any) => {
  Item({ label: "Home", icon, selected: true, ...p });
  Item({ label: "Other", icon, ...p, modifier: undefined });
};
const item = { onClick: nothing, leadingIcon: icon, shortcut: "Ctrl+S" };

const cases: Record<string, Case> = {
  Dialog: { key: "dialog", draw: (p) => Dialog({ ...modal, ...p }, text), colors: floating, parts: ["scrim"] },
  Drawer: { key: "drawer", draw: (p) => Drawer({ ...modal, ...p }, text), colors: floating, parts: ["scrim"] },
  FullScreenDialog: { key: "fullScreenDialog", draw: (p) => FullScreenDialog({ ...modal, ...p }, text), colors: floating, parts: ["scrim"] },
  "FullScreenDialog on phones": { key: "fullScreenDialog", draw: (p) => FullScreenDialog({ ...modal, onlyOnPhones: true, ...p }, text), colors: floating },
  AlertDialog: {
    key: "alertDialog", draw: (p) => AlertDialog({ ...modal, title: "Delete?", text: "Gone.", icon, confirmLabel: "Yes", dismissLabel: "No", onConfirm: nothing, ...p }),
    colors: [...floating, "icon"], parts: ["scrim", "icon", "title", "text", "actions"],
  },
  Popup: { key: "popup", draw: (p) => Popup({ ...menu, ...p }, text), colors: floating },
  DropdownMenu: { key: "dropdownMenu", draw: (p) => DropdownMenu({ ...menu, ...p }, () => DropdownMenuItem(item, text)), colors: floating },
  DropdownMenuItem: { key: "dropdownMenuItem", draw: (p) => DropdownMenuItem({ ...item, ...p }, text), colors: ["container", "content"], parts: ["shortcut"] },
  DropdownMenuCheckboxItem: { key: "dropdownMenuItem", draw: (p) => DropdownMenuCheckboxItem({ checked: true, onCheckedChange: nothing, ...p }, text), colors: ["container", "content", "icon"], parts: ["check"] },
  DropdownMenuRadioItem: { key: "dropdownMenuItem", draw: (p) => DropdownMenuRadioItem({ selected: true, onClick: nothing, ...p }, text), colors: ["container", "content", "icon"], parts: ["check"] },
  DropdownSubMenu: { key: "dropdownMenuItem", draw: (p) => DropdownSubMenu({ label: "Share", ...p }, text), colors: ["container", "content", "icon"], parts: ["arrow"] },
  DropdownMenuGroup: { key: "dropdownMenuGroup", draw: (p) => DropdownMenuGroup({ label: "Size", ...p }, text), colors: ["label"], parts: ["label"], without: ["shape"] },
  ModalBottomSheet: { key: "modalBottomSheet", draw: (p) => ModalBottomSheet({ ...modal, dragHandleLabel: "Resize", ...p }, text), colors: [...floating, "handle"], parts: ["scrim", "handle", "content"] },
  "ModalBottomSheet as a dialog": { key: "modalBottomSheet", draw: (p) => ModalBottomSheet({ ...modal, onWideScreens: "dialog", ...p }, text), colors: floating },
  BottomSheetScaffold: {
    key: "bottomSheetScaffold", draw: (p) => BottomSheetScaffold({ sheetLabel: "Results", dragHandleLabel: "More", sheetContent: text, ...p }, text),
    colors: ["container", "content", "border", "handle"], parts: ["sheet", "handle"],
  },
  Tabs: { key: "tabs", draw: (p) => Tabs({ label: "T", tabs, selected: "a", onSelect: nothing, ...p }, text), colors: ["container", ...place], parts: ["tab", "panel"] },
  "Tabs with the accent": { key: "tabs", draw: (p) => Tabs({ label: "T", variant: "primary", tabs, selected: "a", onSelect: nothing, ...p }, text), colors: ["container", ...place] },
  NavigationTabs: { key: "navigationTabs", draw: (p) => NavigationTabs({ label: "T", tabs, ...p }), colors: ["container", ...place], parts: ["tab"] },
  Accordion: { key: "accordion", draw: (p) => Accordion({ title: "How?", ...p }, text), colors: ["container", "content", "border", "icon"], parts: ["header", "title", "arrow", "content"] },
  NavigationBar: { key: "navigationBar", draw: (p) => NavigationBar({ label: "Main", ...p }, text), colors: ["container", "content", "border"] },
  NavigationRail: { key: "navigationRail", draw: (p) => NavigationRail({ label: "Main", ...p }, text), colors: ["container", "content", "border"] },
  PermanentNavigationDrawer: { key: "permanentNavigationDrawer", draw: (p) => PermanentNavigationDrawer({ label: "Main", ...p }, text), colors: ["container", "content", "border"] },
  DismissibleNavigationDrawer: { key: "dismissibleNavigationDrawer", draw: (p) => DismissibleNavigationDrawer({ label: "Main", open: true, ...p }, text), colors: ["container", "content", "border"] },
  ModalNavigationDrawer: { key: "modalNavigationDrawer", draw: (p) => ModalNavigationDrawer({ ...modal, ...p }, text), colors: [...floating, "scrim"] },
  NavigationBarItem: { key: "navigationBarItem", draw: twice(NavigationBarItem), colors: [...place, "icon"], parts: ["icon", "label"] },
  NavigationRailItem: { key: "navigationRailItem", draw: twice(NavigationRailItem), colors: [...place, "icon"], parts: ["icon", "label"] },
  NavigationDrawerItem: { key: "navigationDrawerItem", draw: twice(NavigationDrawerItem), colors: [...place, "icon"], parts: ["icon", "label"] },
  Scaffold: { key: "scaffold", draw: (p) => Scaffold({ skipLinkLabel: "Skip", ...p }, text), colors: ["container", "content"], parts: ["content", "skipLink"], without: ["shape"] },
  TopAppBar: {
    key: "topAppBar", draw: (p) => TopAppBar({ title: "Home", navigationIcon: icon, actions: icon, ...p }), colors: ["container", "content", "border", "scrolled"],
    parts: ["title", "navigationIcon", "actions"],
  },
  BottomAppBar: { key: "bottomAppBar", draw: (p) => BottomAppBar({ label: "Edit", ...p }, text), colors: ["container", "content", "border"] },
  SnackbarHost: { key: "snackbar", draw: (p) => SnackbarHost(said, p), colors: [...floating, "action"], parts: ["message", "action", "dismiss"] },
  LinearProgressIndicator: { key: "linearProgressIndicator", draw: (p) => LinearProgressIndicator({ label: "Upload", progress: 0.5, ...p }), colors: ["track", "indicator"], without: ["textStyle", "contentPadding"] },
  CircularProgressIndicator: { key: "circularProgressIndicator", draw: (p) => CircularProgressIndicator({ label: "Upload", progress: 0.5, ...p }), colors: ["track", "indicator"], without: ["shape", "textStyle", "contentPadding"] },
  "CircularProgressIndicator that spins": { key: "circularProgressIndicator", draw: (p) => CircularProgressIndicator({ label: "Upload", ...p }), colors: ["track", "indicator"], without: ["shape", "textStyle", "contentPadding"] },
  NavigationProgress: { key: "navigationProgress", draw: (p) => NavigationProgress({ label: "Loading", ...p }), colors: ["indicator"], without: ["shape", "textStyle", "contentPadding"] },
  LoadingOverlay: { key: "loadingOverlay", draw: (p) => LoadingOverlay({ active: true, label: "Saving", delayMillis: 0, ...p }, text), colors: [], without: ["shape", "textStyle", "contentPadding"] },
  Skeleton: { key: "skeleton", draw: (p) => Skeleton(p), colors: ["container"], without: ["textStyle", "contentPadding"] },
  SkeletonCard: { key: "skeletonCard", draw: (p) => SkeletonCard(p), colors: ["container", "border"], without: ["textStyle"] },
  PullToRefreshBox: {
    key: "pullToRefreshBox", draw: (p) => PullToRefreshBox({ isRefreshing: true, onRefresh: nothing, labels: { refresh: "Refresh", refreshing: "Refreshing" }, ...p }, text),
    colors: floating, parts: ["indicator", "button"], without: ["textStyle"],
  },
  SwipeToDismissBox: {
    key: "swipeToDismissBox", draw: (p) => SwipeToDismissBox({ endToStart: { label: "Delete", background: text, onDismiss: nothing }, ...p }, text), colors: ["container"], parts: ["item", "actions"],
  },
};

const GIVEN: Record<Prop, [unknown, RegExp]> = {
  shape: [13, /border-radius:13px|--k-corner:13px|border-radius:max\(0px, 13px|border-radius:13px 13px 0 0/],
  textStyle: [{ fontSize: "21.5px" }, /font-size:21\.5px/],
  contentPadding: [11, /padding-left:11px/],
};
const colorOf = (name: string) => `rgb(1 2 ${[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 255})`;
const lookOf = ({ colors, parts = [], without = [] }: Case) => ({
  ...Object.fromEntries((Object.keys(GIVEN) as Prop[]).filter((prop) => !without.includes(prop)).map((prop) => [prop, GIVEN[prop][0]])),
  colors: Object.fromEntries(colors.map((name) => [name, colorOf(name)])),
  parts: Object.fromEntries(parts.map((name) => [name, Modifier.attr("data-part", name)])),
});
const render = (content: Content) => renderToString(routed(content));
/** Everything that a screen reader or the keyboard knows about it. */
const meaningOf = (html: string) =>
  [...html.matchAll(/<(\w+)([^>]*)>([^<]*)/g)].map(([, tag, attrs, words]) => [tag, [...attrs.matchAll(/\s(role|aria-[\w-]+|type|tabindex|disabled|href|inert|hidden|open)(="[^"]*")?/g)].map((m) => m[0]).sort().join(""), words].join("|"));

beforeEach(() => vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }));
afterEach(() => vi.unstubAllGlobals());

describe.each(Object.entries(cases))("the look of %s", (_, it_) => {
  const look = lookOf(it_);
  const changed = render(() => it_.draw(look));

  it("takes corners, text, spacing, and colors", () => {
    for (const prop of Object.keys(GIVEN) as Prop[]) if (!it_.without?.includes(prop)) expect(changed.css, prop).toMatch(GIVEN[prop][1]);
    for (const name of it_.colors) expect(changed.css, name).toContain(colorOf(name));
  });

  it("gives access to its parts", () => {
    const parts = it_.parts ?? [];
    expect(parts.filter((name) => !changed.html.includes(`data-part="${name}"`))).toEqual([]);
  });

  it("can be set for all of them by a theme", () => {
    const themed = render(() => ComposeUiTheme({ components: { [it_.key]: look } }, () => it_.draw({})));
    expect(themed.html).toBe(changed.html);
  });

  it("says the same to screen readers and the keyboard, whatever it looks like", () => {
    expect(meaningOf(changed.html)).toEqual(meaningOf(render(() => it_.draw({})).html));
  });

  it("lets a modifier win in every state", () => {
    const { html, css } = render(() => it_.draw({ ...look, modifier: Modifier.testTag("outer").background("gold").css({ opacity: "0.9" }) }));
    const classes = html.match(/<[^>]*data-testid="outer"[^>]*>/)?.[0].match(/class="([^"]*)"/)?.[1].split(" ") ?? [];
    expect(classes.length).toBeGreaterThan(0);
    const values = (property: string) => classes.flatMap((name) => [...css.matchAll(new RegExp(`\\.${name}(?::[^{]*)?\\{${property}:([^}]*)\\}`, "g"))].map((m) => m[1]));
    expect([values("background"), values("opacity")]).toEqual([["gold"], ["0.9"]]);
  });
});

describe("tooltips", () => {
  let app: Composition | undefined;
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { app?.dispose(); vi.useRealTimers(); });
  const open = (content: Content): HTMLElement => {
    vi.advanceTimersByTime(10_000);
    const box = document.createElement("div");
    document.body.replaceChildren(box);
    app = renderComposable(box, content);
    box.querySelector("button")!.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    vi.advanceTimersByTime(600);
    flushSync();
    return box.querySelector<HTMLElement>("[popover]")!;
  };
  const has = (element: Element, m: ModifierChain) => (m.toProps().classes ?? []).every((name) => element.classList.contains(name));
  const button = () => Button({}, text);
  const look = { shape: 13, contentPadding: 11, colors: { container: "teal", content: "ivory", border: "navy" }, modifier: Modifier.testTag("own") };

  it.each([["plain", (p: object) => Tooltip({ text: "Saves a copy", ...p }, button)], ["rich", (p: object) => RichTooltip({ text: "Saves a copy", title: "Copy", action: text, ...p }, button)]])("a %s one takes corners, spacing, and colors", (_, draw) => {
    const box = open(() => draw(look));
    for (const m of [Modifier.borderRadius(13), Modifier.padding(11), Modifier.background("teal"), Modifier.color("ivory"), Modifier.border(1, "navy")]) expect(has(box, m)).toBe(true);
    expect(box.dataset.testid).toBe("own");
    app!.dispose();
    const themed = open(() => ComposeUiTheme({ components: { tooltip: look, richTooltip: look } }, () => draw({})));
    expect(has(themed, Modifier.background("teal").borderRadius(13))).toBe(true);
  });
  it("a rich one gives access to its parts", () => {
    const parts = { title: Modifier.id("t1"), text: Modifier.id("t2"), action: Modifier.id("t3") };
    const box = open(() => RichTooltip({ text: "Saves a copy", title: "Copy", action: text, parts }, button));
    expect(["t1", "t2", "t3"].map((id) => box.querySelector(`#${id}`)?.textContent)).toEqual(["Copy", "Saves a copy", "x"]);
  });
});

it("the box of a loading overlay can be changed once it shows", async () => {
  vi.useFakeTimers();
  const box = document.createElement("div");
  const app = renderComposable(box, () => LoadingOverlay({ active: true, label: "Saving", delayMillis: 0, colors: { container: "teal", scrim: "gold" }, parts: { message: Modifier.id("message") } }, text));
  vi.advanceTimersByTime(50);
  flushSync();
  const message = box.querySelector("#message")!;
  expect(message.classList.contains(Modifier.background("teal").toProps().classes![0])).toBe(true);
  expect(message.parentElement!.classList.contains(Modifier.background("gold").toProps().classes![0])).toBe(true);
  app.dispose();
  vi.useRealTimers();
});

describe("the look itself", () => {
  /** The rules of the components, without those of the page and the theme. */
  const rulesOf = (css: string) => css.split("@layer ").filter((rule) => !rule.startsWith("k.reset.theme"));
  const page = new Set(rulesOf(render(nothing).css));

  it.each(Object.entries(cases))("%s has no fixed color, and no duration outside of the theme", (_, { draw }) => {
    const own = rulesOf(render(() => draw({})).css).filter((rule) => !page.has(rule) && !rule.includes("forced-colors") && !rule.includes("mask-image"));
    expect(own.filter((rule) => /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(|[:\s,(](white|black|gray|red)\b/i.test(rule))).toEqual([]);
    expect(own.filter((rule) => /transition[\w-]*:[^;}]*[\d.]m?s\b/.test(rule))).toEqual([]);
  });

  it("menus and dialogs float, and bars lie flat with a line", () => {
    const css = (draw: Content) => rulesOf(render(draw).css).join("");
    for (const draw of [cases.Dialog, cases.DropdownMenu, cases.Popup]) expect(css(() => draw.draw({}))).toContain("box-shadow:0 var(--ui-sizes-edge) 0 var(--ui-colors-keyEdge), var(--ui-shadows-level4)");
    for (const draw of [cases.NavigationRail, cases.BottomAppBar, cases.NavigationBar, cases.TopAppBar]) {
      expect(css(() => draw.draw({}))).toMatch(/border-(top|bottom|inline-end):1px solid var\(--ui-colors-outline\)/);
      expect(css(() => draw.draw({}))).not.toContain("{box-shadow:0 var(--ui-sizes-edge)");
    }
  });

  it("the open place is a raised key, in tabs, bars, rails, and drawers alike", () => {
    const EDGE = "box-shadow:0 var(--ui-sizes-edgeSmall) 0 var(--ui-colors-keyEdge)";
    for (const name of ["Tabs", "NavigationTabs", "NavigationBarItem", "NavigationRailItem", "NavigationDrawerItem"]) expect(render(() => cases[name].draw({})).css, name).toContain(EDGE);
    expect(render(() => NavigationDrawerItem({ label: "Home", icon })).css).not.toContain(EDGE);
  });

  it("a submenu looks like the menu it belongs to", () => {
    const box = document.createElement("div");
    document.body.replaceChildren(box);
    const app = renderComposable(box, () => DropdownMenu({ ...menu, shape: 13, colors: { container: "teal" } }, () => DropdownSubMenu({ label: "Share" }, () => DropdownMenuItem(item, text))));
    box.querySelector<HTMLElement>("[aria-haspopup]")!.click();
    flushSync();
    const [outer, inner] = box.querySelectorAll("[role=menu]");
    const look = Modifier.background("teal").borderRadius(13).toProps().classes!;
    expect([outer, inner].map((x) => look.every((name) => x.classList.contains(name)))).toEqual([true, true]);
    app.dispose();
  });

  it("a menu that was never opened costs nothing but its own scope", () => {
    expect(render(() => DropdownMenu({ ...menu, expanded: false }, text)).html).toBe("");
  });
});

it("a progress bar of unknown length keeps its moving part, whatever the color of the track", () => {
  const { css } = render(() => LinearProgressIndicator({ label: "Upload", colors: { track: "teal" } }));
  expect(css).toMatch(/:indeterminate\{background-image:linear-gradient\([^}]*!important;background-size:50% 100%!important/);
});

describe("tabs that do not fit", () => {
  const shown = (position: number, direction = "ltr") => {
    const box = document.createElement("div");
    document.body.replaceChildren(box);
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    const app = renderComposable(box, () => Tabs({ label: "T", tabs: [{ id: "a", label: "A", badge: () => Badge() }], selected: "a", onSelect: nothing, modifier: Modifier.style({ direction }) }, text));
    const row = box.querySelector<HTMLElement>("[role=tablist]")!;
    Object.defineProperty(row, "scrollLeft", { value: position, configurable: true });
    row.dispatchEvent(new Event("scroll"));
    const more = row.getAttribute("data-k-more");
    app.dispose();
    vi.restoreAllMocks();
    return more;
  };
  it("fade out on the sides where there are more", () => {
    expect([shown(0), shown(200), shown(600)]).toEqual(["right", "left right", "left"]);
    expect([shown(0, "rtl"), shown(-600, "rtl")]).toEqual(["left", "right"]);
  });
  it("say nothing about it in exported HTML", () => {
    const selected = mutableStateOf("a");
    expect(render(() => Tabs({ label: "T", tabs, selected: selected.value, onSelect: nothing }, text)).html).not.toContain("data-k-more=");
  });
});
