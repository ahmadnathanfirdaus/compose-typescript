import { copyTheme } from "compose-typescript";
import { Colors, composeUiTheme } from "compose-typescript/ui";
import { colorsOfComposeUi } from "../../shared/compose-ui/docs-theme.ts";
import { docsTheme } from "../../shared/theme.ts";

/**
 * Text to read is set in a serif, because these pages are read more than they are looked at; everything that is
 * operated is set in the font of the system. There is one accent, and it always means "composable or link".
 */
export const COLORS = {
  background: { light: "#fbfcfb", dark: "#101513" },
  surface: { light: "#ffffff", dark: "#171e1b" },
  surfaceVariant: { light: "#edf2ef", dark: "#222b27" },
  onSurface: { light: "#18211d", dark: "#e3eae6" },
  muted: { light: "#55625c", dark: "#a0b1a8" },
  outline: { light: "#cdd7d1", dark: "#39463f" },
  primary: { light: "#0b6b4a", dark: "#74d3a8" },
  onPrimary: { light: "#ffffff", dark: "#06271a" },
  // The green can be read as it is, unlike most accents.
  primaryText: { light: "#0b6b4a", dark: "#74d3a8" },
  secondary: { light: "#18211d", dark: "#e3eae6" },
  onSecondary: { light: "#ffffff", dark: "#101513" },
  error: { light: "#b3261e", dark: "#ffb4ab" },
  success: { light: "#1b7a43", dark: "#7fd6a0" },
} as const;

/** Every pair has a contrast of at least 4.5:1 on `code`; tests/theme.test.ts measures that. */
export const CODE_COLORS = {
  code: { light: "#f2f6f4", dark: "#151b18" },
  codeText: { light: "#18211d", dark: "#dbe4df" },
  composable: { light: "#0b6b4a", dark: "#74d3a8" },
  literal: { light: "#8a4310", dark: "#e5b284" },
  keyword: { light: "#2c5a88", dark: "#9dc1e8" },
  comment: { light: "#55625c", dark: "#a0b1a8" },
} as const;

export const theme = composeUiTheme({ colors: COLORS });

export const themes = [
  copyTheme(docsTheme, {
    colors: { ...colorsOfComposeUi, ...CODE_COLORS, frame: () => Colors.outline },
    // Charter comes with Apple devices, Sitka with Windows, and Noto Serif with Android.
    fonts: { reading: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, 'Noto Serif', serif" },
    text: {
      display: { weight: 700, spacing: "-0.02em" },
      page: { size: "clamp(2rem, 4.5vw, 2.625rem)", weight: 700, spacing: "-0.015em" },
      section: { size: "1.625rem", weight: 700, spacing: "-0.005em" },
      part: { size: "1.25rem", spacing: "normal" },
      lead: { size: "1.25rem" },
    },
    corners: { frame: 8, small: 8 },
  }),
];
