import { defineTheme } from "compose-typescript";

const SYSTEM = "system-ui, sans-serif";

/**
 * What the pages of every site need besides the theme of a design system: styles for text that is read and not operated, and the
 * colors of code. Each site gives its own colors to the names from `text` on.
 */
export const { theme: docsTheme } = defineTheme({
  name: "docs",
  colors: {
    /** Behind code, and the line around it and around examples. */
    code: { light: "#fbfcfc", dark: "#141618" },
    frame: "transparent",
    codeText: { light: "#1b1d20", dark: "#eceef0" },
    composable: { light: "#a63f00", dark: "#ffa364" },
    literal: { light: "#14613a", dark: "#83dba9" },
    keyword: { light: "#3f5670", dark: "#a9c0da" },
    comment: { light: "#555b63", dark: "#a7aeb7" },
    text: "CanvasText",
    quiet: "color-mix(in srgb, CanvasText 70%, Canvas)",
    /** Lines between things. */
    line: "color-mix(in srgb, CanvasText 20%, Canvas)",
    /** Behind notes and names in a text. */
    soft: "color-mix(in srgb, CanvasText 8%, Canvas)",
    /** Where an example runs. */
    stage: "Canvas",
    accent: "LinkText",
    /** The accent as text. */
    link: "LinkText",
    good: "CanvasText",
    bad: "CanvasText",
  },
  fonts: { reading: SYSTEM, code: "ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, Consolas, 'Roboto Mono', monospace" },
  text: {
    display: { font: "reading", size: "clamp(2.25rem, 5.5vw, 3.5rem)", weight: 750, line: 1.08, spacing: "-0.025em" },
    page: { font: "reading", size: "clamp(1.875rem, 4.5vw, 2.5rem)", weight: 750, line: 1.12, spacing: "-0.02em" },
    section: { font: "reading", size: "1.5rem", weight: 750, line: 1.25, spacing: "-0.015em" },
    part: { font: "reading", size: "1.1875rem", weight: 700, line: 1.35, spacing: "-0.005em" },
    lead: { font: "reading", size: "1.1875rem", line: 1.55 },
    body: { font: "reading", size: "1.0625rem", line: 1.65 },
    code: { font: "code", size: "0.8125rem", line: 1.65 },
    ui: { size: "0.9375rem", line: 1.45 },
    small: { size: "0.8125rem", line: 1.45 },
  },
  corners: { frame: 14, small: 9 },
});

export const Type = docsTheme.text;
export const DocsColors = docsTheme.colors;
export const Corners = docsTheme.corners;
export const MONO = docsTheme.fonts.code;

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
