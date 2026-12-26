import { mix } from "../../framework.ts";
import type { ComposeUiThemeProps } from "./compose-ui-theme.ts";

const heading = { font: "heading", weight: 700, spacing: "normal" } as const;

/**
 * The look of 0.1 as far as values can say it: blue, softer corners, and no keys. What Relief changed in the drawing of a component
 * stays. For an app, `createApp({ theme: composeUiTheme(classicLook) })`, or for a part, `ComposeUiTheme(classicLook, content)`.
 */
export const classicLook = {
  colors: {
    background: { light: "#f6f7f9", dark: "#10151c" }, surface: { light: "#fff", dark: "#19212b" }, surfaceRaised: { light: "#fff", dark: "#19212b" },
    surfaceVariant: { light: "#eaedf1", dark: "#232d39" }, onSurface: { light: "#16202c", dark: "#e7ecf2" }, muted: { light: "#566375", dark: "#a0adbd" },
    outline: { light: "#d3d9e1", dark: "#354150" }, primary: { light: "#1f5fd0", dark: "#8db5ff" }, onPrimary: { light: "#fff", dark: "#0a2350" },
    primaryText: (t) => t.colors.primary, selected: (t) => t.colors.primaryContainer,
    secondary: { light: "#16202c", dark: "#e7ecf2" }, onSecondary: { light: "#fff", dark: "#10151c" },
    key: (t) => t.colors.surface, keyEdge: (t) => t.colors.outline, well: (t) => t.colors.surface, tray: (t) => t.colors.surfaceVariant,
    off: (t) => t.colors.outline, controlOutline: (t) => mix(t.colors.muted, 65, t.colors.outline),
    error: { light: "#b3261e", dark: "#ffb4ab" }, success: { light: "#1b7a43", dark: "#7fd6a0" },
    primaryContainer: (t) => mix(t.colors.primary, 14, t.colors.surface),
    onPrimaryContainer: (t) => mix(t.colors.primary, 65, t.colors.onSurface),
    onError: (t) => t.colors.surface, onSuccess: (t) => t.colors.surface,
    errorContainer: (t) => mix(t.colors.error, 14, t.colors.surface),
    onErrorContainer: (t) => mix(t.colors.error, 65, t.colors.onSurface),
    successContainer: (t) => mix(t.colors.success, 14, t.colors.surface),
    onSuccessContainer: (t) => mix(t.colors.success, 65, t.colors.onSurface),
  },
  text: {
    displayLarge: { weight: 700 }, displayMedium: { weight: 700 }, displaySmall: { weight: 700 },
    headline: heading, headlineSmall: heading, title: { ...heading, weight: 600, line: 1.4 }, titleSmall: { weight: 600 },
    label: { weight: 500 }, labelSmall: { size: "0.75rem", weight: 500 },
  },
  corners: { extraSmall: 4, small: 8, medium: 12, large: 16, extraLarge: 28 },
  shadows: {
    well: "0 0 transparent",
    level4: "0 6px 18px light-dark(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.6))", level5: "0 10px 28px light-dark(rgb(0 0 0 / 0.22), rgb(0 0 0 / 0.65))",
  },
  motion: { fast: 150, medium: 250, slow: 400 },
  groups: { sizes: { edge: 0, edgeSmall: 0, edgeLarge: 0 } },
} satisfies ComposeUiThemeProps;
