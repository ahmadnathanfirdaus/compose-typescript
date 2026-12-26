/** Turns CSS declarations into atomic classes: one declaration, one class. */
import { screenFrom, type Breakpoint } from "./breakpoints.ts";
import { isSingleValue } from "./css-value.ts";
import { byMode } from "./theme/modes.ts";
import type { ThemeData } from "./theme/theme-data.ts";
import type { TokenValue } from "./theme/token-value.ts";

type Wrap = (selector: string, property: string, value: string) => string;
const from = (name: Breakpoint): Wrap => (s, p, v) => `@media ${screenFrom(name)}{${s}{${p}:${v}}}`;
const when = (state: string): Wrap => (s, p, v) => `${s}${state}{${p}:${v}}`;
const OFF = ":disabled,[aria-disabled=true]";

/** From weak to strong: layer order decides priority, so rule insertion order does not matter. */
const LAYERS = {
  base: when(""),
  sm: from("sm"), md: from("md"), lg: from("lg"), xl: from("xl"),
  // Takes the value of the layers below in light mode. The two switches are inherited, so parts of a page can differ.
  dark: (s, p, v) => `${s}{${p}:${byMode("revert-layer", v)}}`,
  hover: (s, p, v) => `@media (hover:hover){${s}:hover{${p}:${v}}}`,
  focus: when(":focus-visible"),
  active: when(":active"),
  expanded: when(":is([aria-expanded=true],[open])"),
  checked: when(":is(:checked,[aria-checked=true],[aria-pressed=true])"),
  indeterminate: when(":is(:indeterminate,[aria-checked=mixed])"),
  selected: when(':is([aria-selected=true],[aria-current]:not([aria-current=false],[aria-current=""]))'),
  invalid: when("[aria-invalid=true]"),
  // :focus-within would also apply after a click with the mouse. Firefox knows :has() since 121.
  focusWithin: (s, p, v) => `${s}:has(:focus-visible){${p}:${v}}@supports not selector(:has(a)){${s}:focus-within{${p}:${v}}}`,
  disabled: when(`:is(${OFF})`),
} satisfies Record<string, Wrap>;
export type Condition = keyof typeof LAYERS;

/** For elements that say how they look when they are switched off: they do not react to the pointer then. */
const WHILE_ENABLED = {
  hover: (s, p, v) => `@media (hover:hover){${s}:hover:not(${OFF}){${p}:${v}}}`,
  active: when(`:active:not(${OFF})`),
} satisfies Partial<Record<Condition, Wrap>>;

export const LAYER_ORDER = `@layer k.reset,${Object.keys(LAYERS).map((l) => `k.${l}`).join(",")};`;

// cyrb53: a 53-bit hash with the same result on the server and in the browser.
const hash = (str: string): string => {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
};

export type Declaration = readonly [condition: Condition, property: string, value: string];

export class StyleRegistry {
  private seen = new Set<string>();
  private rules: string[] = [];
  /** What a class stands for. Only on the server, to find out which fonts a page needs. */
  readonly declarations = new Map<string, Declaration>();
  /** The themes of this page, by name, and all their values. */
  readonly themes = new Map<string, ThemeData>();
  readonly tokens = new Map<string, TokenValue>();
  /** What the page itself looks like. A ThemeScope writes the same again when it changes one of these values. */
  page: Record<string, string> = { color: "var(--k-on-surface)", "font-family": "var(--k-font-body)" };

  constructor(private sheet: CSSStyleSheet | null = null, existingCss = "") {
    for (const m of existingCss.matchAll(/\.(k[a-z0-9]+)\b|--k-css-([\w-]+):/g)) this.seen.add(m[1] ?? `css:${m[2]}`);
  }

  /** `whileEnabled`: only while the element is not switched off. */
  classFor(condition: Condition, property: string, value: string, whileEnabled = false): string {
    const wrap = whileEnabled && condition in WHILE_ENABLED ? WHILE_ENABLED[condition as keyof typeof WHILE_ENABLED] : LAYERS[condition];
    const name = `k${hash(`${condition}${wrap === LAYERS[condition] ? "" : "+"}|${property}|${value}`)}`;
    if (!this.seen.has(name)) {
      if (/[{}<]/.test(value) || !isSingleValue(value)) throw new Error(`Invalid CSS value for ${property}: ${value}`);
      this.seen.add(name);
      this.insert(`@layer k.${condition}{${wrap(`.${name}`, property, value)}}`);
      if (!this.sheet) this.declarations.set(name, [condition, property, value]);
    }
    return name;
  }

  /** Adds the rules of one widget, once. The marker tells the browser that the exported HTML already has them. */
  addWidgetCss(name: string, rules: string[]): void {
    if (this.seen.has(`css:${name}`)) return;
    this.seen.add(`css:${name}`);
    for (const rule of [`:root{--k-css-${name}:1}`, ...rules]) this.insert(`@layer k.reset{${rule}}`);
  }

  private insert(rule: string): void {
    if (this.sheet) this.sheet.insertRule(rule, this.sheet.cssRules.length);
    else this.rules.push(rule);
  }

  toCss(): string {
    return this.rules.join("");
  }
}

let registry = new StyleRegistry();
export const currentRegistry = () => registry;
export const setRegistry = (next: StyleRegistry): StyleRegistry => {
  const prev = registry;
  registry = next;
  return prev;
};

/**
 * CSS that atomic classes cannot express, such as keyframes and pseudo-elements. Call the result while composing:
 * the rules are added on first use, so apps only ship what they show.
 *
 *   const useSheetCss = widgetCss("sheet", ["@keyframes k-sheet{from{translate:0 100%}}"]);
 *   const Sheet = () => { useSheetCss(); ... };
 */
export const widgetCss = (name: string, rules: string[]) => (): void => registry.addWidgetCss(name, rules);

export const STYLE_ID = "compose-typescript-css";

let installed: HTMLStyleElement | null = null;

/** Reuse the exported stylesheet when there is one, so rules are not duplicated. True when the page got a new registry. */
export const installBrowserStyles = (css: () => string): boolean => {
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ID;
    el.textContent = LAYER_ORDER + css();
    document.head.append(el);
  }
  // Something rendered next to a running app shares its rules and theme.
  if (el === installed) return false;
  installed = el;
  setRegistry(new StyleRegistry(el.sheet, el.textContent ?? ""));
  return true;
};
