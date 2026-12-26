import { mix } from "./theme/color-mix.ts";

/**
 * Colors are CSS variables, so switching themes does not trigger recomposition.
 * Their values are set through createApp({ theme }), or for part of a page through MaterialTheme.
 */
const BASE_ROLES = [
  "background", "surface", "surfaceVariant", "onSurface", "muted", "outline",
  "primary", "onPrimary", "secondary", "onSecondary", "error", "success",
] as const;
type BaseRole = (typeof BASE_ROLES)[number];

const c = (role: BaseRole) => `var(--k-${kebab(role)})`;

export const kebab = (s: string): string => s.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** Follow the base roles, so a theme that only sets a primary color still gets matching containers. */
export const DERIVED = {
  primaryContainer: mix(c("primary"), 14, c("surface")),
  onPrimaryContainer: mix(c("primary"), 65, c("onSurface")),
  secondaryContainer: mix(c("secondary"), 12, c("surface")),
  onSecondaryContainer: c("onSurface"),
  onError: c("surface"),
  errorContainer: mix(c("error"), 14, c("surface")),
  onErrorContainer: mix(c("error"), 65, c("onSurface")),
  onSuccess: c("surface"),
  successContainer: mix(c("success"), 14, c("surface")),
  onSuccessContainer: mix(c("success"), 65, c("onSurface")),
  /** Raised areas: menus, sheets, and dialogs. */
  surfaceContainer: mix(c("onSurface"), 4, c("surface")),
  surfaceContainerHigh: mix(c("onSurface"), 8, c("surface")),
  outlineVariant: mix(c("outline"), 55, c("surface")),
  /** The edge of what can be used: fields and switches. Stands out from the page (3:1), unlike a line between things. */
  controlOutline: mix(c("muted"), 65, c("outline")),
  inverseSurface: c("onSurface"),
  onInverseSurface: c("surface"),
  scrim: "rgb(0 0 0 / 0.5)",
} as const;

export type ColorRole = BaseRole | keyof typeof DERIVED;
export type Palette = Record<BaseRole, string> & Partial<Record<keyof typeof DERIVED, string>>;

export const Colors = Object.fromEntries(
  [...BASE_ROLES, ...Object.keys(DERIVED)].map((role) => [role, `var(--k-${kebab(role)})`]),
) as Record<ColorRole, string>;

export interface TextStyle {
  fontFamily?: string;
  fontSize?: string;
  /** A string is a token of a theme, as in theme.text.title. */
  fontWeight?: number | string;
  lineHeight?: number | string;
  letterSpacing?: string;
}

const heading = "var(--k-font-heading)";
export const Typography = {
  displayLarge: { fontFamily: heading, fontSize: "clamp(2.25rem, 6vw, 3.5rem)", fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.02em" },
  displayMedium: { fontFamily: heading, fontSize: "clamp(2rem, 5vw, 2.75rem)", fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.015em" },
  displaySmall: { fontFamily: heading, fontSize: "clamp(1.75rem, 4vw, 2.25rem)", fontWeight: 700, lineHeight: 1.2, letterSpacing: "-0.01em" },
  headline: { fontFamily: heading, fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.25 },
  headlineSmall: { fontFamily: heading, fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.3 },
  title: { fontFamily: heading, fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.4 },
  titleSmall: { fontFamily: heading, fontSize: "1rem", fontWeight: 600, lineHeight: 1.4 },
  bodyLarge: { fontSize: "1.125rem", lineHeight: 1.6 },
  body: { fontSize: "1rem", lineHeight: 1.6 },
  bodySmall: { fontSize: "0.875rem", lineHeight: 1.5 },
  label: { fontSize: "0.875rem", fontWeight: 500, lineHeight: 1.4 },
  labelSmall: { fontSize: "0.75rem", fontWeight: 500, lineHeight: 1.35 },
} satisfies Record<string, TextStyle>;

export const defaultShapes = { extraSmall: "4px", small: "8px", medium: "12px", large: "16px", extraLarge: "28px" };
type Shape = keyof typeof defaultShapes;
/** Corner sizes for borderRadius() and clip(). */
export const Shapes = {
  none: "0",
  ...(Object.fromEntries(Object.keys(defaultShapes).map((s) => [s, `var(--k-shape-${kebab(s)})`])) as Record<Shape, string>),
  full: "999px",
};

export const defaultMotion = {
  fast: "150ms", medium: "250ms", slow: "400ms",
  standard: "cubic-bezier(0.2, 0, 0, 1)", emphasized: "cubic-bezier(0.05, 0.7, 0.1, 1)",
};
type MotionToken = keyof typeof defaultMotion;
/** Durations and easings, e.g. transition(`opacity ${Motion.fast} ${Motion.standard}`). */
export const Motion = Object.fromEntries(
  Object.keys(defaultMotion).map((t) => [t, `var(--k-motion-${t})`]),
) as Record<MotionToken, string>;

export interface Theme {
  light?: Partial<Palette>;
  dark?: Partial<Palette>;
  fontFamily?: string;
  headingFontFamily?: string;
  shapes?: Partial<typeof defaultShapes>;
  motion?: Partial<typeof defaultMotion>;
}

export const defaultLight: Palette = {
  background: "#f6f7f9", surface: "#fff", surfaceVariant: "#eaedf1", onSurface: "#16202c", muted: "#566375",
  outline: "#d3d9e1", primary: "#1f5fd0", onPrimary: "#fff", secondary: "#16202c", onSecondary: "#fff",
  error: "#b3261e", success: "#1b7a43",
};
export const defaultDark: Palette = {
  background: "#10151c", surface: "#19212b", surfaceVariant: "#232d39", onSurface: "#e7ecf2", muted: "#a0adbd",
  outline: "#354150", primary: "#8db5ff", onPrimary: "#0a2350", secondary: "#e7ecf2", onSecondary: "#10151c",
  error: "#ffb4ab", success: "#7fd6a0",
};
