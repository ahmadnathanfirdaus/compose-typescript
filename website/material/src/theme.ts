import { copyTheme, defineTheme } from "compose-typescript";
import { Colors, TextStyles, materialTheme } from "compose-typescript/material";
import roboto from "@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2?font";
import { docsTheme } from "../../shared/theme.ts";

/** Compose Material as it comes, with the font it is made for. */
export const theme = materialTheme({ fonts: { body: { family: "Roboto", files: [roboto] } } });

/**
 * The strip of color at the top of every page, which the app bar is the first part of. Everything else on this site has the colors that
 * Compose Material comes with, because that is what these pages are about.
 */
const { theme: bandTheme } = defineTheme({
  name: "band",
  colors: {
    container: { light: "#1565c0", dark: "#0e2a42" },
    content: { light: "#fff", dark: "#e3f2fd" },
    quiet: { light: "#dbe9f9", dark: "#a9c4dc" },
  },
});
export const Band = bandTheme.colors;

const FONT = TextStyles.body1.fontFamily!;

export const themes = [
  bandTheme,
  copyTheme(docsTheme, {
    colors: {
      text: () => Colors.textPrimary, quiet: () => Colors.textSecondary, line: () => Colors.divider, soft: () => Colors.actionHover, accent: () => Colors.primary,
      link: { light: "#1565c0", dark: "#90caf9" }, good: () => Colors.successText, bad: () => Colors.errorText, stage: () => Colors.backgroundPaper, frame: () => Colors.divider,
      code: { light: "#fafafa", dark: "#1c1c1c" }, codeText: { light: "#212121", dark: "#eee" }, composable: { light: "#1565c0", dark: "#90caf9" }, literal: { light: "#2e7031", dark: "#a5d6a7" },
      keyword: { light: "#7b1fa2", dark: "#ce93d8" }, comment: { light: "#616161", dark: "#bdbdbd" },
    },
    fonts: { reading: () => FONT },
    text: {
      display: { weight: 400, size: "clamp(2.125rem, 5vw, 3.25rem)", line: 1.15, spacing: "-0.01em" },
      page: { weight: 400, size: "clamp(1.875rem, 4vw, 2.5rem)", line: 1.2, spacing: "0" },
      section: { weight: 500, size: "1.5rem", line: 1.33, spacing: "0" },
      part: { weight: 500, size: "1.25rem", line: 1.4, spacing: "0.0075em" },
      lead: { size: "1.125rem", line: 1.55 },
      body: { size: "1rem", line: 1.7 },
      ui: { size: "0.9375rem", line: 1.5 },
    },
    corners: { frame: 4, small: 4 },
  }),
];
