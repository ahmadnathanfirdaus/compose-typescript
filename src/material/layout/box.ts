import { Element, type Content, type WithTag } from "../../framework.ts";
import { splitArgs } from "../../building-blocks/index.ts";

export interface BoxProps extends WithTag {}
interface BoxWidget {
  (props: BoxProps, content?: Content): void;
  (content: Content): void;
}
/**
 * A plain element for a modifier, a `<div>` unless `as` says something else. Its children follow each other as on any page; to lay
 * them on top of each other take `Box` of compose-typescript.
 */
export const Box: BoxWidget = (a: BoxProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  Element(p.as ?? "div", { modifier: p.modifier }, content);
};
