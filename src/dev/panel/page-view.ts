import type { Group } from "../../runtime/composer.ts";
import { withObserver } from "../../runtime/state.ts";
import { LocalRouter, type Router } from "../../router/router.ts";
import { renderingOf } from "../../router/routes.ts";
import { screenFrom, type Breakpoint } from "../../style/breakpoints.ts";
import type { ColorMode } from "../../style/color-mode.ts";
import { currentRegistry } from "../../style/css-registry.ts";
import { themeChoices } from "../../style/theme/theme-choices.ts";
import { rootsOf } from "./composables.ts";
import { el, isTyping, refill } from "./elements.ts";
import { changeColorMode, changePage, colorMode } from "./page-changes.ts";
import { readSaved } from "./saved.ts";
import { valueLines, type ValueLine } from "./value-view.ts";

const WIDTHS: Breakpoint[] = ["sm", "md", "lg", "xl"];
/** The names of the widths that are reached, as in Modifier.md(). */
const screenClass = (): string => {
  const reached = WIDTHS.filter((name) => matchMedia(screenFrom(name)).matches);
  return reached.at(-1) ?? `below ${WIDTHS[0]}`;
};

const findRouter = (): Router | null => {
  const look = (g: Group, depth: number): Router | null => {
    const holder = g.locals?.get(LocalRouter) as { value: Router } | undefined;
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

const choice = <T extends string>(label: string, options: readonly (readonly [value: T, name: string])[], value: T, onChange: (value: T) => void, id: string): HTMLElement[] => {
  const select = el("select", { "aria-label": label, "data-id": id, on: { change: () => onChange(select.value as T) } }, ...options.map(([each, name]) => el("option", { value: each }, name)));
  select.value = value;
  return [el("dt", {}, label), el("dd", {}, select)];
};
/** light-dark(#fff,#111) says the same in more letters. */
const readable = (value: string): string => value.replace(/^light-dark\((.*)\)$/, (all, both: string) => {
  let depth = 0;
  const comma = [...both].findIndex((c) => (c === "(" ? void depth++ : c === ")" ? void depth-- : c === "," && depth === 0));
  return comma < 0 ? all : `${both.slice(0, comma).trim()} / ${both.slice(comma + 1).trim()}`;
});
const fact = (label: string, value: string): HTMLElement[] => [el("dt", {}, label), el("dd", { class: "selectable" }, value)];

/** Where the page is, what it was given, and how it would look for others. */
export const createPageView = () => {
  const open = new Set<string>(["params", "data", "layout"]);
  let filter = "";
  const facts = el("div");
  const tokens = el("ul", { class: "tokens" });
  const search = el("input", { type: "search", placeholder: "Filter variables", "aria-label": "Filter the variables of the theme", spellcheck: "false", on: { input: () => { filter = search.value.trim().toLowerCase(); updateTokens(); } } });
  const count = el("span", { class: "muted" });

  const switches = (): HTMLElement[] => {
    const { text, isRightToLeft, choices = {} } = readSaved().page;
    const after = (work: () => void) => {
      work();
      update();
    };
    return [
      ...choice<ColorMode>("Colors", [["system", "As the system"], ["light", "Light"], ["dark", "Dark"]], colorMode(), (mode) => after(() => changeColorMode(mode)), "colors"),
      ...choice("Text size", [["", "As the browser"], ["150", "150%"], ["200", "200%"]], text ? String(text) : "", (size) => after(() => changePage({ text: Number(size) || undefined })), "text"),
      ...choice("Direction", [["", "As the page"], ["rtl", "Right to left"]], isRightToLeft ? "rtl" : "", (direction) => after(() => changePage({ isRightToLeft: direction === "rtl" })), "direction"),
      ...themeChoices().filter(({ theme }) => currentRegistry().themes.has(theme)).flatMap(({ theme, name, options }) => choice(name[0].toUpperCase() + name.slice(1), [["", "As the app"], ...Object.keys(options).map((option) => [option, option[0].toUpperCase() + option.slice(1)] as const)],
        choices[`${theme}:${name}`] ?? "", (option) => after(() => changePage({ choices: { ...choices, [`${theme}:${name}`]: option } })), `choice:${theme}:${name}`)),
    ];
  };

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
      // On the element of the page, so light and dark and the values of the app are right.
      if (swatch) swatch.style.background = `var(${name})`;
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
      el("section", {}, el("h3", {}, "Try out"), el("dl", {}, ...switches(),
        ...fact("Motion", reduced ? "Reduced by the system" : "Not reduced by the system")),
      el("p", { class: "muted" }, "Text size and direction last until this tab is closed. A page cannot turn on reduced motion for its own styles: use the settings of the system, or in Chrome the Rendering tab.")),
      el("section", {}, el("h3", {}, "Screen"), el("dl", {}, ...fact("Class", screenClass()), ...fact("Size", `${innerWidth} × ${innerHeight} px`), ...fact("Pixel ratio", String(Math.round(devicePixelRatio * 100) / 100)))),
    );
    updateTokens();
  };

  const element = el("div", { class: "view" }, el("div", { class: "scroll page" }, facts,
    el("section", {}, el("h3", {}, "Theme"), el("div", { class: "bar inline" }, search, count), tokens)));
  return { element, update };
};
