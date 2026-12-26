import { renderToString } from "compose-typescript";
import { Text, composeUiTheme } from "compose-typescript/ui";
import { contrast, luminanceOf, variablesOf } from "../../../../tests/css-colors.ts";

/** Only for load(): the values as the theme writes them into a page, so nothing here is copied by hand. */
export interface ColorValue {
  /** Empty when it is made from other colors. */
  light: string;
  dark: string;
  /** The color that it is made from. */
  from?: string;
}
export interface ThemeValues {
  colors: Record<string, ColorValue>;
  text: Record<string, Record<string, string>>;
  corners: Record<string, string>;
  space: Record<string, string>;
  shadows: Record<string, string>;
  motion: Record<string, string>;
  /** Normal and compact. */
  sizes: Record<string, [string, string]>;
}

const cssOf = (changes?: Parameters<typeof composeUiTheme>[0]): string => renderToString(() => Text("a"), composeUiTheme(changes)).css;

const group = (css: string, name: string): Record<string, string> => {
  // The first rule has the values for browsers of today. Those for older ones and for more contrast come later.
  const rule = /:root\{(--ui-colors-background:[^}]*)\}/.exec(css)![1];
  return Object.fromEntries([...rule.matchAll(new RegExp(`(?:^|;)--ui-${name}-([\\w-]+):([^;]+)`, "g"))].map(([, key, value]) => [key, value]));
};

const colorOf = (css: string): ColorValue => {
  const pair = /^light-dark\((#\w+),(#\w+)\)$/.exec(css);
  if (pair) return { light: pair[1], dark: pair[2] };
  if (!css.includes("var(")) return { light: css, dark: css };
  return { light: "", dark: "", from: /var\(--ui-colors-(\w+)\)/.exec(css)?.[1] };
};

export const readTheme = (): ThemeValues => {
  const css = cssOf();
  const text: ThemeValues["text"] = {};
  for (const [key, value] of Object.entries(group(css, "text"))) {
    const [name, part] = key.split("-");
    if (name !== "page") (text[name] ??= {})[part] = value;
  }
  const compact = group(cssOf({ density: "compact" }), "sizes");
  return {
    colors: Object.fromEntries(Object.entries(group(css, "colors")).map(([name, value]) => [name, colorOf(value)])),
    text, corners: group(css, "corners"), space: group(css, "space"), shadows: group(css, "shadows"), motion: group(css, "motion"),
    sizes: Object.fromEntries(Object.entries(group(css, "sizes")).map(([name, value]) => [name, [value, compact[name]]])),
  };
};

export const TEXTS = ["onSurface", "muted", "primaryText", "error", "success", "warning"] as const;
export const SURFACES = ["background", "surface", "surfaceRaised", "well", "tray", "selected"] as const;

/** For every text color: its contrast on every surface, for light and for dark. */
export const readContrasts = (): Record<string, [light: number, dark: number][]> => {
  const variables = variablesOf(cssOf());
  const ratio = (a: string, b: string, side: 0 | 1) => Math.floor(contrast(luminanceOf(a, variables, side), luminanceOf(b, variables, side)) * 10) / 10;
  return Object.fromEntries(TEXTS.map((text) => [text, SURFACES.map((surface) => [ratio(text, surface, 0), ratio(text, surface, 1)] as [number, number])]));
};
