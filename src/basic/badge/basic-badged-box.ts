import type { Content } from "../../runtime/composer.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";

export interface BasicBadgedBoxProps extends WithModifier {
  badge: Content;
  vertical?: "top" | "bottom";
  /** "start" and "end" follow the reading direction. */
  horizontal?: "start" | "end";
  /** How far it lies over the content, from the corner. Round things need more than square ones: "14%" of them. */
  overlap?: Size;
  /** "outward" keeps its inner corner in place, so a longer number grows away from the content. "center" grows to all sides. */
  grows?: "outward" | "center";
}

/** Puts something small, such as a number, on a corner of something else. It has no look and lets presses through. */
export const BasicBadgedBox = (p: BasicBadgedBoxProps, content: Content): void => {
  const { vertical = "top", horizontal = "end", grows = "outward" } = p;
  const overlap = px(p.overlap ?? 0);
  const place: Record<string, string> = grows === "outward"
    ? { display: "flex", [`inset-block-${vertical === "top" ? "end" : "start"}`]: `calc(100% - ${overlap})`, [`inset-inline-${horizontal === "end" ? "start" : "end"}`]: `calc(100% - ${overlap})` }
    // A point without a size, and the badge in its middle. It works in both reading directions, which a translation does not.
    : { display: "grid", "grid-template-columns": "max-content", "place-content": "center", width: "0", height: "0", [`inset-block-${vertical === "top" ? "start" : "end"}`]: overlap, [`inset-inline-${horizontal}`]: overlap };
  Element("span", { modifier: Modifier.position("relative").css({ display: "inline-grid", "flex-shrink": "0" }).then(p.modifier) }, () => {
    content();
    Element("span", { modifier: Modifier.position("absolute").css({ ...place, "pointer-events": "none" }) }, p.badge);
  });
};
