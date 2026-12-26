import { Element, Image, Modifier, px, type Content, type ImageProps, type Size, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";

export interface CardMediaDefaults extends Pick<Look, "shape" | "contentPadding"> {
  /** Without it, the picture is as high as it is by itself. */
  height?: Size;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { cardMedia: CardMediaDefaults }
}
export interface CardMediaProps extends WithModifier, CardMediaDefaults, Pick<ImageProps, "srcSet" | "sizes" | "sources" | "priority"> {
  /** The address of the picture. Without it, the content is what shows: a Video, a map. */
  image?: string;
  /** What is in the picture, for those who cannot see it. "" when it is only decoration. */
  contentDescription?: string;
}

/** The picture of a Card, as wide as the card. What does not fit into `height` is cut off at both sides. */
export const CardMedia = (props: CardMediaProps, content?: Content): void => {
  const p = { ...props, ...lookFor("cardMedia", props) };
  let m = Modifier.css({ display: "block", width: "100%" });
  if (p.height !== undefined) m = m.height(px(p.height));
  const look = m.overrideWith(lookModifier(p)).overrideWith(p.modifier);
  if (p.image === undefined) return Element("div", { modifier: look }, content);
  Image({ src: p.image, contentDescription: p.contentDescription ?? "", srcSet: p.srcSet, sizes: p.sizes, sources: p.sources, priority: p.priority, contentScale: "cover", modifier: look });
};
