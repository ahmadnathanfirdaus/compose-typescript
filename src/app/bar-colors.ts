import type { StyleRegistry } from "../style/css-registry.ts";
import type { ThemeData } from "../style/theme/theme-data.ts";

interface Bars {
  /** The bars that phones put around the app. */
  surface?: string;
  /** Behind the icon while the app starts. */
  background?: string;
}
export interface BarColors {
  light: Bars;
  dark: Bars;
}

const colorIn = (theme: ThemeData, name: string | undefined, side: 0 | 1): string | undefined => {
  const css = name && theme.values.get(theme.tokens.colors[name].slice("var(".length, -1))?.css;
  return typeof css === "object" ? css[side] : css || undefined;
};

/** Of the theme that decides about the page. Empty without one, and then the browser takes its own. */
export const barColorsOf = (registry: StyleRegistry): BarColors => {
  const themes = [...registry.themes.values()].filter(({ page }) => page.background);
  const theme = themes.findLast(({ ownsPage }) => !ownsPage) ?? themes.at(-1);
  const bars = (side: 0 | 1): Bars =>
    theme ? { surface: colorIn(theme, theme.page.bars ?? theme.page.background, side), background: colorIn(theme, theme.page.background, side) } : {};
  return { light: bars(0), dark: bars(1) };
};
