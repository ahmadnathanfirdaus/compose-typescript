import type { Breakpoint } from "../../style/breakpoints.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";

export type { Breakpoint };
/** The widths are those of the modifiers with the same name. createApp({ breakpoints }) can change them. */
export interface VisibleRange {
  /** Hidden on screens narrower than this. */
  from?: Breakpoint;
  /** Hidden on screens this wide and up. */
  until?: Breakpoint;
  /** CSS display while visible. "flex" fits Row, Column, and the navigation widgets. */
  display?: string;
}
/**
 * Shows something at some widths only, with CSS, so exported HTML is right on every screen.
 * What is hidden is hidden from the keyboard and screen readers too.
 */
export const visibleIn = ({ from, until, display = "flex" }: VisibleRange): ModifierChain => {
  let m = Modifier.css({ display: from ? "none" : display });
  if (from) m = m[from]((x) => x.css({ display }));
  if (until) m = m[until]((x) => x.css({ display: "none" }));
  return m;
};
