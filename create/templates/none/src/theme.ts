import { defineTheme, mix } from "compose-typescript";

/**
 * Every name in here is yours. Each value becomes a CSS variable, so a change runs no composable,
 * and `theme.colors.ink` can stand wherever CSS takes a color.
 */
export const { theme, ThemeScope } = defineTheme({
  colors: {
    paper: { light: "#f5f6f8", dark: "#15171c" },
    ink: { light: "#15171c", dark: "#eceef2" },
    accent: "#ff7a1a",
    onAccent: "#15171c",
    // Made from the others, so they are right in dark mode and on every background.
    quiet: (t) => mix(t.colors.ink, 70, t.colors.paper),
    line: (t) => mix(t.colors.ink, 18, t.colors.paper),
  },
  fonts: { text: "system-ui, sans-serif" },
  text: {
    title: { font: "text", size: "clamp(3rem, 13vw, 5.5rem)", weight: 800, line: 0.95, spacing: "-0.045em" },
    number: { font: "text", size: "clamp(5rem, 24vw, 9rem)", weight: 800, line: 0.8, spacing: "-0.05em" },
    body: { font: "text", size: "1.0625rem", weight: 400, line: 1.5 },
    label: { font: "text", size: "0.9375rem", weight: 650, line: 1.3 },
  },
  space: { s: 8, m: 16, l: 24, xl: 48 },
  corners: { control: 4 },
  motion: { quick: 120 },
  page: { background: "paper", color: "ink", text: "body", ring: "ink", link: "ink" },
});
