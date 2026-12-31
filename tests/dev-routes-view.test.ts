import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPageView } from "../src/dev/panel/page-view.ts";
import { createRoutesView } from "../src/dev/panel/routes-view.ts";
import type { SourcePlaces } from "../src/dev/panel/source-places.ts";
import { CompositionLocalProvider, renderComposable } from "../src/framework.ts";
import { LocalRouter, type AppRouter } from "../src/router/router.ts";
import { buildRoutes, type Route } from "../src/router/routes.ts";
import { Text } from "../src/ui/index.ts";

const routes = buildRoutes({
  "./pages/index.ts": {}, "./pages/about.ts": {}, "./pages/blog/[slug].ts": {}, "./pages/files/[...rest].ts": {},
});
const names = new Map<string, string>([
  ["./pages/index.ts", "src/pages/index.ts"], ["./pages/about.ts", "src/pages/about.ts"],
  ["./pages/blog/[slug].ts", "src/pages/blog/[slug].ts"], ["./pages/files/[...rest].ts", "src/pages/files/[...rest].ts"],
]);
const places = {
  page: (file: string) => (names.has(file) ? { file: `C:/app/${names.get(file)}`, name: names.get(file)! } : undefined),
} as unknown as SourcePlaces;
/** The router as far as the list of routes asks it. */
const appAt = (pattern: string) => {
  const navigate = vi.fn();
  const route: Route | null = routes.find((each) => each.pattern === pattern) ?? null;
  return { navigate, router: { routes, match: { route, params: {}, path: pattern, locale: "en", status: 200 }, href: (path: string) => path, navigate } as unknown as AppRouter };
};

let box: HTMLElement;
beforeEach(() => { box = document.body.appendChild(document.createElement("div")); });
afterEach(() => {
  box.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const buttons = () => [...box.querySelectorAll<HTMLButtonElement>("button")];
const named = (name: string) => buttons().find((b) => b.getAttribute("aria-label") === name || b.textContent === name)!;
const click = (element: HTMLElement) => { element.click(); };
const press = (key: string, target: Element = document.activeElement!) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const goTo = (pattern: string) => buttons().find((b) => b.dataset.id === `route-go:${pattern}`)!;
const view = (pattern = "/") => {
  const { router, navigate } = appAt(pattern);
  const created = createRoutesView({ router: () => router, places });
  box.append(created.element);
  created.update();
  return { ...created, navigate };
};

describe("the routes of the app", () => {
  it("lists every route with its file and how it is rendered", () => {
    view();
    expect([...box.querySelectorAll(".route .pattern")].map((each) => each.textContent))
      .toEqual(["/", "/about", "/blog/[slug]", "/files/[...rest]"]);
    expect([...box.querySelectorAll(".route .where")].map((each) => each.textContent))
      .toEqual(["src/pages/index.ts", "src/pages/about.ts", "src/pages/blog/[slug].ts", "src/pages/files/[...rest].ts"]);
    // At build time, unless a page says otherwise.
    expect([...box.querySelectorAll(".route .head .muted")].map((each) => each.textContent)).toContain("at build time");
    expect(box.textContent).toContain("4 routes");
  });

  it("goes to a route that was clicked", () => {
    const { navigate } = view();
    click(named("/about"));
    expect(navigate).toHaveBeenCalledWith("/about");
  });

  it("has a field for each name in brackets, and makes the address from them", () => {
    const { navigate } = view();
    const field = (name: string) => box.querySelector<HTMLInputElement>(`input[aria-label="[${name}]"]`)!;
    field("slug").value = "first steps";
    press("Enter", field("slug"));
    expect(navigate).toHaveBeenCalledWith("/blog/first%20steps");
    field("rest").value = "a/b";
    click(goTo("/files/[...rest]"));
    expect(navigate).toHaveBeenLastCalledWith("/files/a/b");
  });

  it("says why an address cannot be made, and goes nowhere", () => {
    const { navigate } = view();
    click(goTo("/blog/[slug]"));
    expect(navigate).not.toHaveBeenCalled();
    expect(box.querySelector<HTMLElement>("[role=alert]")!.textContent).toContain("[slug]");
    expect(box.querySelector<HTMLElement>("[role=alert]")!.hidden).toBe(false);
  });

  it("opens the file of a route in the editor", () => {
    const opened: string[] = [];
    vi.stubGlobal("fetch", (url: string) => { opened.push(String(url)); return Promise.resolve(new Response("")); });
    view();
    click(named("Open src/pages/about.ts in the editor"));
    expect(opened[0]).toContain("__open-in-editor?file=");
    expect(decodeURIComponent(opened[0])).toContain("C:/app/src/pages/about.ts:1:1");
  });

  it("finds a route among a hundred", () => {
    view();
    const filter = box.querySelector<HTMLInputElement>("input[type=search]")!;
    filter.value = "blog";
    filter.dispatchEvent(new Event("input"));
    expect([...box.querySelectorAll(".route .pattern")].map((each) => each.textContent)).toEqual(["/blog/[slug]"]);
    expect(box.textContent).toContain("1 of 4 routes");
    filter.value = "nothing like this";
    filter.dispatchEvent(new Event("input"));
    expect(box.querySelector(".empty")!.textContent).toBe("No route fits the filter.");
  });

  it("says that this page is the one that is open", () => {
    view("/about");
    const current = box.querySelector("[aria-current=page]")!;
    expect(current.textContent).toBe("/about");
    expect(current.closest("li")!.textContent).toContain("this page");
  });

  it("says when there is no router", () => {
    const created = createRoutesView({ router: () => null, places });
    box.append(created.element);
    created.update();
    expect(box.textContent).toContain("There is no router on this page.");
  });

  it("is in the Page tab, with the router that the app has", () => {
    const { router } = appAt("/");
    const app = renderComposable(box, () => CompositionLocalProvider([LocalRouter.provides(router)], () => Text("page")));
    try {
      const view = createPageView(places);
      box.append(view.element);
      view.update();
      expect([...view.element.querySelectorAll(".route .pattern")].map((each) => each.textContent))
        .toEqual(["/", "/about", "/blog/[slug]", "/files/[...rest]"]);
    } finally {
      app.dispose();
    }
  });
});
