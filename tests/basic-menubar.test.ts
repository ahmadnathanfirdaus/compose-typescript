import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BasicMenuCheckboxItem, BasicMenuItem, BasicMenubar, BasicMenubarItem, BasicMenubarMenu, BasicSubMenu, BasicText, Element, mutableStateOf, renderToString, type Content,
} from "../src/framework.ts";
import { $, all, button, click, focused, pointer, press, show, useScreen } from "./basic-overlay-behavior.ts";

const chosen = vi.fn();
const wraps = mutableStateOf(true);
const Item = (text: string) => BasicMenuItem({ onClick: () => chosen(text) }, () => BasicText(text));
const Bar: Content = () => BasicMenubar({ label: "Document" }, () => {
  BasicMenubarMenu({ label: "File" }, () => {
    Item("New");
    BasicSubMenu({ label: "Share" }, () => { Item("Mail"); Item("Link"); });
    Item("Quit");
  });
  BasicMenubarMenu({ label: "Edit", enabled: false }, () => Item("Copy"));
  BasicMenubarMenu({ label: "View", item: ({ isExpanded }) => BasicText(isExpanded ? "View ▴" : "View") }, () => {
    BasicMenuCheckboxItem({ checked: wraps.value, onCheckedChange: (on) => { wraps.value = on; } }, () => BasicText("Wrap lines"));
    Item("Zoom");
  });
  BasicMenubarItem({ onClick: () => chosen("Help") }, () => BasicText("Help"));
});
const top = () => all("[role=menubar] [data-k-bar-item]");
const open = () => all("[role=menubar]>[role=none]>[role=menu]").map((menu) => menu.getAttribute("aria-label"));
const enter = (el: HTMLElement) => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 })); };
const active = () => document.activeElement as HTMLElement;

describe("BasicMenubar", () => {
  useScreen();
  beforeEach(() => { chosen.mockClear(); });
  afterEach(() => { document.documentElement.dir = ""; });

  it("is a menubar in the exported HTML, with every menu closed", () => {
    const { html } = renderToString(Bar);
    expect(html).toMatch(/^<div [^>]*role="menubar"[^>]*aria-label="Document"/);
    expect(html.match(/role="menuitem"/g)).toHaveLength(4);
    expect(html.match(/aria-haspopup="menu" aria-expanded="false"/g)).toHaveLength(3);
    expect(html).not.toContain('role="menu"');
  });

  it("is one stop for Tab, and the arrow keys, Home, End, and letters move along it", () => {
    show(Bar);
    expect(top().filter((item) => !item.matches(":disabled")).map((item) => item.tabIndex)).toEqual([0, -1, -1]);
    top()[0].focus();
    press(active(), "ArrowRight");
    expect(focused()).toBe("View");
    press(active(), "ArrowRight");
    expect(focused()).toBe("Help");
    press(active(), "ArrowRight");
    expect(focused()).toBe("File");
    press(active(), "End");
    expect(focused()).toBe("Help");
    press(active(), "v");
    expect(focused()).toBe("View");
    expect(open()).toEqual([]);
  });

  it("opens a menu with the arrow keys and Enter, at its first or its last item", () => {
    show(Bar);
    top()[0].focus();
    press(active(), "ArrowDown");
    expect([open(), focused(), top()[0].getAttribute("aria-expanded")]).toEqual([["File"], "New", "true"]);
    press(active(), "Escape");
    expect([open(), focused(), top()[0].getAttribute("aria-expanded")]).toEqual([[], "File", "false"]);
    press(active(), "ArrowUp");
    expect(focused()).toBe("Quit");
    press(active(), "Escape");
    enter(top()[0]);
    expect([open(), focused()]).toEqual([["File"], "New"]);
  });

  it("the arrow keys go from one open menu to the next, also out of a submenu", () => {
    show(Bar);
    top()[0].focus();
    press(active(), "ArrowDown");
    press(active(), "ArrowRight");
    expect([open(), focused()]).toEqual([["View"], "Wrap lines"]);
    expect($("[data-k-bar-item][aria-expanded=true]").textContent).toBe("View ▴");
    press(active(), "ArrowLeft");
    expect([open(), focused()]).toEqual([["File"], "New"]);
    press(active(), "ArrowDown");
    press(active(), "ArrowRight");
    expect([open(), focused()]).toEqual([["File"], "Mail"]);
    press(active(), "ArrowLeft");
    expect(focused()).toBe("Share");
    press(active(), "ArrowRight");
    press(active(), "ArrowRight");
    expect([open(), focused()]).toEqual([["View"], "Wrap lines"]);
    // An item without a menu closes the one that was open.
    press(active(), "ArrowRight");
    expect([open(), focused()]).toEqual([[], "Help"]);
  });

  it("goes the other way in languages that are written from right to left", () => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ direction: "rtl", getPropertyValue: () => "" } as unknown as CSSStyleDeclaration);
    show(Bar);
    top()[0].focus();
    press(active(), "ArrowDown");
    press(active(), "ArrowLeft");
    expect(open()).toEqual(["View"]);
  });

  it("closes after a choice and gives the focus back, but stays open for something that is on or off", () => {
    show(Bar);
    top()[0].focus();
    press(active(), "ArrowDown");
    click(button("New"));
    expect([chosen.mock.calls, open(), focused()]).toEqual([[["New"]], [], "File"]);
    top()[2].focus();
    press(active(), "ArrowDown");
    click(button("Wrap lines"));
    expect([wraps.value, open(), $("[role=menuitemcheckbox]").getAttribute("aria-checked")]).toEqual([false, ["View"], "false"]);
  });

  it("the mouse opens the first menu with a press, and the next ones by passing over them", () => {
    show(Bar);
    pointer(top()[2], "over");
    expect(open()).toEqual([]);
    top()[0].focus();
    click(top()[0]);
    // The focus stays on the bar, and the arrow key goes into the menu.
    expect([open(), focused()]).toEqual([["File"], "File"]);
    pointer(top()[2], "over");
    expect([open(), top()[2] === active()]).toEqual([["View"], true]);
    pointer(top()[1], "over");
    expect(open()).toEqual(["View"]);
    press(active(), "ArrowDown");
    expect(focused()).toBe("Wrap lines");
    click(top()[2]);
    expect(open()).toEqual([]);
  });

  it("closes with a press outside and when the focus leaves", () => {
    show(() => { Bar(); Element("button", { text: "Elsewhere" }); });
    click(top()[0]);
    click(button("Elsewhere"));
    expect(open()).toEqual([]);
    top()[0].focus();
    press(active(), "ArrowDown");
    button("Elsewhere").focus();
    press(button("Elsewhere"), "Shift");
    expect(open()).toEqual([]);
  });
});
