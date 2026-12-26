import { describe, expect, it, vi } from "vitest";
import {
  BasicDismissibleNavigationDrawer, BasicModalNavigationDrawer, BasicPage, BasicPagination, BasicText, CompositionLocalProvider, Element, LocalRouter, flushSync, mutableStateOf, pageSlots, renderToString,
  type BasicPaginationProps, type Content,
} from "../src/framework.ts";
import { $, all, press, show, useScreen } from "./basic-overlay-behavior.ts";

describe("BasicModalNavigationDrawer", () => {
  useScreen();
  const open = mutableStateOf(false);
  const Drawer = (side?: "end" | "bottom"): Content => () => BasicModalNavigationDrawer({
    open: open.value, onDismissRequest: () => { open.value = false; }, label: "Menu", side, duration: "150ms", scrim: "rgb(1 2 3)",
  }, () => {
    Element("a", { attrs: { href: "#friends" }, text: "Friends" });
    Element("a", { attrs: { href: "#new", target: "_blank" }, text: "Help" });
  });

  it("has its links in the exported HTML while it is closed", () => {
    open.value = false;
    const { html, css } = renderToString(Drawer("end"));
    expect(html).toMatch(/^<dialog [^>]*aria-label="Menu" data-k-drawer="modal" data-k-side="end"><a href="#friends">/);
    expect(css).toContain("{--k-drawer-time:150ms}");
    expect(css).toContain("{--k-drawer-scrim:rgb(1 2 3)}");
    expect(renderToString(Drawer()).html).not.toContain("data-k-side");
    // With "auto" it would be as high as the screen, whatever is in it.
    expect(css).toMatch(/data-k-side=bottom\]\)\{[^}]*height:fit-content/);
  });

  it("closes with Escape, a press next to it, and a link that leads to another page", () => {
    show(Drawer("bottom"));
    const dialog = $<HTMLDialogElement>("dialog");
    const closesBy = (action: () => void): boolean => {
      open.value = true;
      flushSync();
      expect(dialog.open).toBe(true);
      action();
      flushSync();
      return !dialog.open;
    };
    // Nothing may be loaded here.
    dialog.addEventListener("click", (e) => e.preventDefault());
    const click = (el: HTMLElement, init: MouseEventInit = {}) => () => { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init })); };
    expect(closesBy(() => dialog.dispatchEvent(new Event("cancel", { cancelable: true })))).toBe(true);
    expect(closesBy(click(dialog))).toBe(true);
    expect(closesBy(click(all("a")[0]))).toBe(true);
    expect(closesBy(click(all("a")[0], { ctrlKey: true }))).toBe(false);
    expect(closesBy(click(all("a")[1]))).toBe(false);
  });
});

describe("BasicDismissibleNavigationDrawer", () => {
  const css = (open: boolean, side?: "end") => renderToString(() => BasicDismissibleNavigationDrawer({ open, label: "Menu", width: 200, side }, () => {})).css;
  it("moves out of the page and cannot be reached while it is closed", () => {
    expect(css(false)).toMatch(/margin-inline-start:calc\(-1 \* 200px\)[\s\S]*visibility:hidden/);
    expect(css(false, "end")).toContain("margin-inline-end:calc(-1 * 200px)");
    expect(css(true)).toContain("visibility:visible");
    // Safari has no transition for `margin-inline`.
    expect(css(true)).toMatch(/transition:margin var\(--k-drawer-time\)/);
  });
});

describe("BasicPagination", () => {
  useScreen();
  const page = mutableStateOf(1);
  const Pages = (more: Partial<BasicPaginationProps> = {}): Content => () => {
    const pageCount = 9;
    BasicPagination({ label: "Pages", page: page.value, pageCount, onPageChange: (next) => { page.value = next; }, ...more }, () => {
      BasicPage({ to: "previous", label: "Previous" }, () => BasicText("<"));
      for (const slot of pageSlots(page.value, pageCount, 0)) {
        if (slot === "gap") Element("li", { attrs: { "aria-hidden": "true" }, text: "…" });
        else BasicPage({ to: slot, label: `Page ${slot}` }, ({ isCurrent }) => BasicText(isCurrent ? `[${slot}]` : `${slot}`));
      }
      BasicPage({ to: "next", label: "Next" }, () => BasicText(">"));
    });
  };
  const text = () => all("li").map((li) => li.textContent).join(" ");
  const named = (name: string) => $(`[aria-label="${name}"]`);

  it("is a named list with the open page marked", () => {
    page.value = 5;
    const { html } = renderToString(Pages());
    expect(html).toMatch(/^<nav aria-label="Pages"><ul [^>]*role="list">/);
    expect(html.match(/<button[^>]*aria-label="Page 5" aria-current="page">/g)).toHaveLength(1);
    expect(html.match(/aria-current/g)).toHaveLength(1);
  });

  it("goes from page to page, and an arrow at the end keeps the focus", () => {
    page.value = 7;
    show(Pages());
    expect(text()).toBe("< 1 … [7] 8 9 >");
    named("Next").focus();
    for (let i = 0; i < 5; i++) named("Next").click();
    press(document.body, "Shift");
    named("Next").click();
    flushSync();
    expect(page.value).toBeLessThanOrEqual(9);
    page.value = 9;
    flushSync();
    expect([named("Next").getAttribute("aria-disabled"), named("Next").matches(":disabled"), document.activeElement === named("Next")]).toEqual(["true", false, true]);
    named("Next").click();
    named("Page 9").click();
    expect(page.value).toBe(9);
    named("Page 1").click();
    expect(page.value).toBe(1);
  });

  it("is made of real links when pages have addresses", () => {
    page.value = 1;
    const navigate = vi.fn();
    const router = { href: (path: string) => `/base${path}`, navigate } as never;
    show(() => CompositionLocalProvider([LocalRouter.provides(router)], Pages({ hrefFor: (to) => `/list/${to}` })));
    expect([named("Page 2")?.tagName, named("Page 9").getAttribute("href"), named("Previous").getAttribute("href"), named("Previous").getAttribute("role")]).toEqual(["A", "/base/list/9", null, "link"]);
    named("Page 9").click();
    expect(navigate).toHaveBeenCalledOnce();
  });

  it("says where BasicPage belongs", () => {
    expect(() => renderToString(() => BasicPage({ to: 1, label: "1" }, () => {}))).toThrow("inside a BasicPagination");
  });
});

describe("pageSlots()", () => {
  it("can show more pages at both ends, and none", () => {
    expect(pageSlots(8, 20, 1, 2)).toEqual([1, 2, "gap", 7, 8, 9, "gap", 19, 20]);
    expect(pageSlots(5, 20, 1, 2)).toEqual([1, 2, 3, 4, 5, 6, "gap", 19, 20]);
    expect(pageSlots(8, 20, 1, 0)).toEqual(["gap", 7, 8, 9, "gap"]);
  });
  it("always has the same length, and the current page in it", () => {
    for (const [siblings, boundaries] of [[0, 1], [1, 1], [2, 0], [1, 3]]) {
      for (let page = 1; page <= 30; page++) {
        const slots = pageSlots(page, 30, siblings, boundaries);
        expect([slots.length, slots.includes(page)], `${page} ${siblings} ${boundaries}`).toEqual([siblings * 2 + 3 + boundaries * 2, true]);
      }
    }
  });
});
