import { fontFaces } from "./fonts.ts";
import type { ThemeData } from "./theme-data.ts";
import { tokenRules } from "./token-value.ts";

/** The font files and variables of a theme. */
export const themeRules = ({ values, families, contrastValues }: Pick<ThemeData, "values" | "families" | "contrastValues">): string[] => [
  ...fontFaces(families.values()),
  tokenRules(values),
  ...(contrastValues.size ? [`@media (prefers-contrast:more){${tokenRules(contrastValues)}}`] : []),
];
