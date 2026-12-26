import { byMode, MODE_ATTRIBUTE } from "./modes.ts";

/** What a CSS variable of a theme holds: one value, or one for light and one for dark. */
export interface TokenValue {
  css: string | readonly [light: string, dark: string];
  /** Variables it is made from. When one of them changes for part of a page, it has to be written there again. */
  uses: readonly string[];
}

const usesOf = (css: string): string[] => [...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);

export const tokenValue = (light: string, dark = light): TokenValue =>
  light === dark ? { css: light, uses: usesOf(light) } : { css: [light, dark], uses: usesOf(light + dark) };

/** light-dark() stays open until a color is used, so it follows the mode of the part that uses it. */
export const writeToken = ({ css }: TokenValue): string => (typeof css === "string" ? css : `light-dark(${css[0]},${css[1]})`);

export type TokenValues = ReadonlyMap<string, TokenValue>;

/** Everything that is made from one of `changed`, also through another one. */
export const followersOf = (changed: Iterable<string>, all: TokenValues): Set<string> => {
  const known = new Set(changed);
  const followers = new Set<string>();
  for (let found = true; found;) {
    found = false;
    for (const [name, { uses }] of all) {
      if (known.has(name) || !uses.some((use) => known.has(use))) continue;
      known.add(name);
      followers.add(name);
      found = true;
    }
  }
  return followers;
};

const write = (values: Iterable<[string, TokenValue]>, text: (value: TokenValue) => string): string =>
  [...values].map(([name, value]) => `${name}:${text(value)}`).join(";");

/** Browsers from before 2024 do not know light-dark(). They get the values once more, with the two switches. */
const withSwitches = ({ css }: TokenValue): string => (typeof css === "string" ? css : byMode(css[0], css[1]));

/** Rules that give the page these values. */
export const tokenRules = (values: TokenValues): string => {
  const pairs = [...values].filter(([, { css }]) => typeof css !== "string");
  if (!pairs.length) return `:root{${write(values, writeToken)}}`;
  const followers = followersOf(pairs.map(([name]) => name), values);
  const inBothModes = [...pairs, ...[...followers].map((name): [string, TokenValue] => [name, values.get(name)!])];
  return `:root{${write(values, writeToken)}}` +
    `@supports not (color:light-dark(#000,#fff)){:root,[${MODE_ATTRIBUTE}]{${write(inBothModes, withSwitches)}}}`;
};
