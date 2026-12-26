import { widgetCss } from "../../framework.ts";
import { Colors, createTransition, dense, denseHeight, Shape } from "../theme/theme.ts";

export const ACCORDION = "data-m-accordion";
const ROOT = `[${ACCORDION}]`;
/** Not while its content still shrinks. */
const OPEN = "[open]:not([data-k-closing])";
const sizes = (height: number, room: number, turn: number): string => `--m-acc-height:${denseHeight(height, 2)};--m-acc-room:${dense(room, 2)};--m-acc-turn:${turn}deg`;

/**
 * What depends on its place among the others, and on whether it is open. The browser opens it before any script is there, so that is not
 * a matter of state. They are variables which the parts use, so a modifier still wins. Each accordion says all of them again for those
 * inside of it.
 */
export const useAccordionCss = widgetCss("material-accordion", [
  `${ROOT}{--m-acc-top:initial;--m-acc-bottom:initial;--m-acc-above:initial;--m-acc-below:initial;${sizes(48, 12, 0)}}`,
  `${ROOT}:not(:first-of-type){--m-acc-top:0px}${ROOT}:not(:last-of-type){--m-acc-bottom:0px}`,
  `${ROOT}:first-of-type{--m-acc-above:0px}${ROOT}:last-of-type{--m-acc-below:0px}`,
  `${ROOT}${OPEN}{${sizes(64, 20, 180)}}[${ACCORDION}=tight]${OPEN}{${sizes(48, 12, 180)}}`,
  `${ROOT}::before{content:"";position:absolute;inset:-1px 0 auto;height:1px;background-color:var(--m-acc-line,${Colors.divider});transition:${createTransition(["opacity", "background-color"], { duration: "shortest" })}}`,
  `${ROOT}:first-of-type::before,${ROOT}${OPEN}+${ROOT}${OPEN}::before{display:none}${ROOT}${OPEN}::before{opacity:0}`,
]);
/** Only the first and the last one have round corners, where they are at the outside. */
export const cornersOf = (corner: string = Shape.borderRadius): string => ["top", "top", "bottom", "bottom"].map((end) => `var(--m-acc-${end},${corner})`).join(" ");
