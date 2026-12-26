import { defineTheme, mix, type TextStyle } from "../../framework.ts";
import { SHADOWS, type Elevation } from "./shadows.ts";

/** Internal: dark text on something light, in both color modes. */
export const INK = "rgb(0 0 0/.87)";
const black = (alpha: string): string => `rgb(0 0 0/${alpha})`;
const white = (alpha: string): string => `rgb(255 255 255/${alpha})`;

const body = { font: "body", weight: (t: { weights: { regular: string } }) => t.weights.regular } as const;
const medium = { font: "body", weight: (t: { weights: { medium: string } }) => t.weights.medium } as const;
const heading = { font: "heading", weight: (t: { weights: { regular: string } }) => t.weights.regular } as const;
const light = { font: "heading", weight: (t: { weights: { light: string } }) => t.weights.light } as const;
const DURATIONS = { shortest: 150, shorter: 200, short: 250, standard: 300, complex: 375, enteringScreen: 225, leavingScreen: 195 };

/**
 * Compose Material as a theme. Every name is a CSS variable, such as --material-colors-primary. A page adds them, together with its
 * background and text color, as soon as something uses one of them, so nobody has to switch it on. The values are the default ones
 * of Material UI, see NOTICE.
 */
const defined = defineTheme({
  name: "material",
  colors: {
    primary: { light: "#1976d2", dark: "#90caf9" }, primaryLight: { light: "#42a5f5", dark: "#e3f2fd" }, primaryDark: { light: "#1565c0", dark: "#42a5f5" },
    primaryContrastText: { light: "#fff", dark: INK },
    /** The color as text, an icon, or a line on the page. The same one, until an app gives a color that cannot be read there. */
    primaryText: (t) => t.colors.primary,
    secondary: { light: "#9c27b0", dark: "#ce93d8" }, secondaryLight: { light: "#ba68c8", dark: "#f3e5f5" }, secondaryDark: { light: "#7b1fa2", dark: "#ab47bc" },
    secondaryContrastText: { light: "#fff", dark: INK }, secondaryText: (t) => t.colors.secondary,
    error: { light: "#d32f2f", dark: "#f44336" }, errorLight: { light: "#ef5350", dark: "#e57373" }, errorDark: { light: "#c62828", dark: "#d32f2f" },
    errorContrastText: "#fff", errorText: (t) => t.colors.error,
    warning: { light: "#ed6c02", dark: "#ffa726" }, warningLight: { light: "#ff9800", dark: "#ffb74d" }, warningDark: { light: "#e65100", dark: "#f57c00" },
    warningContrastText: { light: "#fff", dark: INK }, warningText: (t) => t.colors.warning,
    info: { light: "#0288d1", dark: "#29b6f6" }, infoLight: { light: "#03a9f4", dark: "#4fc3f7" }, infoDark: { light: "#01579b", dark: "#0288d1" },
    infoContrastText: { light: "#fff", dark: INK }, infoText: (t) => t.colors.info,
    success: { light: "#2e7d32", dark: "#66bb6a" }, successLight: { light: "#4caf50", dark: "#81c784" }, successDark: { light: "#1b5e20", dark: "#388e3c" },
    successContrastText: { light: "#fff", dark: INK }, successText: (t) => t.colors.success,
    grey50: "#fafafa", grey100: "#f5f5f5", grey200: "#eee", grey300: "#e0e0e0", grey400: "#bdbdbd",
    grey500: "#9e9e9e", grey600: "#757575", grey700: "#616161", grey800: "#424242", grey900: "#212121",
    textPrimary: { light: INK, dark: "#fff" }, textSecondary: { light: black(".6"), dark: white(".7") }, textDisabled: { light: black(".38"), dark: white(".5") },
    divider: { light: black(".12"), dark: white(".12") },
    backgroundDefault: { light: "#fff", dark: "#121212" }, backgroundPaper: { light: "#fff", dark: "#121212" },
    /** Icons that can be pressed. */
    actionActive: { light: black(".54"), dark: "#fff" },
    actionHover: { light: black(".04"), dark: white(".08") }, actionSelected: { light: black(".08"), dark: white(".16") }, actionFocus: { light: black(".12"), dark: white(".12") },
    actionDisabled: { light: black(".26"), dark: white(".3") }, actionDisabledBackground: { light: black(".12"), dark: white(".12") },
    /** The stars of a Rating. */
    rating: "#faaf00",
  },
  fonts: {
    /** By name only: the file comes from the app, see materialTheme(). */
    body: 'Roboto,Helvetica,Arial,sans-serif', heading: (t) => t.fonts.body,
  },
  text: {
    h1: { ...light, size: "6rem", line: 1.167, spacing: "-0.01562em" },
    h2: { ...light, size: "3.75rem", line: 1.2, spacing: "-0.00833em" },
    h3: { ...heading, size: "3rem", line: 1.167, spacing: "0em" },
    h4: { ...heading, size: "2.125rem", line: 1.235, spacing: "0.00735em" },
    h5: { ...heading, size: "1.5rem", line: 1.334, spacing: "0em" },
    h6: { ...heading, weight: (t) => t.weights.medium, size: "1.25rem", line: 1.6, spacing: "0.0075em" },
    subtitle1: { ...body, size: "1rem", line: 1.75, spacing: "0.00938em" },
    subtitle2: { ...medium, size: "0.875rem", line: 1.57, spacing: "0.00714em" },
    body1: { ...body, size: "1rem", line: 1.5, spacing: "0.00938em" },
    body2: { ...body, size: "0.875rem", line: 1.43, spacing: "0.01071em" },
    button: { ...medium, size: "0.875rem", line: 1.75, spacing: "0.02857em" },
    caption: { ...body, size: "0.75rem", line: 1.66, spacing: "0.03333em" },
    overline: { ...body, size: "0.75rem", line: 2.66, spacing: "0.08333em" },
  },
  /** One step. Use it through spacing(). */
  space: { unit: 8 },
  corners: { borderRadius: 4 },
  shadows: SHADOWS,
  /** 0 for people who asked for less motion. */
  motion: {
    ...DURATIONS, easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)", easeOut: "cubic-bezier(0, 0, 0.2, 1)", easeIn: "cubic-bezier(0.4, 0, 1, 1)", sharp: "cubic-bezier(0.4, 0, 0.6, 1)",
  },
  groups: {
    weights: { light: "300", regular: "400", medium: "500", bold: "700" },
    /** Capital letters on buttons and small headings. "none" for words as they are written. */
    textTransform: { button: "uppercase", overline: "uppercase" },
    /** What lies above the page but not in the top layer. Dialogs, menus, and tooltips are in the top layer, where the last one opened is in front. */
    zIndex: { mobileStepper: "1000", fab: "1050", speedDial: "1050", appBar: "1100", drawer: "1200" },
    /** The widths of Container. Those at which a page changes are an option of createApp(), see materialBreakpoints. */
    widths: { xs: 444, sm: 600, md: 900, lg: 1200, xl: 1536 },
    /** One step of density: how much lower a component gets. Use it through dense(). 0 for fingers, whatever the app says. */
    sizes: { denseStep: 0, forMouse: "4px" },
  },
  page: { background: "backgroundDefault", color: "textPrimary", text: "body1", ring: "primaryText", link: "primaryText" },
  ownsPage: true,
  moreContrast: {
    colors: {
      textSecondary: { light: black(".77"), dark: white(".87") }, textDisabled: (t) => t.colors.textSecondary,
      divider: (t) => t.colors.textSecondary, actionActive: (t) => t.colors.textPrimary, actionDisabled: (t) => t.colors.textSecondary,
      primaryText: (t) => mix(t.colors.primaryText, 45, t.colors.textPrimary), secondaryText: (t) => mix(t.colors.secondaryText, 45, t.colors.textPrimary),
      errorText: (t) => mix(t.colors.errorText, 45, t.colors.textPrimary), warningText: (t) => mix(t.colors.warningText, 45, t.colors.textPrimary),
      infoText: (t) => mix(t.colors.infoText, 45, t.colors.textPrimary), successText: (t) => mix(t.colors.successText, 45, t.colors.textPrimary),
    },
  },
  css: [
    `@media (prefers-reduced-motion:reduce){:root{${Object.keys(DURATIONS).map((name) => `--material-motion-${name}:0ms`).join(";")}}}`,
    "@media (pointer:coarse){:root{--material-sizes-forMouse:0px}}",
    "dialog::backdrop{background:rgb(0 0 0/.5)}",
  ],
});
const { theme } = defined;

/** Internal: for components that use no name of the theme but need its font and color, such as CssBaseline. All others bring the theme along by themselves. */
export const useMaterialTheme = defined.useTheme;
/** Internal: Compose Material as it is, and its ThemeScope. See material-theme.ts. */
export const baseTheme = theme;
export const MaterialThemeScope = defined.ThemeScope;

/** Colors for Modifier.background(), color(), and everything else that takes a CSS color. */
export const Colors = theme.colors;
/** Text styles, for `textStyle` of components and for ProvideTextStyle(). Typography has them as `variant`. */
export const TextStyles = theme.text satisfies Record<string, TextStyle>;
/** The corner of nearly everything: `Shape.borderRadius`. */
export const Shape = theme.corners;
/** Shadows for Modifier.shadow(), from 0 to 24. In dark mode Paper gets lighter with its height too. */
export const Shadows: Readonly<Record<Elevation, string>> = theme.shadows;
/** Durations and easings. For Modifier.transition() there is createTransition(). */
export const Transitions = theme.motion;
/** The order of what lies above the page: app bars, floating buttons, and drawers that are part of it. */
export const ZIndex = theme.zIndex;
export const FontWeights = theme.weights;
export const TextTransforms = theme.textTransform;
export const Widths = theme.widths;

/** `spacing(2)` is 16px: a step is 8px, unless the theme says something else. */
export const spacing = (steps: number): string => `calc(${theme.space.unit} * ${steps})`;

/** Internal: a distance above and below that gets smaller with the density. `steps` is how many times 4px the whole component gets lower. */
export const dense = (distance: number, steps = 1): string => `calc(${distance}px - ${theme.sizes.denseStep} * ${steps / 2})`;
/** Internal: the same for a height. */
export const denseHeight = (height: number, steps = 1): string => `calc(${height}px - ${theme.sizes.denseStep} * ${steps})`;

type Name<T> = T | readonly T[];
export type Duration = keyof typeof DURATIONS;
export type EasingName = Exclude<keyof typeof theme.motion, Duration>;
/** For Modifier.transition(): `createTransition(["background-color", "color"], { duration: "short" })`. */
export const createTransition = (properties: Name<string>, { duration = "standard", easing = "easeInOut", delay }: { duration?: Duration; easing?: EasingName; delay?: string } = {}): string =>
  [properties].flat().map((property) => `${property} ${theme.motion[duration]} ${theme.motion[easing]}${delay ? ` ${delay}` : ""}`).join(", ");

/** What Material UI has as the default. Without it the framework has 640, 768, 1024, and 1280: `createApp({ breakpoints: materialBreakpoints })`. */
export const materialBreakpoints = { sm: 600, md: 900, lg: 1200, xl: 1536 } as const;
