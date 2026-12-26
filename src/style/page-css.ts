import { buildBaseCss } from "./base-css.ts";
import { installBrowserStyles, currentRegistry, StyleRegistry } from "./css-registry.ts";
import { globalCss, type GlobalStyles } from "./global-styles.ts";
import type { Theme } from "./theme.ts";
import type { AppTheme } from "./theme/define-theme.ts";
import { registerThemes, themesCss } from "./theme/theme-css.ts";
import { themeDataOf, type ThemeData } from "./theme/theme-data.ts";

/** Everything that decides how a page looks before one of its composables says something. */
export interface PageStyle {
  /** From defineTheme(), or the colors, fonts, corners, and speeds of the components that come along. */
  theme?: Theme | AppTheme<any>;
  /** More themes from defineTheme(), such as the one of a design system. `theme` has the last word about the page itself. */
  themes?: AppTheme<any>[];
  /** Styles for plain tags, selections, and scrollbars. Every Modifier wins from them. */
  globalStyles?: GlobalStyles;
}
/** For functions that take only a theme as well. */
export type ThemeOrStyle = Theme | AppTheme<any> | PageStyle;

export const pageStyleOf = (given: ThemeOrStyle = {}): PageStyle =>
  !themeDataOf(given) && ("theme" in given || "themes" in given || "globalStyles" in given) ? (given as PageStyle) : { theme: given as Theme };

const themesOf = ({ theme, themes = [] }: PageStyle): ThemeData[] =>
  [...themes, theme].flatMap((each) => {
    const data = each && themeDataOf(each);
    if (!data && each !== theme) throw new Error("themes takes what defineTheme() returns as `theme`.");
    return data ?? [];
  });

/** The CSS of a page before the classes of its elements. */
export const buildPageCss = (style: PageStyle): string => {
  const { theme, globalStyles } = style;
  const own = themesCss(themesOf(style)) + (globalStyles ? globalCss(globalStyles) : "");
  return buildBaseCss(theme && !themeDataOf(theme) ? (theme as Theme) : {}) + (own && `@layer k.reset{${own}}`);
};

/** Holds the classes of one page made on the server. */
export const createRegistry = (style: PageStyle): StyleRegistry => {
  const registry = new StyleRegistry();
  registerThemes(registry, themesOf(style));
  return registry;
};

/** `css` is only asked for when the page did not come with its styles. */
export const installPageStyles = (style: PageStyle, css: () => string): void => {
  if (installBrowserStyles(css)) registerThemes(currentRegistry(), themesOf(style));
};
