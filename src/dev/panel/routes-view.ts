/**
 * Every route of the app, in the Page tab: the address, the file that answers it, and how it is rendered. A route with names in
 * brackets gets a field for each, and the address is made from what was typed. The same list works for one route and for a hundred:
 * there is a filter, and every row is one button or one field, so Tab and Enter go through them as everywhere else in the panel.
 */
import type { AppRouter } from "../../router/router.ts";
import { fillPattern, renderingOf, type Route } from "../../router/routes.ts";
import { button, el, isTyping, refill } from "./elements.ts";
import { placeLink } from "./place-link.ts";
import type { PageFile, SourcePlaces } from "./source-places.ts";

const CSS = `
.routes { margin: 0; padding: 0; list-style: none; }
.route { display: grid; gap: 2px; padding: 6px 0; border-bottom: 1px solid var(--line); }
.route .head { gap: 0 8px; }
.route .pattern { min-height: 24px; padding: 0; font: .923em/1.5 ui-monospace, Menlo, Consolas, monospace; font-weight: 600; color: var(--text); }
button.pattern { color: var(--accent); text-decoration: underline; text-underline-offset: .2em; }
button.pattern:hover { text-decoration-thickness: 2px; }
.route .fields { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; }
.route .fields label { display: inline-flex; align-items: center; gap: 4px; font: .923em/1.5 ui-monospace, Menlo, Consolas, monospace; color: var(--muted); }
.route .fields input { width: 9em; font: .923em/1.5 ui-monospace, Menlo, Consolas, monospace; }
.route .where { display: flex; align-items: center; flex-wrap: wrap; gap: 0 8px; color: var(--muted); font-size: .923em; }
.route .problem { color: var(--error); font-size: .923em; }
`;
/** How each kind of page comes about, as the Page section says it. */
const MADE = { export: "at build time", server: "for every request", browser: "in the browser" } as const;
/** `slug` in "/blog/[slug]", and `rest` in "/files/[...rest]". */
export const namesIn = (pattern: string): string[] => [...pattern.matchAll(/\[(?:\.\.\.)?(\w+)\]/g)].map(([, name]) => name);

export interface RoutesView {
  readonly element: HTMLElement;
  /** Draws the list again, e.g. after the page changed or a page file was found. */
  update(): void;
}

export interface RoutesOptions {
  router(): AppRouter | null;
  places: SourcePlaces;
}

export const createRoutesView = ({ router, places }: RoutesOptions): RoutesView => {
  let filter = "";
  const count = el("span", { class: "muted" });
  const list = el("ul", { class: "routes", "aria-label": "Routes of the app" });
  const search = el("input", {
    type: "search", placeholder: "Filter routes", "aria-label": "Filter the routes of the app", spellcheck: "false",
    on: { input: () => { filter = search.value.trim().toLowerCase(); draw(); } },
  });
  const element = el("section", {}, el("style", {}, CSS), el("h3", {}, "Routes"), el("div", { class: "bar inline" }, search, count), list);

  const row = (app: AppRouter, route: Route, file: PageFile | null | undefined): HTMLElement => {
    const names = namesIn(route.pattern);
    const isCurrent = app.match.route?.pattern === route.pattern;
    const problem = el("p", { class: "problem", role: "alert", hidden: true });
    const inputs = names.map((name) => el("input", {
      type: "text", "aria-label": `[${name}]`, "data-id": `route:${route.pattern}:${name}`, spellcheck: "false", autocomplete: "off",
    }));
    /** The address from what was typed, or why it cannot be made. */
    const go = (): void => {
      const values = Object.fromEntries(names.map((name, i) => [name, inputs[i].value.trim()]));
      const empty = names.find((name) => values[name] === "");
      if (empty) {
        problem.hidden = false;
        problem.textContent = `Write something for [${empty}].`;
        inputs[names.indexOf(empty)].focus();
        return;
      }
      try {
        app.navigate(app.href(fillPattern(route, values)));
        problem.hidden = true;
      } catch (error) {
        problem.hidden = false;
        problem.textContent = error instanceof Error ? error.message : String(error);
      }
    };
    for (const input of inputs) {
      input.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        go();
      });
    }
    const where = file ? placeLink({ file: file.file, line: 1, column: 1, name: file.name }, { isWhole: true, id: `route-file:${route.pattern}` }) : null;
    return el("li", { class: "route" },
      el("div", { class: "head" },
        names.length
          ? el("span", { class: "pattern" }, route.pattern)
          : button(route.pattern, go, { class: "pattern", "aria-current": isCurrent ? "page" : undefined, "data-id": `route:${route.pattern}`, title: `Go to ${route.pattern}` }),
        isCurrent && el("span", { class: "muted" }, "this page"),
        el("span", { class: "muted" }, MADE[renderingOf(route)])),
      names.length > 0 && el("div", { class: "fields" },
        ...names.map((name, i) => el("label", {}, `[${name}]`, inputs[i])),
        button("Go", go, { "data-id": `route-go:${route.pattern}` })),
      el("div", { class: "where" }, where ?? el("span", {}, route.file)),
      names.length > 0 && problem);
  };

  /** What was drawn last, so a refresh of the page does not take the focus and the fields away. */
  let drawn = "";
  const draw = (): void => {
    // Somebody is writing a name in brackets: the row and the caret stay as they are.
    if (isTyping(list)) return;
    const app = router();
    const routes = app?.routes ?? [];
    const files = routes.map((route) => places.page(route.file));
    const signature = JSON.stringify([filter, app?.match.route?.pattern ?? null, routes.map((route, i) => [route.pattern, route.file, renderingOf(route), files[i]?.name ?? null])]);
    if (signature === drawn) return;
    drawn = signature;
    if (!app) {
      count.textContent = "";
      refill(list, el("li", { class: "empty" }, "There is no router on this page."));
      return;
    }
    const shown = routes.filter((route) => !filter || route.pattern.toLowerCase().includes(filter) || route.file.toLowerCase().includes(filter));
    count.textContent = shown.length === routes.length ? `${routes.length} ${routes.length === 1 ? "route" : "routes"}` : `${shown.length} of ${routes.length} routes`;
    if (!shown.length) {
      refill(list, el("li", { class: "empty" }, routes.length ? "No route fits the filter." : "There is no page in this app."));
      return;
    }
    refill(list, ...shown.map((route) => row(app, route, files[routes.indexOf(route)])));
  };

  return { element, update: draw };
};
