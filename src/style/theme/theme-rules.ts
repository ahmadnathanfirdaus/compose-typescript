import { fontFaces } from "./fonts.ts";
import { bodyRule } from "./theme-css.ts";
import type { ThemeData } from "./theme-data.ts";
import { tokenRules } from "./token-value.ts";

/** The font files and variables of a theme, and what it says about the page if that always counts. */
export const themeRules = ({ values, families, contrastValues, css, look, ownsPage }: Pick<ThemeData, "values" | "families" | "contrastValues" | "css" | "look" | "ownsPage">): string[] => [
  ...fontFaces(families.values()),
  tokenRules(values),
  ...(contrastValues.size ? [`@media (prefers-contrast:more){${tokenRules(contrastValues)}}`] : []),
  ...(ownsPage ? [bodyRule(look)] : []),
  ...css,
];
