import { copyTheme, offerThemeChoice, type Content } from "../../framework.ts";
import { keepLooks, provideLooks, type MaterialComponents } from "../look/customize.ts";
import { COLOR_NAMES, type ColorName } from "./color-roles.ts";
import { baseTheme, MaterialThemeScope } from "./theme.ts";
import { contrastTextOn, darkToneOf, lightToneOf, textToneOf } from "./tones.ts";

const DENSITIES = { comfortable: { denseStep: 0 }, compact: { denseStep: `min(4px, ${baseTheme.sizes.forMouse})` } };
// For the developer panel, which knows no design system.
if (import.meta.env.DEV) {
  offerThemeChoice(baseTheme, "density", { comfortable: { groups: { sizes: DENSITIES.comfortable } }, compact: { groups: { sizes: DENSITIES.compact } } });
}

type Tokens = typeof baseTheme;
type AnyColors = Record<string, unknown>;
const TONES = { Light: lightToneOf, Dark: darkToneOf, ContrastText: contrastTextOn, Text: textToneOf };
/** An app often gives only the color itself, so the tones that go with it are made from it, for any color. */
const withTones = (colors: AnyColors): AnyColors => {
  const made = COLOR_NAMES.filter((name) => colors[name] !== undefined)
    .flatMap((name) => Object.entries(TONES).map(([tone, make]) => [`${name}${tone}`, (t: Tokens) => make(t.colors[name])] as const));
  return { ...Object.fromEntries(made), ...Object.fromEntries(Object.entries(colors).filter(([, value]) => value !== undefined)) };
};

/**
 * Browsers from before 2024 cannot make a color out of another one with color(from ...). There, a color is mixed with black or white
 * until white or black text can be read on it.
 */
const forOldBrowsers = (colors: AnyColors): string[] => {
  const given = COLOR_NAMES.filter((name) => colors[name] !== undefined && colors[`${name}ContrastText`] === undefined);
  const css = given.flatMap((name: ColorName) => {
    const value = colors[name] as Value | { light: Value; dark: Value };
    const [light, dark] = typeof value === "object" ? [cssOf(value.light), cssOf(value.dark)] : [cssOf(value), cssOf(value)];
    const inMode = (tone: string, forLight: string, forDark: string) => `--material-colors-${name}${tone}:var(--k-light,${forLight}) var(--k-dark,${forDark})`;
    const part = (color: string, percent: number, other: string) => `color-mix(in srgb,${color} ${percent}%,${other})`;
    return [
      inMode("", part(light, 50, "#000"), part(dark, 50, "#fff")), inMode("Dark", part(light, 40, "#000"), part(dark, 45, "#fff")),
      inMode("ContrastText", "#fff", "#000"), inMode("Text", part(light, 45, "#000"), part(dark, 45, "#fff")),
    ];
  });
  return css.length ? [`@supports not (color:color(from red xyz x y z)){:root,[data-k-mode]{${css.join(";")}}}`] : [];
};
type Value = string | ((tokens: Tokens) => string);
const cssOf = (value: Value): string => (typeof value === "function" ? value(baseTheme) : value);

interface Extras {
  /**
   * "compact" makes buttons, fields, and rows lower, for tables and tools with much on the screen. On touch screens nothing changes.
   * One component alone: `size: "small"`.
   */
  density?: keyof typeof DENSITIES;
  /** What a kind of component looks like, and its options where nobody gives them: `{ button: { variant: "contained", shape: 0 } }`. */
  components?: Partial<MaterialComponents>;
}
const complete = <C extends { colors?: object; groups?: { sizes?: object } }>(density: Extras["density"], changes: C): C => ({
  ...changes, ...(changes.colors && { colors: withTones(changes.colors as AnyColors) }),
  ...(density && { groups: { ...changes.groups, sizes: { ...DENSITIES[density], ...changes.groups?.sizes } } }),
});

type ScopeChanges = Parameters<typeof MaterialThemeScope>[0];
export interface MaterialThemeProps extends ScopeChanges, Extras {}
/**
 * Other values for what is inside, dialogs and menus included: colors, fonts, text, space, corners, shadows, and motion. Anything
 * left out keeps its value. With `mode` a part is light or dark, whatever the page is.
 *
 *   MaterialTheme({ mode: "dark", colors: { primary: "gold" }, components: { button: { shape: 0 } } }, () => Hero());
 *
 * For a whole app, give the same to materialTheme().
 */
export const MaterialTheme = ({ components, density, ...given }: MaterialThemeProps, content: Content): void => {
  const changes = complete(density, given);
  const inside = () => provideLooks(components, content);
  if (Object.keys(changes).length) MaterialThemeScope(changes, inside);
  else inside();
};

type AppChanges = NonNullable<Parameters<typeof copyTheme<Tokens>>[1]>;
export type MaterialThemeChanges = AppChanges & Extras;
/**
 * Compose Material with other values, for the whole app. One color is enough: its lighter and darker tone, and the text on it, follow.
 *
 *   createApp({
 *     theme: materialTheme({ colors: { primary: "teal" }, density: "compact", components: { button: { disableElevation: true } } }),
 *     breakpoints: materialBreakpoints,
 *   });
 *
 * Devices other than Android do not have Roboto and show Helvetica or Arial. The font file comes with `npm install @fontsource-variable/roboto`:
 *
 *   import roboto from "@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2?font";
 *   materialTheme({ fonts: { body: { family: "Roboto", files: [roboto] } } })
 */
export const materialTheme = ({ components, density, ...given }: MaterialThemeChanges = {}): Tokens =>
  keepLooks(copyTheme(baseTheme, { ...complete(density, given), css: forOldBrowsers((given.colors ?? {}) as AnyColors) } as AppChanges), components);
