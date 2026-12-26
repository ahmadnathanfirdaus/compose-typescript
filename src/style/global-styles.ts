import { checkedValue } from "./css-value.ts";

type TextProperties = { [K in keyof CSSStyleDeclaration as CSSStyleDeclaration[K] extends string ? (K extends string ? K : never) : never]?: string | number };
/** CSS properties in camelCase. A number means px, except where CSS has plain numbers, such as lineHeight and opacity. */
export type CssProperties = Omit<TextProperties, "cssText"> & { [variable: `--${string}`]: string | number };

/**
 * Styles by selector. An at-rule such as "@media print" holds more of them. A text style of a theme can be spread into one:
 *
 *   { body: { ...theme.text.body, color: theme.colors.ink }, "a:hover": { textDecoration: "none" }, "@media print": { nav: { display: "none" } } }
 */
export interface GlobalStyles {
  [selector: string]: CssProperties | GlobalStyles;
}

const PLAIN = /^(--|line-height|font-weight|opacity|order|orphans|widows|z-index|zoom|scale|flex|tab-size|column-count|animation-iteration|aspect|(fill|stroke|stop|flood)-opacity)/;
const toKebab = (name: string): string => name.startsWith("--") ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`).replace(/^(webkit|moz)-/, "-$1-");

const declarations = (selector: string, properties: CssProperties): string =>
  Object.entries(properties).filter(([, value]) => value !== undefined).map(([name, value]) => {
    const property = toKebab(name);
    if (!/^[\w-]+$/.test(property)) throw new Error(`globalStyles: "${name}" is not a CSS property.`);
    if (typeof value === "object") throw new Error(`globalStyles: only at-rules such as "@media print" can hold other selectors, not "${selector}".`);
    return `${property}:${typeof value === "number" && !PLAIN.test(property) ? `${value}px` : checkedValue(property, String(value))}`;
  }).join(";");

/** Widths may be compared with "<", but nothing here may end the style element or the rule. */
const isSelector = (text: string): boolean => !/[{};]|<[^\s=]|\/\*/.test(text);

/** CSS for plain tags, selections, scrollbars, and the like. It goes into the lowest layer, so every Modifier wins. */
export const globalCss = (styles: GlobalStyles): string =>
  Object.entries(styles).map(([selector, value]) => {
    if (!isSelector(selector) || (selector.startsWith("@") && !/^@(media|supports|container)\b/.test(selector))) {
      throw new Error(`globalStyles: "${selector}" is not a selector, @media, @supports, or @container.`);
    }
    return `${selector}{${selector.startsWith("@") ? globalCss(value as GlobalStyles) : declarations(selector, value as CssProperties)}}`;
  }).join("");
