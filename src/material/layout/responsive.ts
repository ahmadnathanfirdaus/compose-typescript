import { Modifier, type ModifierChain } from "../../framework.ts";
import { spacing } from "../theme/theme.ts";

const SCREENS = ["sm", "md", "lg", "xl"] as const;
/**
 * One value, or one per width of the screen: `{ xs: 1, md: 3 }`. Each counts from its width up. The widths are those of the app,
 * see materialBreakpoints.
 */
export type Responsive<T> = T | { readonly xs?: T; readonly sm?: T; readonly md?: T; readonly lg?: T; readonly xl?: T };

/** Internal: the CSS of such a value. Nothing where it is undefined. */
export const responsive = <T extends string | number>(value: Responsive<T> | undefined, css: (value: T) => Record<string, string>): ModifierChain => {
  if (value === undefined) return Modifier;
  if (typeof value !== "object") return Modifier.css(css(value));
  let m = value.xs === undefined ? Modifier : Modifier.css(css(value.xs));
  for (const screen of SCREENS) {
    const own = value[screen];
    if (own !== undefined) m = m[screen]((at) => at.css(css(own)));
  }
  return m;
};

/** Internal: a number counts steps of spacing(), and a string is any CSS length. */
export const gapOf = (value: number | string): string => (typeof value === "number" ? spacing(value) : value);
