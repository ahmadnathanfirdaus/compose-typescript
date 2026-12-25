import type { TextStyle, Theme } from "compose-typescript";

/**
 * Text to read is set in a serif, because these pages are read more than they are looked at; everything that is
 * operated is set in the font of the system. There is one accent, and it always means "composable or link".
 */
export const theme: Theme = {
  light: {
    background: "#fbfcfb", surface: "#ffffff", surfaceVariant: "#edf2ef", onSurface: "#18211d", muted: "#55625c", outline: "#cdd7d1",
    primary: "#0b6b4a", onPrimary: "#ffffff", secondary: "#18211d", onSecondary: "#ffffff", error: "#b3261e", success: "#1b7a43",
  },
  dark: {
    background: "#101513", surface: "#171e1b", surfaceVariant: "#222b27", onSurface: "#e3eae6", muted: "#a0b1a8", outline: "#39463f",
    primary: "#74d3a8", onPrimary: "#06271a", secondary: "#e3eae6", onSecondary: "#101513", error: "#ffb4ab", success: "#7fd6a0",
  },
};

/** Charter comes with Apple devices, Sitka with Windows, and Noto Serif with Android. */
const SERIF = "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, 'Noto Serif', serif";
export const MONO = "ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, Consolas, 'Roboto Mono', monospace";

export const Type = {
  display: { fontFamily: SERIF, fontSize: "clamp(2.25rem, 5.5vw, 3.5rem)", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em" },
  page: { fontFamily: SERIF, fontSize: "clamp(2rem, 4.5vw, 2.625rem)", fontWeight: 700, lineHeight: 1.12, letterSpacing: "-0.015em" },
  section: { fontFamily: SERIF, fontSize: "1.625rem", fontWeight: 700, lineHeight: 1.25, letterSpacing: "-0.005em" },
  part: { fontFamily: SERIF, fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.35 },
  lead: { fontFamily: SERIF, fontSize: "1.25rem", lineHeight: 1.55 },
  body: { fontFamily: SERIF, fontSize: "1.0625rem", lineHeight: 1.65 },
  code: { fontFamily: MONO, fontSize: "0.8125rem", lineHeight: 1.65 },
  ui: { fontSize: "0.9375rem", lineHeight: 1.45 },
  small: { fontSize: "0.8125rem", lineHeight: 1.45 },
} satisfies Record<string, TextStyle>;

/** Widths in rem, so they grow with the text size that someone chose. */
export const Width = {
  /** About 70 characters of body text. */
  measure: "35.5rem",
  /** Code and examples may be wider than the text around them. */
  figure: "47.5rem",
  side: "16.5rem",
  home: "76rem",
  outline: "15rem",
} as const;

/** Every pair has a contrast of at least 4.5:1 on `background`; tests/theme.test.ts measures that. */
export const CODE_COLORS = {
  background: { light: "#f2f6f4", dark: "#151b18" },
  text: { light: "#18211d", dark: "#dbe4df" },
  composable: { light: "#0b6b4a", dark: "#74d3a8" },
  string: { light: "#8a4310", dark: "#e5b284" },
  number: { light: "#8a4310", dark: "#e5b284" },
  keyword: { light: "#2c5a88", dark: "#9dc1e8" },
  comment: { light: "#55625c", dark: "#a0b1a8" },
} as const;
export const codeColor = (name: keyof typeof CODE_COLORS): string => `light-dark(${CODE_COLORS[name].light}, ${CODE_COLORS[name].dark})`;
