import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, rememberRouteBreadcrumbs, renderToString, type Breadcrumb } from "../src/framework.ts";
import { crumbsToHide, hiddenPlaces } from "../src/basic/breadcrumbs/fitting-crumbs.ts";
import { renderWithRouter, type TestScreen } from "../src/testing/index.ts";
import { Breadcrumbs, type BreadcrumbsProps } from "../src/ui/index.ts";

let screen: TestScreen | undefined;
afterEach(() => {
  screen?.dispose();
  vi.restoreAllMocks();
});
const items = [{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: "Shoes", href: "/shop/shoes" }, { label: "Boot" }];
const show = (p: Partial<BreadcrumbsProps> = {}) => (screen = renderWithRouter(() => Breadcrumbs({ items, ...p }), { url: "/shop/shoes/1" })).container;
const seen = (box: HTMLElement) => [...box.querySelectorAll("ol[data-k-crumbs]>li:not([data-k-away])")].map((li) => (li.hasAttribute("data-k-more-crumbs") ? "..." : li.textContent));

describe("which steps go when there is no room", () => {
  it("those in the middle first, then the start, and never the end", () => {
    expect([0, 1, 2, 3].map((hidden) => hiddenPlaces(4, hidden))).toEqual([[], [1], [1, 2], [0, 1, 2]]);
    const widths = [40, 60, 60, 100];
    expect([260, 259, 180, 139, 20].map((room) => crumbsToHide(widths, 20, room))).toEqual([0, 1, 2, 3, 3]);
    expect(crumbsToHide([500], 20, 100)).toBe(0);
    expect(crumbsToHide(widths, 20, 1000, 2)).toBe(2);
  });
});

describe("Breadcrumbs", () => {
  it("is a list of links in a navigation, and the open page is no link", () => {
    const box = show();
    expect(box.querySelector("nav")!.getAttribute("aria-label")).toBe("Breadcrumbs");
    expect([...box.querySelectorAll("li a")].map((a) => a.getAttribute("href"))).toEqual(["/", "/shop", "/shop/shoes"]);
    expect([...box.querySelectorAll("[aria-current=page]")].map((el) => `${el.localName} ${el.textContent}`)).toEqual(["span Boot"]);
    expect(seen(box)).toEqual(["Home", "Shop", "Shoes", "Boot"]);
  });

  it("puts what does not fit behind a button", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 60, 20));
    const box = show({ moreLabel: "All steps" });
    expect(seen(box)).toEqual(["Home", "...", "Boot"]);
    // Search engines still find them.
    expect(box.querySelectorAll("li a").length).toBe(3);
    box.querySelector<HTMLElement>("button[aria-label='All steps']")!.click();
    flushSync();
    expect([...document.querySelectorAll("[role=dialog] a")].map((a) => a.textContent)).toEqual(["Shop", "Shoes"]);
  });

  it("keeps to a number of steps, also in exported HTML", () => {
    const box = show({ maxItems: 2 });
    expect(seen(box)).toEqual(["Home", "...", "Boot"]);
  });

  it("tells search engines about the steps", () => {
    const list = show().querySelector("[itemtype='https://schema.org/BreadcrumbList']")!;
    const steps = [...list.querySelectorAll("[itemprop=itemListElement]")].map((el) => ({
      name: el.querySelector("[itemprop=name]")!.getAttribute("content"), position: el.querySelector("[itemprop=position]")!.getAttribute("content"), item: el.querySelector("a[itemprop=item]")?.getAttribute("href"),
    }));
    expect(steps[1]).toEqual({ name: "Shop", position: "2", item: "/shop" });
    expect(steps.length).toBe(4);
    screen!.dispose();
    expect(show({ structuredData: false }).querySelector("[itemprop],[itemscope],meta")).toBeNull();
  });
});

describe("rememberRouteBreadcrumbs()", () => {
  const stepsAt = (url: string) => {
    let result: Breadcrumb[] = [];
    screen = renderWithRouter(() => {
      result = rememberRouteBreadcrumbs(({ path, segment, isCurrent }) => (isCurrent ? `[${segment}]` : ({ "/": "Home", "/shop": "Shop" } as Record<string, string>)[path]));
    }, { url });
    return result;
  };
  it("makes one step for every part of the address that has a name", () => {
    expect(stepsAt("/shop/shoes/red%20boot")).toEqual([{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: "[red boot]" }]);
  });
  it("has one step on the start page", () => expect(stepsAt("/")).toEqual([{ label: "[]" }]));
});

it("needs a router, as every link", () => {
  expect(() => renderToString(() => Breadcrumbs({ items }))).toThrow("LocalRouter");
});
