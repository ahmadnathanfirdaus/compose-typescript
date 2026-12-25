/** Turns CSS declarations into atomic classes: one declaration, one class. */
import { isSingleValue } from "./css-value.ts";

export type Condition = "base" | "sm" | "md" | "lg" | "xl" | "hover" | "focus" | "active";

/** Layer order decides priority, so rule insertion order does not matter. */
const LAYERS: Condition[] = ["base", "sm", "md", "lg", "xl", "hover", "focus", "active"];
const WRAP: Record<Condition, (selector: string, decl: string) => string> = {
  base: (s, d) => `${s}{${d}}`,
  sm: (s, d) => `@media (min-width:40rem){${s}{${d}}}`,
  md: (s, d) => `@media (min-width:48rem){${s}{${d}}}`,
  lg: (s, d) => `@media (min-width:64rem){${s}{${d}}}`,
  xl: (s, d) => `@media (min-width:80rem){${s}{${d}}}`,
  hover: (s, d) => `@media (hover:hover){${s}:hover{${d}}}`,
  focus: (s, d) => `${s}:focus-visible{${d}}`,
  active: (s, d) => `${s}:active{${d}}`,
};

export const LAYER_ORDER = `@layer k.reset,${LAYERS.map((l) => `k.${l}`).join(",")};`;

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

export class StyleRegistry {
  private seen = new Set<string>();
  private rules: string[] = [];

  constructor(private sheet: CSSStyleSheet | null = null, existingCss = "") {
    for (const m of existingCss.matchAll(/\.(k[a-z0-9]+)\b|--k-css-([\w-]+):/g)) this.seen.add(m[1] ?? `css:${m[2]}`);
  }

  classFor(condition: Condition, property: string, value: string): string {
    const name = `k${hash(`${condition}|${property}|${value}`)}`;
    if (!this.seen.has(name)) {
      if (/[{}<]/.test(value) || !isSingleValue(value)) throw new Error(`Invalid CSS value for ${property}: ${value}`);
      this.seen.add(name);
      this.insert(`@layer k.${condition}{${WRAP[condition](`.${name}`, `${property}:${value}`)}}`);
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

/** Reuse the exported stylesheet when there is one, so rules are not duplicated. */
export const installBrowserStyles = (baseCss: string): void => {
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ID;
    el.textContent = LAYER_ORDER + baseCss;
    document.head.append(el);
  }
  // Something rendered next to a running app shares its rules and theme.
  if (el === installed) return;
  installed = el;
  setRegistry(new StyleRegistry(el.sheet, el.textContent ?? ""));
};
