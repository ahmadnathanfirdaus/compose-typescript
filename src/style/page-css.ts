import { BASE_CSS } from "./base-css.ts";
import { installBrowserStyles, currentRegistry, StyleRegistry } from "./css-registry.ts";
import { globalCss, type GlobalStyles } from "./global-styles.ts";
import type { AppTheme } from "./theme/define-theme.ts";
import { knownThemes } from "./theme/known-themes.ts";
import { registerThemes, themesCss } from "./theme/theme-css.ts";
import { themeDataOf, type ThemeData } from "./theme/theme-data.ts";

/** What 0.1 took as `theme`. The first theme on the page that can read it does. */
export interface OldThemeOptions {
  /** @deprecated Use `theme: composeUiTheme({ colors: { primary: { light, dark } } })` with composeUiTheme from "compose-typescript/ui". Goes away in 0.3.0. */
  light?: { [role: string]: string | undefined };
  /** @deprecated Use `theme: composeUiTheme({ colors: { primary: { light, dark } } })` with composeUiTheme from "compose-typescript/ui". Goes away in 0.3.0. */
  dark?: { [role: string]: string | undefined };
  /** @deprecated Use `theme: composeUiTheme({ fonts: { body } })` with composeUiTheme from "compose-typescript/ui". Goes away in 0.3.0. */
  fontFamily?: string;
  /** @deprecated Use `theme: composeUiTheme({ fonts: { heading } })` with composeUiTheme from "compose-typescript/ui". Goes away in 0.3.0. */
  headingFontFamily?: string;
  /** @deprecated Use `theme: composeUiTheme({ corners })` with composeUiTheme from "compose-typescript/ui". Goes away in 0.3.0. */
  shapes?: { [size: string]: string | undefined };
  /** @deprecated Use `theme: composeUiTheme({ motion })` with composeUiTheme from "compose-typescript/ui". Goes away in 0.3.0. */
  motion?: { [name: string]: string | undefined };
}

/** Everything that decides how a page looks before one of its composables says something. */
export interface PageStyle {
  /** From defineTheme(), or a design system with other values, such as composeUiTheme({ ... }). */
  theme?: AppTheme<any> | OldThemeOptions;
  /** More themes from defineTheme(), such as the one of a design system. `theme` has the last word about the page itself. */
  themes?: AppTheme<any>[];
  /** Styles for plain tags, selections, and scrollbars. Every Modifier wins from them. */
  globalStyles?: GlobalStyles;
}
/** For functions that take only a theme as well. */
export type ThemeOrStyle = AppTheme<any> | OldThemeOptions | PageStyle;

export const pageStyleOf = (given: ThemeOrStyle = {}): PageStyle =>
  !themeDataOf(given) && ("theme" in given || "themes" in given || "globalStyles" in given) ? (given as PageStyle) : { theme: given as PageStyle["theme"] };

const themesOf = ({ theme, themes = [] }: PageStyle): ThemeData[] =>
  [...themes, theme].flatMap((each) => {
    const data = each && themeDataOf(each);
    if (!data && each !== theme) throw new Error("themes takes what defineTheme() returns as `theme`.");
    return data ?? [];
  });

/** The CSS of a page before the classes of its elements. */
export const buildPageCss = (style: PageStyle): string => {
  const own = themesCss(themesOf(style)) + (style.globalStyles ? globalCss(style.globalStyles) : "");
  return BASE_CSS + (own && `@layer k.reset{${own}}`);
};

const prepare = (registry: StyleRegistry, style: PageStyle): StyleRegistry => {
  registerThemes(registry, themesOf(style));
  if (style.theme && !themeDataOf(style.theme)) registry.oldOptions = style.theme;
  return registry;
};

/** The design systems that the app uses somewhere, for what is made without composing a page. */
export const addDesignSystems = (registry: StyleRegistry): StyleRegistry => {
  for (const theme of knownThemes.values()) if (theme.ownsPage) registry.addTheme(theme);
  return registry;
};

/** Holds the classes of one page made on the server. */
export const createRegistry = (style: PageStyle): StyleRegistry => prepare(new StyleRegistry(), style);

/** `css` is only asked for when the page did not come with its styles. */
export const installPageStyles = (style: PageStyle, css: () => string): void => {
  if (installBrowserStyles(css)) prepare(currentRegistry(), style);
};
