import { currentRegistry, type StyleRegistry } from "../css-registry.ts";
import type { ThemeData } from "./theme-data.ts";

/** What page.color and the like mean, in CSS. Text styles are written with every part they have. */
export const pageLook = ({ tokens, page }: ThemeData): Record<string, string> => {
  const style: Record<string, string> = page.text ? tokens.text[page.text] : {};
  const css: Record<string, string> = {};
  if (page.background) css.background = tokens.colors[page.background];
  if (page.color) css.color = tokens.colors[page.color];
  for (const part in style) css[part.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = style[part];
  return css;
};

/** A file can run again in the dev server, which makes the same names once more. */
const isSame = (a: ThemeData, b: ThemeData) => a.tokens === b.tokens || JSON.stringify(a.tokens) === JSON.stringify(b.tokens);

/** Tells the registry about a theme. False when it knew the theme already, maybe with other values, which then count. */
const addToRegistry = (registry: StyleRegistry, data: ThemeData): boolean => {
  const before = registry.themes.get(data.name);
  if (before && !isSame(before, data)) {
    throw new Error(`Two themes are called "${data.name}". Give one of them another name: defineTheme({ name: "...", ... }).`);
  }
  if (before) return false;
  registry.themes.set(data.name, data);
  for (const [name, value] of data.values) registry.tokens.set(name, value);
  return true;
};

/** The themes of an app. The last one decides what the page looks like. */
export const registerThemes = (registry: StyleRegistry, themes: ThemeData[]): void => {
  for (const data of themes) {
    if (!addToRegistry(registry, data)) throw new Error(`The theme "${data.name}" is there twice. Pass it once, as theme or in themes.`);
    registry.page = { ...registry.page, ...pageLook(data) };
  }
};

const marker = (name: string) => `theme-${name}`;

export const themesCss = (themes: ThemeData[]): string =>
  themes.map((data) => {
    const look = Object.entries(pageLook(data)).map(([p, v]) => `${p}:${v}`).join(";");
    return `:root{--k-css-${marker(data.name)}:1}${data.rules().join("")}${look && `body{${look}}`}`;
  }).join("");

/** Adds a theme that the app did not name to the page, once. */
export const useThemeData = (data: ThemeData): void => {
  const registry = currentRegistry();
  if (addToRegistry(registry, data)) registry.addWidgetCss(marker(data.name), data.rules());
};
