import type { StyleRegistry } from "../css-registry.ts";
import type { ThemeData, ThemeSource } from "./theme-data.ts";

/** What `page` of a theme means, in CSS. Text styles are written with every part they have. */
export const pageLook = ({ tokens, page }: ThemeSource): Record<string, string> => {
  const style: Record<string, string> = page.text ? tokens.text[page.text] : {};
  const css: Record<string, string> = {};
  if (page.background) css.background = tokens.colors[page.background];
  if (page.color) css.color = tokens.colors[page.color];
  for (const part in style) css[part.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = style[part];
  for (const part of ["ring", "placeholder", "link"] as const) if (page[part]) css[`--k-${part}`] = tokens.colors[page[part]];
  return css;
};

export const bodyRule = (look: Record<string, string>): string => {
  const css = Object.entries(look).map(([p, v]) => `${p}:${v}`).join(";");
  return css && `body{${css}}`;
};

/** The themes of an app. The last one decides what the page looks like. */
export const registerThemes = (registry: StyleRegistry, themes: ThemeData[]): void => {
  for (const data of themes) {
    if (!registry.addTheme(data, true)) throw new Error(`The theme "${data.name}" is there twice. Pass it once, as theme or in themes.`);
  }
};

export const themesCss = (themes: ThemeData[]): string =>
  themes.map((data) => `:root{--k-css-theme-${data.name}:1}${data.rules().join("")}${data.ownsPage ? "" : bodyRule(data.look)}`).join("");
