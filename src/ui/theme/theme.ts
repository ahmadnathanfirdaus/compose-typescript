import { defineTheme, mix, type TextStyle } from "../../framework.ts";
import { asInverseText, asText, edgeOf, readableOn, strongTintOf, tintOf } from "./color-from-accent.ts";
import { forOldBrowsers } from "./old-browsers.ts";
import { changesFromOldOptions } from "./read-old-options.ts";

const heading = { font: "heading", weight: 750 } as const;

/**
 * For raised(). A key moves away from the pointer when it goes down, and a press that ends outside is no click. So the area that
 * reacts stays where the key and its side are at rest. It lies behind the content, and `translate` makes the key its frame.
 */
const KEY_MOVED = "(var(--key-up) - var(--key-height)) * var(--ui-motion-travel)";
const KEY_CSS = `[data-k-key]::before{content:"";position:absolute;z-index:-1;inset:calc(${KEY_MOVED}) 0 calc(var(--key-height) * -1 - ${KEY_MOVED})}`;

/**
 * Compose UI as a theme. Every name is a CSS variable, such as --ui-colors-primary. A page adds them, together with its
 * background and text color, as soon as something uses one of them, so nobody has to switch it on.
 */
const defined = defineTheme({
  name: "ui",
  colors: {
    background: { light: "#e6e8ea", dark: "#1a1c1f" },
    /** Plates: cards, bars, and lists. They lie flat on the page. */
    surface: { light: "#f5f6f7", dark: "#24272b" },
    /** What lies above the page for a while: menus, dialogs, and sheets. */
    surfaceRaised: { light: "#fff", dark: "#2e3237" },
    /** A quiet area on a plate, such as the head of a table. */
    surfaceVariant: { light: "#dfe2e5", dark: "#32373d" },
    onSurface: { light: "#1b1d20", dark: "#eceef0" },
    muted: { light: "#555b63", dark: "#a7aeb7" },
    /** Lines between things. In dark mode light enough to be seen in menus and dialogs, which are the lightest surface. */
    outline: { light: "#cbd0d5", dark: "#40464d" },
    primary: { light: "#ff7a1a", dark: "#ff8a36" },
    // An app often sets only the color above, so everything that goes with it is made from it, for any color.
    onPrimary: (t) => readableOn(t.colors.primary),
    /** The edge below a key of that color. */
    primaryEdge: (t) => edgeOf(t.colors.primary),
    /** The accent as text or as a line. Dark enough on every surface, which `primary` often is not. */
    primaryText: (t) => asText(t.colors.primary),
    /** A chosen row or item. */
    selected: (t) => tintOf(t.colors.primary),
    secondary: { light: "#1b1d20", dark: "#eceef0" },
    onSecondary: { light: "#fff", dark: "#1a1c1f" },
    /** Keys that are not the main one. */
    key: { light: "#fff", dark: "#3a3f45" },
    keyEdge: { light: "#a9b0b7", dark: "#0c0d0f" },
    /** What takes something in: fields and checkboxes. */
    well: { light: "#fff", dark: "#141618" },
    /** The sunken place of keys that belong together, such as tabs. */
    tray: { light: "#d9dde1", dark: "#141618" },
    /** The track of a switch or a slider where it is off. */
    off: { light: "#b9bfc5", dark: "#4a5057" },
    /** The key on a track: of a switch and a slider. As light as the text on dark pages, so it stands out from any track. */
    thumb: { light: (t) => t.colors.well, dark: (t) => t.colors.onSurface },
    /** The edge of what can be used: fields and checkboxes. Stands out from the page (3:1), unlike a line between things. */
    controlOutline: { light: "#757c84", dark: "#868e97" },
    error: { light: "#b01c1c", dark: "#ff9f95" },
    success: { light: "#14613a", dark: "#83dba9" },
    warning: { light: "#7a4a00", dark: "#f1c069" },
    /** The tint of what is on, such as a toggle button. */
    primaryContainer: (t) => strongTintOf(t.colors.primary),
    onPrimaryContainer: (t) => mix(t.colors.primaryText, 55, t.colors.onSurface),
    secondaryContainer: (t) => mix(t.colors.secondary, 12, t.colors.surface),
    onSecondaryContainer: (t) => t.colors.onSurface,
    onError: (t) => readableOn(t.colors.error),
    errorContainer: (t) => strongTintOf(t.colors.error),
    onErrorContainer: (t) => mix(t.colors.error, 70, t.colors.onSurface),
    onSuccess: (t) => readableOn(t.colors.success),
    successContainer: (t) => strongTintOf(t.colors.success),
    onSuccessContainer: (t) => mix(t.colors.success, 70, t.colors.onSurface),
    onWarning: (t) => readableOn(t.colors.warning),
    warningContainer: (t) => strongTintOf(t.colors.warning),
    onWarningContainer: (t) => mix(t.colors.warning, 70, t.colors.onSurface),
    surfaceContainer: (t) => mix(t.colors.onSurface, 4, t.colors.surface),
    surfaceContainerHigh: (t) => mix(t.colors.onSurface, 8, t.colors.surface),
    outlineVariant: (t) => mix(t.colors.outline, 55, t.colors.surface),
    inverseSurface: (t) => t.colors.onSurface,
    onInverseSurface: (t) => t.colors.surface,
    /** The accent as text on `inverseSurface`, which is dark on light pages. */
    inversePrimary: (t) => asInverseText(t.colors.primary),
    scrim: "rgb(0 0 0 / 0.5)",
  },
  fonts: { body: "system-ui,sans-serif", heading: (t) => t.fonts.body },
  text: {
    /** Whatever brings no style of its own. */
    page: { font: "body", line: 1.5 },
    displayLarge: { ...heading, size: "clamp(2.25rem, 6vw, 3.5rem)", line: 1.1, spacing: "-0.02em" },
    displayMedium: { ...heading, size: "clamp(2rem, 5vw, 2.75rem)", line: 1.15, spacing: "-0.015em" },
    displaySmall: { ...heading, size: "clamp(1.75rem, 4vw, 2.25rem)", line: 1.2, spacing: "-0.01em" },
    headline: { ...heading, size: "1.75rem", line: 1.25, spacing: "-0.015em" },
    headlineSmall: { ...heading, size: "1.5rem", line: 1.3, spacing: "-0.015em" },
    title: { ...heading, size: "1.25rem", line: 1.35, spacing: "-0.01em" },
    titleSmall: { ...heading, size: "1rem", weight: 650, line: 1.4 },
    bodyLarge: { size: "1.125rem", line: 1.6 },
    body: { size: "1rem", line: 1.6 },
    bodySmall: { size: "0.875rem", line: 1.5 },
    /** The words on keys. */
    labelLarge: { size: "1rem", weight: 600, line: 1.4 },
    label: { size: "0.875rem", weight: 600, line: 1.4 },
    labelSmall: { size: "0.8125rem", weight: 600, line: 1.35 },
  },
  space: { extraSmall: 4, small: 8, medium: 12, large: 16, extraLarge: 24 },
  /** Small parts, keys and fields, plates, dialogs, and sheets. */
  corners: { extraSmall: 6, small: 9, medium: 14, large: 18, extraLarge: 24 },
  groups: {
    sizes: {
      /** Heights of what is pressed: normal, small, and large. */
      control: 44, small: 34, large: 56,
      /** How far a key of that size stands out. */
      edge: 3, edgeSmall: 2, edgeLarge: 4,
      /** For rows that touch each other, such as those of a list or a menu. On touch screens never below 44px. */
      row: (t) => `max(${t.sizes.control}, ${t.sizes.touch})`,
      /** The least height for fingers. 0 where people have a mouse. */
      touch: 0,
    },
  },
  shadows: {
    /** Inside something sunken. */
    well: "inset 0 2px 3px light-dark(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.5))",
    /** From just above the page to far above it, for what is neither a key nor a plate. */
    level1: "0 1px 2px light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.5))",
    level2: "0 2px 6px light-dark(rgb(0 0 0 / 0.16), rgb(0 0 0 / 0.5))",
    level3: "0 4px 12px light-dark(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.55))",
    level4: "0 14px 28px light-dark(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.5))",
    level5: "0 18px 40px light-dark(rgb(0 0 0 / 0.24), rgb(0 0 0 / 0.6))",
  },
  motion: {
    /** A key on its way down, and everything else on its way. */
    press: 60, fast: 140, medium: 180, slow: 300,
    /** 0 for people who asked for less motion: then nothing moves, and colors change at once. */
    travel: "1",
    standard: "cubic-bezier(0.2, 0, 0, 1)", emphasized: "cubic-bezier(0.05, 0.7, 0.1, 1)",
  },
  page: { background: "background", color: "onSurface", text: "page", ring: "onSurface", placeholder: "muted", link: "primaryText", bars: "surface" },
  ownsPage: true,
  // Quiet text gets closer to normal text, and every line can be seen.
  moreContrast: {
    colors: {
      muted: (t) => mix(t.colors.muted, 35, t.colors.onSurface), primaryText: (t) => mix(t.colors.primaryText, 45, t.colors.onSurface),
      outline: (t) => t.colors.muted, outlineVariant: (t) => t.colors.muted, controlOutline: (t) => t.colors.onSurface, keyEdge: (t) => t.colors.muted,
    },
  },
  css: [
    `@media (prefers-reduced-motion:reduce){:root{--ui-motion-travel:0;${["press", "fast", "medium", "slow"].map((name) => `--ui-motion-${name}:0ms`).join(";")}}}`,
    "@media (pointer:coarse){:root{--ui-sizes-touch:44px}}",
    ...forOldBrowsers(),
    KEY_CSS,
    // The looks of what the framework itself shows for a moment.
    "dialog::backdrop{background:rgb(0 0 0/.5)}",
    "[data-k-guest]{border:2px dashed var(--ui-colors-primary);border-radius:var(--ui-corners-small);background:var(--ui-colors-primaryContainer)}",
    "[data-k-held=keyboard]{box-shadow:var(--ui-shadows-level4)}[data-k-handle],[data-k-drag-preview=copy]{border-radius:var(--ui-corners-small)}",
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

/** Heights of buttons, fields, rows, and the edges below keys. They follow `density`. */
export const Sizes = theme.sizes;

/** Shadows for shadow(), from just above the page to far above it. */
export const Elevation = theme.shadows;
/** Height above the page, 0 to 5, or a CSS shadow of your own. */
export type Elevation = 0 | 1 | 2 | 3 | 4 | 5 | (string & {});

/** Internal: Compose UI as it is, and its ThemeScope. See compose-ui-theme.ts. */
export const uiTheme = theme;
export const UiThemeScope = defined.ThemeScope;
