import { afterEach, describe, expect, it, vi } from "vitest";
import { Box, CompositionLocalProvider, contextMenuItem, Element, flushSync, key, LocalRouter, Modifier, mutableStateOf } from "../src/framework.ts";
import {
  AppBar, BottomNavigation, BottomNavigationAction, Breadcrumbs, ContextMenu, Divider, Drawer, MaterialTheme, Menu, Menubar, MenubarItem, MenubarMenu, MenuCheckboxItem, MenuGroup, MenuItem, MenuList,
  MenuRadioItem, MobileStepper, Modal, Pagination, PaginationItem, Popover, Scaffold, SpeedDial, SpeedDialAction, SpeedDialIcon, StepButton, StepContent, StepIcon, StepLabel, Stepper, SubMenu, SvgIcon, Tab, TabContext,
  TablePagination, TabPanel, Tabs, Toolbar, Typography, type DrawerProps, type StepperProps,
} from "../src/material/index.ts";
import { dialogBehavior, menuBehavior, popupBehavior, usePopupInside } from "./basic-overlay-behavior.ts";
import { checkLook, disposeAll, render, routed, rulesOf, show, stylesOf } from "./material-looks.ts";

afterEach(() => { disposeAll(); vi.useRealTimers(); });
const none = () => {};
const text = (words = "Text") => () => Typography(words);
const icon = () => SvgIcon("M1 1z");
const FACE = ["container", "content", "border"];

checkLook("AppBar", { name: "appBar", draw: (p) => AppBar(p, text()), colors: FACE });
checkLook("AppBar that is transparent", { name: "appBar", draw: (p) => AppBar({ color: "transparent", position: "static", ...p }, text()), colors: ["content"] });
checkLook("AppBar that follows the page", { name: "appBar", draw: (p) => AppBar({ hideOnScroll: true, elevateOnScroll: true, ...p }, text()), colors: FACE });
checkLook("Toolbar", { name: "toolbar", draw: (p) => Toolbar(p, text()), colors: FACE });
checkLook("BottomNavigation", { name: "bottomNavigation", draw: (p) => BottomNavigation({ contentDescription: "Main", ...p }, none), colors: FACE });
checkLook("BottomNavigationAction", { name: "bottomNavigationAction", draw: (p) => BottomNavigationAction({ label: "Home", icon, ...p }), colors: ["container", "content"], parts: ["label"] });
const crumbs = [{ label: "Shop", href: "/shop" }, { label: "Shoes", href: "/shop/shoes" }, { label: "Sneaker" }];
checkLook("Breadcrumbs", { name: "breadcrumbs", draw: (p) => Breadcrumbs({ items: crumbs, ...p }), colors: ["content", "current", "separator"], parts: ["link", "current", "separator", "more"] });
for (const variant of ["temporary", "persistent", "permanent", "mini"] as const) {
  checkLook(`Drawer, ${variant}`, { name: "drawer", draw: (p) => Drawer({ variant, open: true, contentDescription: "Menu", ...p }, text()), colors: variant === "temporary" ? [...FACE, "backdrop"] : FACE, opens: variant === "temporary" });
}
checkLook("Drawer at the top of the page", { name: "drawer", draw: (p) => Drawer({ variant: "persistent", anchor: "top", open: true, contentDescription: "Menu", ...p }, text()), colors: FACE });
checkLook("Menu", { name: "menu", draw: (p) => Menu({ open: true, onDismissRequest: none, contentDescription: "More", ...p }, none), colors: FACE, opens: true });
checkLook("MenuList", { name: "menu", draw: (p) => MenuList({ contentDescription: "More", ...p }, none), colors: FACE });
checkLook("MenuItem", { name: "menuItem", draw: (p) => MenuItem({ onClick: none, hint: "Ctrl+C", ...p }, text()), colors: FACE, parts: ["hint"] });
checkLook("MenuItem that is chosen", { name: "menuItem", draw: (p) => MenuItem({ onClick: none, selected: true, ...p }, text()), colors: ["selected", "content"] });
checkLook("MenuCheckboxItem", { name: "menuItem", draw: (p) => MenuCheckboxItem({ checked: true, onCheckedChange: none, ...p }, text()), colors: FACE, parts: ["check"] });
checkLook("MenubarItem", { name: "menubarItem", draw: (p) => Menubar({ contentDescription: "Document", modifier: p.modifier as never }, () => MenubarItem({ onClick: none, ...p, modifier: undefined }, text())), colors: FACE });
checkLook("Menubar", { name: "menubar", draw: (p) => Menubar({ contentDescription: "Document", ...p }, none), colors: FACE });
checkLook("Modal", { name: "modal", draw: (p) => Element("section", { modifier: p.modifier as never }, () => Modal({ open: true, onDismissRequest: none, contentDescription: "Photo", ...p, modifier: undefined }, text())), colors: [], parts: ["backdrop"], without: ["textStyle"], opens: true });
checkLook("Popover", { name: "popover", draw: (p) => Popover({ open: true, onDismissRequest: none, contentDescription: "Filter", ...p }, text()), colors: FACE, opens: true });
const pages = { page: 3, count: 9, onPageChange: none };
checkLook("Pagination", { name: "pagination", draw: (p) => Pagination({ ...pages, ...p }), colors: [...FACE, "selected", "selectedContent"], parts: ["icon"] });
checkLook("Pagination with a color", { name: "pagination", draw: (p) => Pagination({ ...pages, color: "primary", variant: "outlined", ...p }), colors: ["border"] });
checkLook("TablePagination", { name: "tablePagination", draw: (p) => TablePagination({ as: "div", ...pages, rowsPerPage: 10, ...p }), colors: ["container", "content"], parts: ["toolbar", "selectLabel", "select", "displayedRows", "actions"] });
const dial = { open: true, onOpenChange: none, contentDescription: "New" };
checkLook("SpeedDial", { name: "speedDial", draw: (p) => SpeedDial({ ...dial, ...p }, none), colors: FACE, parts: ["fab", "actions"] });
checkLook("SpeedDialAction", { name: "speedDialAction", draw: (p) => SpeedDial({ ...dial, modifier: p.modifier as never }, () => SpeedDialAction({ label: "Photo", icon, onClick: none, showLabel: true, ...p, modifier: undefined })), colors: [...FACE, "label"], parts: ["label"] });
const steps = [{ label: "Address" }, { label: "Payment" }, { label: "Check", optional: true, description: "If you want" }];
const order = { contentDescription: "Order", steps, activeStep: 1 };
const STEP_PARTS = ["step", "iconContainer", "labelContainer"];
checkLook("Stepper", { name: "stepper", draw: (p) => Stepper({ ...order, ...p }), colors: ["container", "content", "active", "activeContent", "icon", "label", "line"], parts: [...STEP_PARTS, "optional", "connector", "label", "stepIcon"] });
checkLook("Stepper that is vertical", { name: "stepper", draw: (p) => Stepper({ ...order, orientation: "vertical", ...p }, () => { StepLabel(); StepContent(text()); }), colors: ["active", "line"], parts: [...STEP_PARTS, "content", "connector"] });
checkLook("Stepper with a mistake", { name: "stepper", draw: (p) => Stepper({ ...order, steps: [{ label: "Address", error: true }], ...p }), colors: ["error"], parts: ["stepIcon"] });
checkLook("MobileStepper", { name: "mobileStepper", draw: (p) => MobileStepper({ steps: 4, activeStep: 1, ...p }), colors: ["container", "content", "active", "icon"], parts: ["dots", "dot"] });
checkLook("Tabs", { name: "tabs", draw: (p) => Tabs({ contentDescription: "Account", value: "a", ...p }, () => { Tab({ value: "a", label: "A" }); Tab({ value: "b", label: "B" }); }), colors: [...FACE, "selected", "indicator"], parts: ["scroller", "list", "indicator"] });
checkLook("Tab", { name: "tab", draw: (p) => Tabs({ contentDescription: "Account", value: "a", modifier: p.modifier as never }, () => { Tab({ value: "a", label: "A", icon, ...p, modifier: undefined }); Tab({ value: "b", label: "B", ...p, modifier: undefined, parts: undefined }); }), colors: ["container", "content", "selected"], parts: ["icon"] });
checkLook("TabPanel", { name: "tabPanel", draw: (p) => TabContext({ value: "a", onValueChange: none }, () => TabPanel({ value: "a", ...p }, text())), colors: ["container", "content"] });
checkLook("Scaffold", { name: "scaffold", draw: (p) => Scaffold({ appBar: none, skipLinkLabel: "Skip", ...p }, text()), colors: ["container", "content"], parts: ["content", "skipLink"], without: ["shape"] });

usePopupInside((open, onDismissRequest) => Popover({ open, onDismissRequest, contentDescription: "Inside" }, () => Element("button", { text: "in the popup" })));
menuBehavior("Menu", {
  Menu: ({ expanded, label, ...p }, content) => Menu({ ...p, open: expanded, contentDescription: label }, content), Item: MenuItem, CheckboxItem: MenuCheckboxItem, RadioItem: MenuRadioItem, Group: MenuGroup, SubMenu,
});
popupBehavior("Popover", ({ expanded, label, ...p }, content) => Popover({ ...p, open: expanded, contentDescription: label }, content));
dialogBehavior("Modal", ({ label, ...p }, content) => Modal({ ...p, contentDescription: label }, content));

const press = (el: Element, name: string, init: KeyboardEventInit = {}) => { const e = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }); el.dispatchEvent(e); flushSync(); return e; };
const click = (el: Element) => { (el as HTMLElement).click(); flushSync(); };
const focused = () => document.activeElement?.textContent;
const wait = async (ms = 0) => { await new Promise((done) => setTimeout(done, ms)); flushSync(); };
/** The page is at this address. */
const at = (path: string, content: () => void) => () => CompositionLocalProvider([LocalRouter.provides({
  match: { path: path.split("?")[0], locale: "en", params: {} }, href: (to: string) => to, query: (name: string) => new URLSearchParams(path.split("?")[1]).get(name), navigate: none, prefetch: none, hasLazyPages: false,
} as never)], content);

describe("AppBar", () => {
  it("is a header with the color of the theme in light mode, and gray in dark mode", () => {
    const { html } = render(() => AppBar(() => Toolbar(text("News"))));
    expect(html).toMatch(/^<header /);
    const container = (more: object) => stylesOf(() => AppBar(more, none), "header")["background-color"];
    expect(container({})).toBe("light-dark(var(--material-colors-primary), var(--material-colors-backgroundPaper))");
    expect(container({ enableColorOnDark: true })).toBe("var(--material-colors-primary)");
    expect(container({ color: "transparent" })).toBe("transparent");
  });

  it("lies flat until something is below it, and leaves while people scroll down", () => {
    const box = show(() => AppBar({ position: "sticky", hideOnScroll: true, elevateOnScroll: true }, text()));
    const bar = box.querySelector("header")!;
    const scrollTo = (y: number) => { Object.defineProperty(window, "scrollY", { value: y, configurable: true }); window.dispatchEvent(new Event("scroll")); };
    Object.defineProperty(bar, "offsetHeight", { value: 64 });
    expect(bar.hasAttribute("data-k-scrolled")).toBe(false);
    scrollTo(200);
    expect([bar.hasAttribute("data-k-scrolled"), bar.hasAttribute("data-k-hidden")]).toEqual([true, true]);
    scrollTo(120);
    expect([bar.hasAttribute("data-k-scrolled"), bar.hasAttribute("data-k-hidden")]).toEqual([true, false]);
    scrollTo(0);
    expect(bar.hasAttribute("data-k-scrolled")).toBe(false);
  });

  it("has a row of 56, 48, and 64px, and an empty one to begin a page with", () => {
    expect(render(() => Toolbar()).html).toMatch(/^<div [^>]*><\/div>$/);
    expect(rulesOf(() => Toolbar()).join("")).toMatch(/orientation:landscape\)\{\[data-m-bar-height\]\{--m-bar-phone:48px/);
    expect(stylesOf(() => Toolbar({ variant: "dense" }), "div")["--m-bar-height"]).toBe("48px");
  });
});

describe("BottomNavigation", () => {
  it("follows the address with links, which are in the exported HTML", () => {
    const content = at("/friends/new", () => BottomNavigation({ contentDescription: "Main" }, () => {
      BottomNavigationAction({ label: "Home", icon, href: "/" });
      BottomNavigationAction({ label: "Friends", icon, href: "/friends" });
    }));
    const { html } = render(content);
    expect(html).toMatch(/^<nav [^>]*aria-label="Main"/);
    expect(html.match(/<a [^>]*>/g)!.map((a) => [/href="([^"]*)"/.exec(a)![1], /aria-current="([^"]*)"/.exec(a)![1]])).toEqual([["/", "false"], ["/friends", "page"]]);
  });

  it("changes a value with buttons, and keeps hidden labels for screen readers", () => {
    const value = mutableStateOf("a");
    const box = show(() => BottomNavigation({ contentDescription: "Main", value: value.value, onValueChange: (next) => { value.value = next; } }, () => {
      for (const name of ["a", "b"]) key(name, () => BottomNavigationAction({ label: name, icon }));
    }));
    const [a, b] = box.querySelectorAll("button");
    click(b);
    expect([value.value, a.getAttribute("aria-current"), b.getAttribute("aria-current"), a.textContent]).toEqual(["b", null, "true", "a"]);
  });
});

describe("Breadcrumbs", () => {
  it("are a named list of links with the open page at the end", () => {
    const { html } = render(() => Breadcrumbs({ items: crumbs, structuredData: false }));
    expect(html).toMatch(/^<nav [^>]*aria-label="breadcrumb"/);
    expect(html.match(/<a /g)).toHaveLength(2);
    expect(html).toMatch(/aria-current="page"[^>]*><span[^>]*>Sneaker/);
  });

  it("leave out those in the middle, and show them with a press, where the focus goes on", () => {
    const items = [...["a", "b", "c", "d", "e"].map((label) => ({ label, href: `/${label}` })), { label: "f" }];
    const box = show(() => Breadcrumbs({ items, maxItems: 4, itemsBeforeCollapse: 2, itemsAfterCollapse: 1, structuredData: false }));
    const seen = () => [...box.querySelectorAll("li")].filter((li) => !li.hasAttribute("data-k-away")).map((li) => li.textContent!.replace("/", "")).join(" ");
    expect(seen()).toBe("a b  f");
    const more = box.querySelector<HTMLElement>("[aria-label='Show path']")!;
    more.focus();
    click(more);
    expect([seen(), focused()]).toEqual(["a b c d e f", "c"]);
    expect(box.querySelector("ol")!.getAttribute("data-k-crumbs")).toBe("wrap");
  });
});

describe("Drawer", () => {
  const LINKS = () => Element("a", { attrs: { href: "/inbox" }, text: "Inbox" });
  const drawer = (p: Partial<DrawerProps>) => () => Drawer({ contentDescription: "Main menu", ...p }, LINKS);

  it("has its links in the exported HTML while it is closed, out of reach", () => {
    for (const variant of ["temporary", "persistent", "mini"] as const) expect(render(drawer({ variant })).html, variant).toContain('href="/inbox"');
    expect(render(drawer({ variant: "persistent", anchor: "top" })).html).toContain('href="/inbox"');
    const shown = (open: boolean) => stylesOf(drawer({ open }), "dialog").display;
    expect([shown(true), shown(false)]).toEqual(["flex", "none"]);
    expect(stylesOf(drawer({ variant: "persistent" }), "nav").visibility).toBe("hidden");
    expect(stylesOf(drawer({ variant: "persistent", anchor: "bottom" }), "nav").visibility).toBe("hidden");
    // The strip of icons can still be used.
    expect(stylesOf(drawer({ variant: "mini" }), "nav").visibility).toBeUndefined();
  });

  it("asks to close with Escape, a press next to it, and a link", () => {
    const close = vi.fn();
    const box = show(drawer({ open: true, onDismissRequest: close }));
    const dialog = box.querySelector("dialog")!;
    expect([dialog.open, dialog.getAttribute("aria-label")]).toEqual([true, "Main menu"]);
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
    click(dialog);
    dialog.querySelector("a")!.addEventListener("click", (e) => e.preventDefault());
    click(dialog.querySelector("a")!);
    expect(close).toHaveBeenCalledTimes(3);
  });

  it("is at every edge, and wide or narrow as a mini one", () => {
    const side = (anchor: DrawerProps["anchor"]) => /data-k-side="(\w+)"/.exec(render(drawer({ anchor })).html)?.[1];
    expect([side("start"), side("end"), side("top"), side("bottom")]).toEqual([undefined, "end", "top", "bottom"]);
    const width = (open: boolean) => stylesOf(drawer({ variant: "mini", open }), "nav");
    expect([width(false).width, width(true).width]).toEqual(["57px", "240px"]);
  });
});

describe("Menu", () => {
  const open = (content: () => void, more: object = {}) => {
    const isOpen = mutableStateOf(false);
    const box = show(() => Box(() => {
      Element("button", { attrs: { "aria-haspopup": "menu" }, text: "More", on: { click: () => { isOpen.value = true; } } });
      Menu({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, contentDescription: "More", ...more }, content);
    }));
    const button = box.querySelector("button")!;
    button.focus();
    click(button);
    return { box, isOpen, button };
  };

  it("has a name, and moves with the keys", () => {
    const { box, isOpen, button } = open(() => { MenuItem({ onClick: none }, text("Cut")); MenuItem({ onClick: none, enabled: false }, text("Copy")); MenuItem({ onClick: none }, text("Paste")); });
    expect(box.querySelector("[role=menu]")!.getAttribute("aria-label")).toBe("More");
    expect(focused()).toBe("Cut");
    press(document.activeElement!, "ArrowDown");
    expect(focused()).toBe("Paste");
    press(document.activeElement!, "c");
    expect(focused()).toBe("Cut");
    press(document.activeElement!, "Escape");
    expect([isOpen.value, document.activeElement === button]).toEqual([false, true]);
  });

  it("begins with the item that is chosen", () => {
    const { box } = open(() => { MenuItem({ onClick: none }, text("Small")); MenuItem({ onClick: none, selected: true }, text("Large")); });
    expect(focused()).toBe("Large");
    expect(box.querySelectorAll("[aria-current=true]")).toHaveLength(1);
  });

  it("holds links, marks, groups, and lines", () => {
    const checked = mutableStateOf(false);
    const { box } = open(() => {
      MenuItem({ href: "/account" }, text("Account"));
      Divider();
      MenuCheckboxItem({ checked: checked.value, onCheckedChange: (next) => { checked.value = next; } }, text("Grid"));
      MenuGroup({ label: "Size" }, () => { MenuRadioItem({ selected: true, onClick: none }, text("S")); MenuRadioItem({ selected: false, onClick: none }, text("L")); });
    });
    const link = box.querySelector("a")!;
    expect([link.getAttribute("role"), link.getAttribute("href"), link.getAttribute("tabindex")]).toEqual(["menuitem", "/account", "-1"]);
    expect(box.querySelector("hr")).not.toBeNull();
    click(box.querySelector("[role=menuitemcheckbox]")!);
    expect(box.querySelector("[role=menuitemcheckbox]")!.getAttribute("aria-checked")).toBe("true");
    const group = box.querySelector("[role=group]")!;
    expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe("Size");
    expect([...group.querySelectorAll("[role=menuitemradio]")].map((x) => x.getAttribute("aria-checked"))).toEqual(["true", "false"]);
  });

  it("opens another menu with the arrow key, which looks like the first one", () => {
    const { box } = open(() => SubMenu({ label: "Share" }, () => MenuItem({ onClick: none }, text("Mail"))), { colors: { container: "rgb(1 2 3)" }, dense: true });
    press(document.activeElement!, "ArrowRight");
    const [first, second] = box.querySelectorAll("[role=menu]");
    expect([focused(), second.getAttribute("aria-label")]).toEqual(["Mail", "Share"]);
    const shared = (name: string) => [...first.classList].filter((c) => second.classList.contains(c)).some((c) => rulesOf(() => Menu({ open: true, onDismissRequest: none, contentDescription: "x", colors: { container: "rgb(1 2 3)" } }, none)).some((rule) => rule.includes(`.${c}{${name}`)));
    expect(shared("background-color:rgb(1 2 3)")).toBe(true);
  });

  it("makes its items lower with `dense`, but not because of a dense list around it", () => {
    const height = (draw: () => void) => stylesOf(draw, "button")["min-height"];
    const item = () => MenuItem({ onClick: none }, text());
    expect(height(() => MenuList({ contentDescription: "x", dense: true }, item))).toContain("32px");
    expect(height(() => MenuList({ contentDescription: "x" }, item))).toContain("48px");
    expect(height(() => MaterialTheme({ components: { menu: { dense: true } } }, () => MenuList({ contentDescription: "x" }, item)))).toContain("32px");
  });
});

describe("MenuList", () => {
  it("is one stop for Tab, and the arrow keys go through it", async () => {
    const box = show(() => MenuList({ contentDescription: "Edit" }, () => { for (const name of ["Cut", "Copy", "Paste"]) key(name, () => MenuItem({ onClick: none, selected: name === "Copy" }, text(name))); }));
    const stops = () => [...box.querySelectorAll("[role=menuitem]")].filter((x) => x.getAttribute("tabindex") === "0").map((x) => x.textContent);
    expect(stops()).toEqual(["Copy"]);
    box.querySelector<HTMLElement>("[tabindex='0']")!.focus();
    press(document.activeElement!, "ArrowDown");
    expect([focused(), stops()]).toEqual(["Paste", ["Paste"]]);
    press(document.activeElement!, "ArrowDown");
    expect(focused()).toBe("Cut");
  });
});

describe("ContextMenu", () => {
  it("opens for what was pressed, and closes when something was chosen", () => {
    const seen: string[] = [];
    const box = show(() => ContextMenu<string>({ contentDescription: "Row", onlyItems: true, menu: ({ item }) => MenuItem({ onClick: () => seen.push(item) }, text(`Delete ${item}`)) }, () => {
      for (const name of ["one", "two"]) key(name, () => Element("p", { modifier: contextMenuItem(name), text: name }));
    }));
    box.querySelectorAll("p")[1].dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));
    flushSync();
    expect(box.querySelector("[role=menu]")!.getAttribute("aria-label")).toBe("Row");
    click(box.querySelector("[role=menuitem]")!);
    expect(seen).toEqual(["two"]);
  });
});

describe("Menubar", () => {
  it("is one stop for Tab, and the arrow keys go along the bar and into its menus", () => {
    const box = show(() => Menubar({ contentDescription: "Document" }, () => {
      MenubarMenu({ label: "File" }, () => MenuItem({ onClick: none }, text("Save")));
      MenubarMenu({ label: "Edit" }, () => MenuItem({ onClick: none }, text("Cut")));
      MenubarItem({ onClick: none }, text("Help"));
    }));
    const bar = box.querySelector("[role=menubar]")!;
    expect([bar.getAttribute("aria-label"), bar.querySelectorAll("[tabindex='0']").length]).toEqual(["Document", 1]);
    bar.querySelector("button")!.focus();
    press(document.activeElement!, "ArrowDown");
    expect(focused()).toBe("Save");
    press(document.activeElement!, "ArrowRight");
    expect(focused()).toBe("Cut");
    press(document.activeElement!, "Escape");
    expect(focused()).toBe("Edit");
  });
});

describe("Popover and Modal", () => {
  it("are dialogs with a name, and a Popover can leave the focus alone", () => {
    const box = show(() => { Popover({ open: true, onDismissRequest: none, contentDescription: "Filter" }, () => Element("button", { text: "Inside" })); });
    expect([box.querySelector("[role=dialog]")!.getAttribute("aria-label"), focused()]).toEqual(["Filter", "Inside"]);
    disposeAll();
    const quiet = show(() => Popover({ open: true, onDismissRequest: none, contentDescription: "Hint", focus: "none" }, text()));
    expect(quiet.querySelector("[role=group]")!.getAttribute("aria-label")).toBe("Hint");
    disposeAll();
    const modal = show(() => Modal({ open: true, onDismissRequest: none, contentDescription: "Photo" }, text()));
    expect(modal.querySelector("dialog")!.getAttribute("aria-label")).toBe("Photo");
  });
});

describe("Pagination", () => {
  const labels = (html: string) => [...html.matchAll(/aria-label="([^"]*)"/g)].map(([, label]) => label);

  it("names every page, marks the open one, and can have arrows to both ends", () => {
    const { html } = render(() => Pagination({ page: 2, count: 3, showFirstButton: true, showLastButton: true, onPageChange: none }));
    expect(labels(html)).toEqual(["pagination navigation", "Go to first page", "Go to previous page", "Go to page 1", "page 2", "Go to page 3", "Go to next page", "Go to last page"]);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(labels(render(() => MaterialTheme({ components: { pagination: { pageLabel: (to) => `Seite ${to}`, hidePrevButton: true, hideNextButton: true } } }, () => Pagination({ page: 1, count: 1 }))).html)).toEqual(["pagination navigation", "Seite 1"]);
  });

  it("goes to a page with a button or a link, and nowhere while it is switched off", () => {
    const go = vi.fn();
    const enabled = mutableStateOf(true);
    const box = show(() => Pagination({ page: 2, count: 3, onPageChange: go, enabled: enabled.value }));
    const [previous, one, two] = box.querySelectorAll("button");
    for (const button of [previous, one, two]) click(button);
    expect(go.mock.calls).toEqual([[1], [1]]);
    enabled.value = false;
    flushSync();
    click(one);
    expect(go).toHaveBeenCalledTimes(2);
    expect([...box.querySelectorAll("button")].every((x) => x.getAttribute("aria-disabled") === "true")).toBe(true);
    expect(render(() => Pagination({ page: 2, count: 3, hrefFor: (page) => `/list/${page}` })).html.match(/href="[^"]*"/g)).toHaveLength(5);
  });

  it("draws other things in its places, and round or other corners", () => {
    expect(render(() => Pagination({ page: 1, count: 2 }, (to) => PaginationItem({ to }, to === "next" ? text("More") : undefined))).html).toContain("More");
    const corner = (shape: string | number) => stylesOf(() => Pagination({ page: 1, count: 1, shape }), "button")["border-radius"];
    expect([corner("circular"), corner("rounded"), corner(7)]).toEqual(["16px", "var(--material-corners-borderRadius)", "7px"]);
  });
});

describe("TablePagination", () => {
  it("goes on in another line on a phone, so the arrows are not cut off", () => {
    const parts = { toolbar: Modifier.attr("data-toolbar", "") };
    expect(stylesOf(() => TablePagination({ as: "div", page: 1, count: 97, rowsPerPage: 10, onPageChange: none, parts }), 'div(?=[^>]*data-toolbar)')["flex-wrap"]).toBe("wrap");
  });
  it("has a list that is as wide as its longest number", () => {
    const rules = vi.spyOn(CSSStyleSheet.prototype, "insertRule").mockReturnValue(0);
    const box = show(() => TablePagination({ as: "div", page: 1, count: 97, rowsPerPage: 10, onPageChange: none }));
    click(box.querySelector("[role=combobox]")!);
    expect(rules.mock.calls.map(([rule]) => rule).join("")).toContain("min-width:max-content");
    rules.mockRestore();
  });
  it("says which rows there are, also when nobody knows how many", () => {
    const words = (p: object) => render(() => TablePagination({ as: "div", page: 1, rowsPerPage: 10, onPageChange: none, ...p })).html.replace(/<[^>]*>/g, " ");
    expect(words({ count: 97 })).toContain("1–10 of 97");
    expect(words({ count: 1234, page: 124 })).toContain("1,231–1,234 of 1,234");
    expect(words({ page: 3 })).toContain("21–30 of more than 30");
    expect(words({ count: 0 })).toContain("0–0 of 0");
    expect(words({ count: 97, rowsPerPageOptions: [] })).not.toContain("Rows per page");
  });

  it("is a cell over all columns, and its arrows keep the focus at the last page", () => {
    const page = mutableStateOf(1);
    const { html } = render(() => TablePagination({ count: 12, page: 1, rowsPerPage: 10, onPageChange: none }));
    expect(html).toMatch(/^<td [^>]*colspan="1000"/);
    const box = show(() => TablePagination({ as: "div", count: 12, page: page.value, rowsPerPage: 10, onPageChange: (next) => { page.value = next; } }));
    const next = box.querySelector<HTMLElement>("[aria-label='Go to next page']")!;
    next.focus();
    click(next);
    expect([page.value, next.getAttribute("aria-disabled"), document.activeElement === next]).toEqual([2, "true", true]);
    expect(box.querySelector("[aria-label='Rows per page:'],label")!.textContent).toBe("Rows per page:");
  });
});

describe("SpeedDial", () => {
  it("opens its actions with the keyboard, and closes when one was chosen", async () => {
    const open = mutableStateOf(false);
    const add = vi.fn();
    const box = show(() => SpeedDial({ open: open.value, onOpenChange: (next) => { open.value = next; }, contentDescription: "New" }, () => {
      SpeedDialAction({ label: "Photo", icon, onClick: add });
      SpeedDialAction({ label: "Note", icon, onClick: none, showLabel: true });
    }));
    const button = box.querySelector("button")!;
    expect([button.getAttribute("aria-label"), button.getAttribute("aria-expanded")]).toEqual(["New", "false"]);
    button.focus();
    press(button, "ArrowUp");
    await wait(20);
    expect([open.value, document.activeElement!.getAttribute("aria-label")]).toEqual([true, "Photo"]);
    press(document.activeElement!, "ArrowUp");
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Note");
    click(box.querySelector("[aria-label=Photo]")!);
    expect([open.value, add.mock.calls.length]).toEqual([false, 1]);
  });

  it("turns its icon, or shows another one", () => {
    const turned = (open: boolean) => rulesOf(() => SpeedDial({ ...dial, open }, none)).some((rule) => rule.includes("rotate:45deg"));
    expect([turned(true), turned(false)]).toEqual([true, false]);
    expect(render(() => SpeedDial({ ...dial, icon: () => SpeedDialIcon({ openIcon: icon }) }, none)).html.match(/<svg/g)).toHaveLength(2);
  });
});

describe("Stepper", () => {
  const stepper = (p: Partial<StepperProps>, content?: () => void) => () => Stepper({ ...order, ...p }, content);

  it("is a list that says what is done, and marks the open step", () => {
    const { html } = render(stepper({ steps: [{ label: "A" }, { label: "B", error: true }, { label: "C", optional: true }] }));
    expect(html).toMatch(/^<nav aria-label="Order"/);
    const words = html.split("<li").slice(1).map((li) => li.replace(/^[^>]*>|<svg.*?<\/svg>|<[^>]*>/g, ""));
    expect(words).toEqual(["A, completed", "B, error", "C, optional"]);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).not.toContain("<button");
  });

  it("makes buttons of the steps that are done, or of all of them", () => {
    const go = vi.fn();
    const active = mutableStateOf(1);
    const box = show(() => Stepper({ ...order, activeStep: active.value, onStepClick: (index, step) => { go(index, step.label); active.value = index; } }));
    expect(box.querySelectorAll("button")).toHaveLength(1);
    box.querySelector("button")!.focus();
    click(box.querySelector("button")!);
    expect(go).toHaveBeenCalledWith(0, "Address");
    expect(document.activeElement!.getAttribute("aria-current")).toBe("step");
    disposeAll();
    expect(show(stepper({ onStepClick: none, nonLinear: true })).querySelectorAll("button")).toHaveLength(2);
  });

  it("shows the content of the open step, and of those that are always open", () => {
    const content = () => { StepLabel(); StepContent(text("Inside")); };
    expect(render(stepper({ orientation: "vertical" }, content)).html.match(/Inside/g)).toHaveLength(1);
    expect(render(stepper({ orientation: "vertical", steps: steps.map((step) => ({ ...step, expanded: true })) }, content)).html.match(/Inside/g)).toHaveLength(3);
  });

  it("draws the parts of a step in other ways", () => {
    const { html } = render(stepper({ onStepClick: none, connector: null }, () => StepButton("Own words", { optional: "Later", icon: () => StepIcon({ text: "x" }) })));
    expect(html.match(/Own words/g)).toHaveLength(3);
    expect(html).toContain("Later");
    expect(html).not.toContain("min-height");
    expect(() => render(() => StepLabel("x"))).toThrow("inside a Stepper");
  });

  it("tells people who cannot see the dots where they are", () => {
    expect(render(() => MobileStepper({ steps: 6, activeStep: 1 })).html).toContain("Step 2 of 6");
    expect(render(() => MobileStepper({ steps: 6, activeStep: 1, variant: "progress" })).html).toMatch(/role="progressbar"[^>]*aria-label="Step 2 of 6"|aria-label="Step 2 of 6"[^>]*role="progressbar"/);
  });
});

describe("Tabs", () => {
  const three = (more: object = {}) => () => { for (const name of ["a", "b", "c"]) key(name, () => Tab({ value: name, label: name.toUpperCase(), enabled: name !== "b", ...more })); };

  it("are tied to their panels, and wait for Enter", () => {
    const value = mutableStateOf("a");
    const box = show(() => TabContext({ value: value.value, onValueChange: (next) => { value.value = next; } }, () => {
      Tabs({ contentDescription: "Account" }, three());
      for (const name of ["a", "b", "c"]) key(name, () => TabPanel({ value: name }, text(`Panel ${name}`)));
    }));
    const tab = (i: number) => box.querySelectorAll<HTMLElement>("[role=tab]")[i];
    const panel = () => box.querySelector("[role=tabpanel]")!;
    expect([box.querySelector("[role=tablist]")!.getAttribute("aria-label"), panel().textContent, tab(0).getAttribute("aria-controls") === panel().id, panel().getAttribute("aria-labelledby") === tab(0).id]).toEqual(["Account", "Panel a", true, true]);
    tab(0).focus();
    press(tab(0), "ArrowRight");
    expect([document.activeElement === tab(2), value.value]).toEqual([true, "a"]);
    click(tab(2));
    expect([value.value, panel().textContent, tab(2).getAttribute("aria-selected")]).toEqual(["c", "Panel c", "true"]);
  });

  it("can open with the arrow keys, and say nothing of a panel that is not there", () => {
    const value = mutableStateOf("a");
    const box = show(() => Tabs({ contentDescription: "x", value: value.value, onValueChange: (next) => { value.value = next; }, selectionFollowsFocus: true }, three()));
    const first = box.querySelector<HTMLElement>("[role=tab]")!;
    expect(first.hasAttribute("aria-controls")).toBe(false);
    first.focus();
    press(first, "ArrowRight");
    expect(value.value).toBe("c");
  });

  it("are links in the exported HTML, and the address says which one is open", () => {
    const links = (path: string, value?: string) => render(at(path, () => Tabs({ as: "nav", contentDescription: "Profile", value }, () => { Tab({ label: "Posts", href: "/ana" }); Tab({ label: "Photos", href: "/ana/photos" }); }))).html;
    const open = (html: string) => html.match(/<a [^>]*>/g)!.map((a) => /aria-current="([^"]*)"/.exec(a)![1]);
    const html = links("/ana/photos");
    expect(html).toMatch(/^<nav [^>]*aria-label="Profile"/);
    expect(html).not.toContain('role="tab');
    expect([open(html), open(links("/ana")), open(links("/ana", "/ana/photos"))]).toEqual([["false", "page"], ["page", "false"], ["false", "page"]]);
  });

  it("have one line, below the open tab", () => {
    const { html } = render(() => Tabs({ contentDescription: "x", value: "c" }, three()));
    expect(html.match(/data-k-shape="fill"/g)).toHaveLength(1);
    expect(html.split('role="tab"')[3]).toContain('data-k-shape="fill"');
  });

  it("have arrows only where there is more", () => {
    expect(render(() => Tabs({ contentDescription: "x", value: "a", variant: "scrollable" }, three())).html).not.toContain("<svg");
    expect(render(() => Tabs({ contentDescription: "x", value: "a", variant: "scrollable", scrollButtons: true }, three())).html.match(/<svg/g)).toHaveLength(2);
  });
});

describe("Scaffold", () => {
  it("has a main part that a link leads to, and a drawer that starts below the bar", () => {
    const draw = (more: object) => render(() => Scaffold({ skipLinkLabel: "Skip to content", appBar: text("Bar"), drawer: text("Drawer"), bottomBar: text("Bottom"), floatingActionButton: text("Fab"), ...more }, text("Content"))).html;
    const order = (html: string) => html.replace(/<[^>]*>/g, " ").trim().split(/\s+/).slice(3).join(" ");
    expect(draw({})).toMatch(/<a [^>]*href="#main"[\s\S]*<main [^>]*id="main"/);
    expect([order(draw({})), order(draw({ drawerPlacement: "fullHeight" }))]).toEqual(["Bar Drawer Content Fab Bottom", "Drawer Bar Content Fab Bottom"]);
    const top = (more: object) => stylesOf(routed(() => Scaffold({ appBar: none, ...more }, none)), "div");
    expect([top({})["--m-bar-height"], top({ appBarHeight: 48 })["--m-bar-height"], top({ appBar: undefined })["--m-bar-height"]]).toEqual(["var(--m-bar-phone,56px)", "48px", "0px"]);
  });

  it("can be inside of a page that has a main part already", () => {
    const { html } = render(() => Scaffold({ skipLinkLabel: "Skip", contentAs: "div", contentId: "small" }, text("Content")));
    expect(html).toMatch(/href="#small"[\s\S]*<div [^>]*id="small"/);
    expect(html).not.toContain("<main");
  });
});

