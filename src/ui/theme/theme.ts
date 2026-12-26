import { copyTheme, defineTheme, mix, type TextStyle } from "../../framework.ts";
import { changesFromOldOptions } from "./read-old-options.ts";

const heading = { font: "heading", weight: 700 } as const;

/**
 * Compose UI as a theme. Every name is a CSS variable, such as --ui-colors-primary. A page adds them, together with its
 * background and text color, as soon as something uses one of them, so nobody has to switch it on.
 */
const defined = defineTheme({
  name: "ui",
  colors: {
    background: { light: "#f6f7f9", dark: "#10151c" },
    surface: { light: "#fff", dark: "#19212b" },
    surfaceVariant: { light: "#eaedf1", dark: "#232d39" },
    onSurface: { light: "#16202c", dark: "#e7ecf2" },
    muted: { light: "#566375", dark: "#a0adbd" },
    outline: { light: "#d3d9e1", dark: "#354150" },
    primary: { light: "#1f5fd0", dark: "#8db5ff" },
    onPrimary: { light: "#fff", dark: "#0a2350" },
    secondary: { light: "#16202c", dark: "#e7ecf2" },
    onSecondary: { light: "#fff", dark: "#10151c" },
    error: { light: "#b3261e", dark: "#ffb4ab" },
    success: { light: "#1b7a43", dark: "#7fd6a0" },
    // These follow the ones above, so a theme that only sets a primary color still gets matching containers.
    primaryContainer: (t) => mix(t.colors.primary, 14, t.colors.surface),
    onPrimaryContainer: (t) => mix(t.colors.primary, 65, t.colors.onSurface),
    secondaryContainer: (t) => mix(t.colors.secondary, 12, t.colors.surface),
    onSecondaryContainer: (t) => t.colors.onSurface,
    onError: (t) => t.colors.surface,
    errorContainer: (t) => mix(t.colors.error, 14, t.colors.surface),
    onErrorContainer: (t) => mix(t.colors.error, 65, t.colors.onSurface),
    onSuccess: (t) => t.colors.surface,
    successContainer: (t) => mix(t.colors.success, 14, t.colors.surface),
    onSuccessContainer: (t) => mix(t.colors.success, 65, t.colors.onSurface),
    /** Raised areas: menus, sheets, and dialogs. */
    surfaceContainer: (t) => mix(t.colors.onSurface, 4, t.colors.surface),
    surfaceContainerHigh: (t) => mix(t.colors.onSurface, 8, t.colors.surface),
    outlineVariant: (t) => mix(t.colors.outline, 55, t.colors.surface),
    /** The edge of what can be used: fields and switches. Stands out from the page (3:1), unlike a line between things. */
    controlOutline: (t) => mix(t.colors.muted, 65, t.colors.outline),
    inverseSurface: (t) => t.colors.onSurface,
    onInverseSurface: (t) => t.colors.surface,
    scrim: "rgb(0 0 0 / 0.5)",
  },
  fonts: { body: "system-ui,sans-serif", heading: (t) => t.fonts.body },
  text: {
    /** Whatever brings no style of its own. */
    page: { font: "body", line: 1.5 },
    displayLarge: { ...heading, size: "clamp(2.25rem, 6vw, 3.5rem)", line: 1.1, spacing: "-0.02em" },
    displayMedium: { ...heading, size: "clamp(2rem, 5vw, 2.75rem)", line: 1.15, spacing: "-0.015em" },
    displaySmall: { ...heading, size: "clamp(1.75rem, 4vw, 2.25rem)", line: 1.2, spacing: "-0.01em" },
    headline: { ...heading, size: "1.75rem", line: 1.25 },
    headlineSmall: { ...heading, size: "1.5rem", line: 1.3 },
    title: { ...heading, size: "1.25rem", weight: 600, line: 1.4 },
    titleSmall: { ...heading, size: "1rem", weight: 600, line: 1.4 },
    bodyLarge: { size: "1.125rem", line: 1.6 },
    body: { size: "1rem", line: 1.6 },
    bodySmall: { size: "0.875rem", line: 1.5 },
    label: { size: "0.875rem", weight: 500, line: 1.4 },
    labelSmall: { size: "0.75rem", weight: 500, line: 1.35 },
  },
  space: { extraSmall: 4, small: 8, medium: 12, large: 16, extraLarge: 24 },
  corners: { extraSmall: 4, small: 8, medium: 12, large: 16, extraLarge: 28 },
  shadows: {
    level1: "0 1px 2px light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.5))",
    level2: "0 2px 6px light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.5))",
    level3: "0 4px 12px light-dark(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.55))",
    level4: "0 6px 18px light-dark(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.6))",
    level5: "0 10px 28px light-dark(rgb(0 0 0 / 0.22), rgb(0 0 0 / 0.65))",
  },
  motion: { fast: 150, medium: 250, slow: 400, standard: "cubic-bezier(0.2, 0, 0, 1)", emphasized: "cubic-bezier(0.05, 0.7, 0.1, 1)" },
  page: { background: "background", color: "onSurface", text: "page", ring: "primary", placeholder: "muted", link: "primary", bars: "surface" },
  ownsPage: true,
  // Quiet text gets closer to normal text, and every line can be seen.
  moreContrast: { colors: { muted: (t) => mix(t.colors.muted, 35, t.colors.onSurface), outline: (t) => t.colors.muted, outlineVariant: (t) => t.colors.muted } },
  // The looks of what the framework itself shows for a moment.
  css: [
    "dialog::backdrop{background:rgb(0 0 0/.5)}",
    "[data-k-guest]{border:2px dashed var(--ui-colors-primary);border-radius:var(--ui-corners-small);background:var(--ui-colors-primaryContainer)}",
    "[data-k-held=keyboard]{box-shadow:0 8px 20px rgb(0 0 0/.2)}[data-k-handle],[data-k-drag-preview=copy]{border-radius:var(--ui-corners-small)}",
    "[data-k-drag-preview]{filter:drop-shadow(0 8px 16px rgb(0 0 0/.22))}",
  ],
  readOldOptions: changesFromOldOptions,
});
const { theme } = defined;

/**
 * Internal: for components that use no name of the theme, but get their font and color from the page, such as a plain Text.
 * Everything else brings the theme along by itself.
 */
export const useUiTheme = defined.useTheme;

/** Colors for Modifier.background(), color(), and everything else that takes a CSS color. */
export const Colors = theme.colors;
export type ColorRole = keyof typeof Colors;

const { page: _, ...styles } = theme.text;
/** Text styles, for `style` of Text and for ProvideTextStyle(). */
export const Typography = styles satisfies Record<string, TextStyle>;

/** Corner sizes for borderRadius() and clip(). */
export const Shapes = { none: "0", ...theme.corners, full: "999px" };

/** Durations and easings, e.g. transition(`opacity ${Motion.fast} ${Motion.standard}`). */
export const Motion = theme.motion;

/** Distances for padding() and gaps: 4, 8, 12, 16, and 24px. */
export const Spacing = theme.space;

/** Shadows for shadow(), from just above the page to far above it. */
export const Elevation = theme.shadows;
/** Height above the page, 0 to 5, or a CSS shadow of your own. */
export type Elevation = 0 | 1 | 2 | 3 | 4 | 5 | (string & {});

/**
 * Other values for what is inside, dialogs and menus included: colors, fonts, text, space, corners, shadows, and motion. Anything
 * left out keeps its value. With `mode` a part is light or dark, whatever the page is.
 *
 *   ComposeUiTheme({ mode: "dark", colors: { primary: "gold" } }, () => Hero());
 */
export const ComposeUiTheme = defined.ThemeScope;

/** Compose UI with other values, for the whole app: `createApp({ theme: composeUiTheme({ colors: { primary: "teal" } }) })`. */
export const composeUiTheme = (changes: Parameters<typeof copyTheme<typeof theme>>[1] = {}): typeof theme => copyTheme(theme, changes);
