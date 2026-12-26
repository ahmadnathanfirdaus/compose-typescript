import type { AppTheme } from "./define-theme.ts";
import { readValues, themeDataOf, type AnyDefinition } from "./theme-data.ts";
import { writeToken } from "./token-value.ts";

/** One thing to choose, such as `density`, with the values that each choice changes. */
export interface ThemeChoice {
  /** Name of the theme. */
  theme: string;
  name: string;
  options: Readonly<Record<string, () => ReadonlyMap<string, string>>>;
}
const offered = new Map<string, ThemeChoice>();
export const themeChoices = (): ThemeChoice[] => [...offered.values()];

/**
 * For design systems: values that belong together under one name, which the developer panel then offers to try out.
 *
 *   if (import.meta.env.DEV) offerThemeChoice(shopTheme, "density", { compact: { space: { s: 4, m: 8 } }, roomy: { space: { s: 12, m: 24 } } });
 */
export const offerThemeChoice = <T extends AppTheme<any>>(theme: T, name: string, options: Record<string, T extends AppTheme<infer X> ? X : never>): void => {
  const data = themeDataOf(theme);
  if (!data) throw new Error("offerThemeChoice() needs a theme from defineTheme().");
  const read = (changes: unknown) => () =>
    new Map([...readValues(data.name, changes as AnyDefinition, data.tokens)].map(([variable, value]) => [variable, writeToken(value)]));
  offered.set(`${data.name}:${name}`, { theme: data.name, name, options: Object.fromEntries(Object.entries(options).map(([option, changes]) => [option, read(changes)])) });
};
