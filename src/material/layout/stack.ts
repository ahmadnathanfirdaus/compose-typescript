import { Element, Modifier, type Content, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor } from "../look/customize.ts";
import { gapOf, responsive, type Responsive } from "./responsive.ts";

export type StackDirection = "row" | "row-reverse" | "column" | "column-reverse";
export interface StackDefaults {
  /** Default: "column" */
  direction?: Responsive<StackDirection>;
  /** Room between the children: a number counts steps of 8px. Default: 0 */
  spacing?: Responsive<number | string>;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { stack: StackDefaults }
}
export interface StackProps extends WithTag, StackDefaults {
  /** CSS, e.g. "center" or "space-between": where the children are along the stack. */
  justifyContent?: Responsive<string>;
  /** CSS, e.g. "center": where they are across it. */
  alignItems?: Responsive<string>;
  /** Goes on in another line when there is no room. */
  wrap?: boolean;
}

/** Children below each other or in a row, with the same room between all of them: `Stack({ direction: { xs: "column", sm: "row" }, spacing: 2 }, ...)`. */
export const Stack: ContainerWidget<StackProps> = (a: StackProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("stack", props) };
  const m = Modifier.css({ display: "flex", ...(p.wrap && { "flex-wrap": "wrap" }) })
    .then(responsive(p.direction ?? "column", (direction) => ({ "flex-direction": direction })))
    .then(responsive(p.spacing, (steps) => ({ gap: gapOf(steps) })))
    .then(responsive(p.justifyContent, (value) => ({ "justify-content": value })))
    .then(responsive(p.alignItems, (value) => ({ "align-items": value })));
  Element(p.as ?? "div", { modifier: m.overrideWith(p.modifier) }, content);
};
