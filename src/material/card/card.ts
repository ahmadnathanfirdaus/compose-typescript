import { Element, type Content, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { paperModifier, type PaperDefaults } from "../paper/paper.ts";

export interface CardDefaults extends PaperDefaults {
  /** Higher above the page than the others, at 8. */
  raised?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { card: CardDefaults }
}
export interface CardProps extends WithTag, CardDefaults {}

/**
 * A sheet of paper about one thing. Say `as` for its meaning, such as "article":
 *
 *   Card({ as: "article" }, () => {
 *     CardMedia({ image: "/lizard.jpg", contentDescription: "A lizard on a stone", height: 140 });
 *     CardContent(() => Typography("Lizard", { variant: "h5", as: "h2" }));
 *     CardActions(() => Button({ size: "small", href: "/lizard" }, () => Typography("Read more")));
 *   });
 */
export const Card: ContainerWidget<CardProps> = (a: CardProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("card", props) };
  const paper = paperModifier({ ...p, elevation: p.elevation ?? (p.raised ? 8 : 1) }).css({ overflow: "hidden" });
  Element(p.as ?? "div", { modifier: paper.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
};
