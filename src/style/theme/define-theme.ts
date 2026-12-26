import type { Content } from "../../runtime/composer.ts";
import { currentRegistry } from "../css-registry.ts";
import { knownThemes } from "./known-themes.ts";
import { contrastValuesOf } from "./more-contrast.ts";
import { AnyThemeScope, type ScopeOptions } from "./theme-scope.ts";
import { pageLook } from "./theme-css.ts";
import { readTokens, readValues, rememberTheme, themeDataOf, themeOf, variable, type AnyDefinition, type AnyTokens, type ThemeData, type ThemeSource } from "./theme-data.ts";
import { themeRules } from "./theme-rules.ts";
import type { FontFamily } from "./fonts.ts";
import type { ThemeChanges, ThemeDefinition, ThemeTokens } from "./theme-types.ts";

declare const CHANGES: unique symbol;
/** What createApp() takes, and what the names come from. `X` are the changes that fit it. */
export interface AppTheme<X = unknown> {
  readonly [CHANGES]?: (changes: X) => void;
}

export interface DefinedTheme<T, X, Copy> {
  /** The names, for example theme.colors.ink. Give it to createApp() as well, which writes the values. */
  theme: T & AppTheme<Copy>;
  /**
   * Other values for what is inside, dialogs and menus included. Only CSS changes: what is inside does not run again.
   *
   *   ThemeScope({ mode: "dark", colors: { accent: "gold" } }, () => Hero());
   */
  ThemeScope: (changes: X & ScopeOptions, content: Content) => void;
  /**
   * Adds the values to a page whose app does not know the theme. Call it while composing. A page finds them by itself when a
   * modifier uses one of the names, so this is only for other places, such as a style that is written in an effect.
   *
   * Returns the theme of this app: the same object, or the copy from copyTheme() that createApp() was given. So a design system can
   * keep more about a copy than CSS values, with a WeakMap.
   */
  useTheme: () => T & AppTheme<Copy>;
}

const dataFrom = (name: string, tokens: AnyTokens, from: AnyDefinition): ThemeSource => ({
  name, tokens, page: from.page ?? {}, ownsPage: from.ownsPage ?? false, css: from.css ?? [], readOldOptions: from.readOldOptions,
  moreContrast: from.moreContrast ? [from.moreContrast] : [],
  values: readValues(name, from, tokens),
  families: new Map(Object.entries(from.fonts ?? {}).filter((entry): entry is [string, FontFamily] => typeof entry[1] === "object" && Boolean(entry[1]))),
});

const valueNow = ({ name, values }: ThemeSource) => (color: string): { light: string; dark: string } => {
  const css = values.get(variable(name, "colors", color))?.css ?? "";
  return typeof css === "string" ? { light: css, dark: css } : { light: css[0], dark: css[1] };
};

const finish = (source: ThemeSource): ThemeData => {
  const data = { ...source, contrastValues: contrastValuesOf(source), look: pageLook(source) };
  const { readOldOptions, tokens } = source;
  let rules: string[] | undefined;
  return {
    ...data,
    rules: () => (rules ??= themeRules(data)),
    isSame: (other) => tokens === other.tokens || JSON.stringify(tokens) === JSON.stringify(other.tokens),
    ...(readOldOptions && { fromOldOptions: (options) => finish(changed(source, readOldOptions(options, valueNow(source)))) }),
  };
};

const changed = (before: ThemeSource, from: AnyDefinition): ThemeSource => {
  const own = dataFrom(before.name, before.tokens, from);
  const replaced = Object.keys(from.fonts ?? {});
  return {
    ...before,
    values: new Map([...before.values, ...own.values]),
    families: new Map([...[...before.families].filter(([font]) => !replaced.includes(font)), ...own.families]),
    page: { ...before.page, ...own.page },
    moreContrast: [...before.moreContrast, ...own.moreContrast],
    css: [...before.css, ...own.css],
  };
};

/**
 * Names for the colors, text styles, spacing, and everything else that an app or a design system uses. Every one becomes
 * a CSS variable, so changing a value runs no composable.
 *
 *   export const { theme, ThemeScope } = defineTheme({
 *     colors: { paper: { light: "#fff", dark: "#111" }, ink: { light: "#111", dark: "#eee" }, soft: (t) => mix(t.colors.ink, 8, t.colors.paper) },
 *     fonts: { text: "system-ui, sans-serif" },
 *     text: { title: { font: "text", size: "1.5rem", weight: 700, line: 1.2 } },
 *     space: { s: 8, m: 16 },
 *     page: { background: "paper", color: "ink" },
 *   });
 */
export const defineTheme = <
  C extends string = never, F extends string = never, S = {}, Sp extends string = never, Co extends string = never,
  Sh extends string = never, M extends string = never, G = {},
>(definition: ThemeDefinition<C, F, S, Sp, Co, Sh, M, G, ThemeTokens<C, F, S, Sp, Co, Sh, M, G>>): DefinedTheme<
  ThemeTokens<C, F, S, Sp, Co, Sh, M, G>,
  ThemeChanges<C, F, S, Sp, Co, Sh, M, G, ThemeTokens<C, F, S, Sp, Co, Sh, M, G>>,
  ThemeChanges<C, F, S, Sp, Co, Sh, M, G, ThemeTokens<C, F, S, Sp, Co, Sh, M, G>, FontFamily>
> => {
  const from = definition as unknown as AnyDefinition;
  const { name = "app" } = from;
  if (!/^[a-z][\w-]*$/i.test(name) || name === "k") throw new Error(`A theme cannot be called "${name}". Use letters and digits; "k" is taken by the framework.`);
  const tokens = readTokens(name, from);
  const data = finish(dataFrom(name, tokens, from));
  const theme = rememberTheme({ ...tokens }, data);
  knownThemes.set(name, data);
  return {
    theme: theme as never,
    ThemeScope: (changes, content) => AnyThemeScope(data, changes as AnyDefinition & ScopeOptions, content),
    useTheme: () => {
      const registry = currentRegistry();
      registry.addTheme(data);
      return (themeOf(registry.themes.get(name)) ?? theme) as never;
    },
  };
};

/**
 * The same theme with some other values, for an app that uses the design system of somebody else:
 * `createApp({ themes: [copyTheme(shopTheme, { colors: { accent: "teal" } })] })`. The names and the ThemeScope stay the same.
 */
export const copyTheme = <T extends AppTheme<any>>(
  theme: T, changes: (T extends AppTheme<infer X> ? X : never) & { page?: ThemeData["page"]; moreContrast?: T extends AppTheme<infer X> ? X : never },
): T => {
  const before = themeDataOf(theme);
  if (!before) throw new Error("copyTheme() needs a theme from defineTheme().");
  return rememberTheme({ ...theme }, finish(changed(before, changes as unknown as AnyDefinition)));
};
