import { Motion, Sizes } from "../theme/theme.ts";

export interface KeyRuleOptions {
  color: string;
  contentColor: string;
  /** The color of its side. */
  edge: string;
}
const H = Sizes.edgeSmall;

/** What raised() does, for the rules of widgetCss(): many small keys, such as the days of a month, then need no classes of their own. */
export const keyRule = ({ color, contentColor, edge }: KeyRuleOptions): string =>
  `background:${color};color:${contentColor};box-shadow:0 ${H} 0 ${edge};translate:0 calc(${H} / -2)`;

/** The same key while it is pressed. */
export const KEY_DOWN = `box-shadow:none;translate:0 calc(${H} / -2 + ${H} * ${Motion.travel});transition-duration:${Motion.press}`;
export const KEY_TRANSITION = ["background-color", "box-shadow", "translate"].map((what) => `${what} ${Motion.fast} ease-out`).join(",");
