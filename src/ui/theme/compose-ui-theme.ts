import { copyTheme, offerThemeChoice, type Content } from "../../framework.ts";
import { provideLooks, rememberLooks, type ComponentLooks } from "../look/customize.ts";
import { forOldBrowsers, type Accent } from "./old-browsers.ts";
import { UiThemeScope, uiTheme } from "./theme.ts";

/** Heights of what is pressed, and how far it stands out. */
const DENSITIES = {
  comfortable: { control: 44, small: 34, large: 56, edge: 3, edgeSmall: 2, edgeLarge: 4 },
  compact: { control: 34, small: 28, large: 44, edge: 2, edgeSmall: 2, edgeLarge: 3 },
};
// For the developer panel, which knows no design system.
if (import.meta.env.DEV) {
  offerThemeChoice(uiTheme, "density", { comfortable: { groups: { sizes: DENSITIES.comfortable } }, compact: { groups: { sizes: DENSITIES.compact } } });
}
interface Extras {
  /** "compact" for tables and tools with much on the screen. On touch screens everything keeps an area of 44px. */
  density?: keyof typeof DENSITIES;
  /** One look for a kind of component, such as `{ button: { shape: Shapes.none } }`. What a component is given itself wins. */
  components?: Partial<ComponentLooks>;
}

const withDensity = <C extends { groups?: { sizes?: object } }>(density: Extras["density"], changes: C): C =>
  density ? { ...changes, groups: { ...changes.groups, sizes: { ...DENSITIES[density], ...changes.groups?.sizes } } } : changes;

type ScopeChanges = Parameters<typeof UiThemeScope>[0];
export interface ComposeUiThemeProps extends ScopeChanges, Extras {}
/**
 * Other values for what is inside, dialogs and menus included: colors, fonts, text, space, corners, shadows, and motion. Anything
 * left out keeps its value. With `mode` a part is light or dark, whatever the page is.
 *
 *   ComposeUiTheme({ mode: "dark", colors: { primary: "gold" }, components: { button: { shape: 0 } } }, () => Hero());
 *
 * For a whole app, give the same to composeUiTheme().
 */
export const ComposeUiTheme = ({ components, density, ...given }: ComposeUiThemeProps, content: Content): void => {
  const changes = withDensity(density, given);
  const inside = components ? () => provideLooks(components, content) : content;
  if (Object.keys(changes).length) UiThemeScope(changes, inside);
  else inside();
};

type AppChanges = NonNullable<Parameters<typeof copyTheme<typeof uiTheme>>[1]>;
export type ComposeUiChanges = AppChanges & Extras;

type Value = string | ((tokens: typeof uiTheme) => string);
const cssOf = (value: Value): string => (typeof value === "function" ? value(uiTheme) : value);
const accentOf = (colors: AppChanges["colors"] = {}): Accent => {
  const primary = colors.primary as Value | { light: Value; dark: Value } | undefined;
  const given = Object.keys(colors);
  if (primary === undefined) return { given };
  const [light, dark] = typeof primary === "object" ? [primary.light, primary.dark] : [primary, primary];
  return { primary: [cssOf(light), cssOf(dark)], given };
};

/**
 * Compose UI with other values, for the whole app:
 * `createApp({ theme: composeUiTheme({ colors: { primary: "teal" }, density: "compact" }) })`.
 */
export const composeUiTheme = ({ components, density, ...given }: ComposeUiChanges = {}): typeof uiTheme => {
  const css = given.colors?.primary === undefined ? [] : forOldBrowsers(accentOf(given.colors));
  const theme = copyTheme(uiTheme, { ...withDensity(density, given), css } as AppChanges);
  if (components) rememberLooks(theme, components);
  return theme;
};
