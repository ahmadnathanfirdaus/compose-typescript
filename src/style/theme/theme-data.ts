import { checkedValue } from "../css-value.ts";
import { fallbackName, quoted, type FontFamily } from "./fonts.ts";
import { tokenValue, type TokenValues, type TokenValue } from "./token-value.ts";
import { TEXT_PARTS, type ThemeDefinition } from "./theme-types.ts";

/** Everything known about a theme besides its names. */
export interface ThemeData {
  name: string;
  /** The names, which a copy with other values shares. */
  tokens: AnyTokens;
  values: TokenValues;
  /** As they were given. A copy of a theme adds to them. */
  moreContrast: AnyDefinition[];
  contrastValues: TokenValues;
  families: ReadonlyMap<string, FontFamily>;
  page: { background?: string; color?: string; text?: string; ring?: string; placeholder?: string; link?: string; bars?: string };
  /** What `page` says also counts when the app did not name this theme. */
  ownsPage: boolean;
  /** Rules that come along with the variables. */
  css: readonly string[];
  /** What `page` means, in CSS. */
  look: Record<string, string>;
  /** A file can run again in the dev server, which makes the same names once more. */
  isSame: (other: ThemeData) => boolean;
  /** @deprecated Until 0.3.0. This theme with the values from what createApp() took as `theme` in 0.1. */
  fromOldOptions?: (options: object) => ThemeData;
  /** Its CSS. A function that comes with the theme, so an app without one does not download the code for it. */
  rules: () => string[];
}
/** What a theme is worked out from. */
export type ThemeSource = Omit<ThemeData, "contrastValues" | "rules" | "look" | "isSame" | "fromOldOptions"> & { readOldOptions?: AnyDefinition["readOldOptions"] };
export type AnyTokens = Record<string, Record<string, any>>;

type Make = (tokens: AnyTokens) => string;
type Single = string | number | Make;
type AnyValue = Single | { light: Single; dark: Single };
type Group = Record<string, AnyValue | FontFamily | Record<string, Single>>;
export interface AnyDefinition {
  name?: string;
  page?: ThemeData["page"];
  moreContrast?: AnyDefinition;
  ownsPage?: boolean;
  css?: readonly string[];
  readOldOptions?: ThemeDefinition<string, string, {}, string, string, string, string, {}, any>["readOldOptions"];
  groups?: Record<string, Group>;
  [group: string]: unknown;
}

export const GROUPS = ["colors", "fonts", "text", "space", "corners", "shadows", "motion"] as const;
const isFamily = (value: object): value is FontFamily => "family" in value;

/** Every group that is given, those of one's own too. */
export const groupsOf = (from: AnyDefinition): [string, Group][] =>
  [...GROUPS.map((group): [string, Group | undefined] => [group, from[group] as Group]), ...Object.entries(from.groups ?? {})]
    .filter((entry): entry is [string, Group] => Boolean(entry[1]));

export const variable = (theme: string, group: string, name: string, part?: string): string => `--${theme}-${group}-${name}${part ? `-${part}` : ""}`;

/** "Inter", its stand-in with the same width, and what the device has. */
const familyList = (font: FontFamily): string => {
  const standIn = fallbackName(font);
  return [quoted(font.family), ...(standIn ? [quoted(standIn)] : []), font.fallback ?? "sans-serif"].join(",");
};

/** Works out what the variables hold. */
export const readValues = (theme: string, from: AnyDefinition, tokens: AnyTokens): Map<string, TokenValue> => {
  const values = new Map<string, TokenValue>();
  const single = (name: string, value: Single, unit: string): string =>
    checkedValue(name, typeof value === "function" ? value(tokens) : typeof value === "number" ? `${value}${unit}` : value);

  for (const [group, entries] of groupsOf(from)) {
    const unit = group === "motion" ? "ms" : "px";
    for (const [name, value] of Object.entries(entries)) {
      const at = variable(theme, group, name);
      if (value === undefined) continue;
      if (import.meta.env.DEV && !tokens[group]?.[name]) throw new Error(`The theme "${theme}" has no ${group}.${name}.`);
      if (typeof value !== "object") values.set(at, tokenValue(single(at, value, unit)));
      else if (group === "text") {
        for (const [part, v] of Object.entries(value as Record<string, Single>)) {
          if (v === undefined) continue;
          const text = part === "font" ? tokens.fonts?.[v as string] : single(at, v, part === "weight" || part === "line" ? "" : "px");
          if (!text) throw new Error(`text.${name}: there is no font called "${String(v)}" in this theme.`);
          values.set(variable(theme, group, name, part), tokenValue(text));
        }
      } else if (isFamily(value)) values.set(at, tokenValue(checkedValue(at, familyList(value))));
      else {
        const { light, dark } = value as { light: Single; dark: Single };
        values.set(at, tokenValue(single(at, light, unit), single(at, dark, unit)));
      }
    }
  }
  return values;
};

/** The names, as an object with a CSS variable for each. */
export const readTokens = (theme: string, from: AnyDefinition): AnyTokens => {
  const tokens: AnyTokens = {};
  for (const [group, entries] of groupsOf(from)) {
    if (tokens[group] || (GROUPS as readonly string[]).includes(group) && from[group] !== entries) throw new Error(`groups.${group}: every theme has a group with this name. Take another one.`);
    const variables: Record<string, unknown> = (tokens[group] = {});
    for (const [name, value] of Object.entries(entries)) {
      if (!/^[\w-]+$/.test(name)) throw new Error(`${group}.${name}: names in a theme have letters, digits, "-", and "_".`);
      variables[name] = group !== "text" ? `var(${variable(theme, group, name)})` : Object.fromEntries(
        Object.keys(value as object).map((part) => [TEXT_PARTS[part as keyof typeof TEXT_PARTS], `var(${variable(theme, group, name, part)})`]),
      );
    }
  }
  return tokens;
};

const known = new WeakMap<object, ThemeData>();
const themes = new WeakMap<ThemeData, object>();
export const rememberTheme = <T extends object>(theme: T, data: ThemeData): T => {
  known.set(theme, data);
  themes.set(data, theme);
  return theme;
};
/** The other way round. Undefined for what the options of 0.1 made. */
export const themeOf = (data?: ThemeData): object | undefined => data && themes.get(data);
/** Undefined for anything that was not made with defineTheme(). */
export const themeDataOf = (theme: object): ThemeData | undefined => known.get(theme);
