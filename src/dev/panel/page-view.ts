import type { Group } from "../../runtime/composer.ts";
import { withObserver } from "../../runtime/state.ts";
import { LocalRouter, type AppRouter } from "../../router/router.ts";
import { renderingOf } from "../../router/routes.ts";
import { screenFrom, type Breakpoint } from "../../style/breakpoints.ts";
import { currentRegistry } from "../../style/css-registry.ts";
import { stageLink, type BreakpointQuery } from "../stage/link.ts";
import { switchRows } from "../stage/switch-rows.ts";
import { rootsOf } from "./composables.ts";
import { el, isTyping, refill } from "./elements.ts";
import { pageSwitches } from "./page-switches.ts";
import { createRoutesView } from "./routes-view.ts";
import type { SourcePlaces } from "./source-places.ts";
import { valueLines, type ValueLine } from "./value-view.ts";

const NAMES: Breakpoint[] = ["sm", "md", "lg", "xl"];
/** With the widths of this app. */
export const breakpoints = (): BreakpointQuery[] => NAMES.map((name) => ({ name, query: screenFrom(name) }));
/** The name of the width that is reached, as in Modifier.md(). */
const screenClass = (): string => breakpoints().findLast(({ query }) => matchMedia(query).matches)?.name ?? `below ${NAMES[0]}`;

export const findRouter = (): AppRouter | null => {
  const look = (g: Group, depth: number): AppRouter | null => {
    const holder = g.locals?.get(LocalRouter) as { value: AppRouter } | undefined;
    if (holder) return withObserver(null, () => holder.value);
    if (depth > 8) return null; // the router is near the root, and the rest of the tree is large
    for (const child of g.children) {
      const found = look(child, depth + 1);
      if (found) return found;
    }
    return null;
  };
  for (const root of rootsOf()) {
    const found = look(root, 0);
    if (found) return found;
  }
  return null;
};

/** light-dark(#fff,#111) says the same in more letters. */
const readable = (value: string): string => value.replace(/^light-dark\((.*)\)$/, (all, both: string) => {
  let depth = 0;
  const comma = [...both].findIndex((c) => (c === "(" ? void depth++ : c === ")" ? void depth-- : c === "," && depth === 0));
  return comma < 0 ? all : `${both.slice(0, comma).trim()} / ${both.slice(comma + 1).trim()}`;
});
const fact = (label: string, value: string): HTMLElement[] => [el("dt", {}, label), el("dd", { class: "selectable" }, value)];

/** Where the page is, what it was given, where the app goes, and what its theme is. */
export const createPageView = (places: SourcePlaces) => {
  const open = new Set<string>(["params", "data", "layout"]);
  let filter = "";
  const facts = el("div");
  const tokens = el("ul", { class: "tokens" });
  const search = el("input", { type: "search", placeholder: "Filter variables", "aria-label": "Filter the variables of the theme", spellcheck: "false", on: { input: () => { filter = search.value.trim().toLowerCase(); updateTokens(); } } });
  const count = el("span", { class: "muted" });

  const updateTokens = (): void => {
    const styles = getComputedStyle(document.documentElement);
    const names = [...currentRegistry().tokens.keys()].filter((name) => name.toLowerCase().includes(filter));
    count.textContent = `${names.length} ${names.length === 1 ? "variable" : "variables"}`;
    const probe = el("span");
    tokens.replaceChildren(...names.map((name) => {
      const value = currentRegistry().tokens.get(name)!.css;
      const shown = readable(styles.getPropertyValue(name).trim()) || (typeof value === "string" ? value : value.join(" / "));
      probe.style.color = "";
      probe.style.color = typeof value === "string" ? value : value[0];
      const swatch = probe.style.color && /-colors-/.test(name) ? el("i", { class: "swatch" }) : null;
      // The value and not the name: next to a frame, the panel is in a document that does not know the variables of the page.
      if (swatch) swatch.style.background = styles.getPropertyValue(name);
      return el("li", {}, swatch, el("code", {}, name), el("span", { class: "value", title: shown }, shown));
    }));
  };

  const update = (): void => {
    if (isTyping(facts)) return;
    const router = findRouter();
    const page = router && withObserver(null, () => router.match);
    const lines: ValueLine[] = page ? [
      { id: "params", name: "params", value: page.params },
      ...(location.search ? [{ id: "query", name: "query", value: Object.fromEntries(new URLSearchParams(location.search)) }] : []),
      { id: "data", name: "data of load()", value: page.data },
      ...(page.layout === undefined ? [] : [{ id: "layout", name: "data of loadLayout()", value: page.layout }]),
    ] : [];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    refill(facts,
      el("section", {}, el("h3", {}, "Page"), page
        ? el("dl", {}, ...fact("Route", page.route?.pattern ?? "none fits"), ...(page.route ? fact("File", page.route.file) : []), ...fact("Status", String(page.status)),
          ...fact("Language", page.locale), ...(page.route ? fact("Made", { export: "at build time", server: "for every request", browser: "in the browser" }[renderingOf(page.route)]) : []))
        : el("p", { class: "muted" }, "There is no router on this page.")),
      lines.length > 0 && el("section", {}, el("h3", {}, "Data"), valueLines(lines, { open, onToggle: update })),
      // In a frame, the switches are in the bar above the page.
      !stageLink() && el("section", {}, el("h3", {}, "Try out"), el("dl", {}, ...switchRows(pageSwitches(update)),
        ...fact("Motion", reduced ? "Reduced by the system" : "Not reduced by the system")),
      el("p", { class: "muted" }, "Text size and direction last until this tab is closed. A page cannot turn on reduced motion for its own styles: use the settings of the system, or in Chrome the Rendering tab.")),
      el("section", {}, el("h3", {}, "Screen"), el("dl", {}, ...fact("Class", screenClass()), ...fact("Size", `${innerWidth} × ${innerHeight} px`), ...fact("Pixel ratio", String(Math.round(devicePixelRatio * 100) / 100)))),
    );
    updateTokens();
    routes.update();
  };

  const routes = createRoutesView({ router: findRouter, places });
  const element = el("div", { class: "view" }, el("div", { class: "scroll page" }, facts, routes.element,
    el("section", {}, el("h3", {}, "Theme"), el("div", { class: "bar inline" }, search, count), tokens)));
  return { element, update };
};
