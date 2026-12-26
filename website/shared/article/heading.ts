import { Element, Link, Modifier, widgetCss } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { MONO, Type } from "../theme.ts";

const useAnchorCss = widgetCss("heading-anchor", [
  "[data-anchor]{opacity:0;transition:opacity .15s}",
  ":hover>[data-anchor],[data-anchor]:focus-visible{opacity:1}",
  // Without a mouse there is nothing to hover with.
  "@media (hover:none){[data-anchor]{opacity:.6}}",
]);

export interface HeadingProps {
  id: string;
  level: 2 | 3;
  text: string;
  /** For names from the code. */
  isCode?: boolean;
}
/** A heading with a link to itself, for sharing the place. */
export const Heading = ({ id, level, text, isCode }: HeadingProps) => {
  useAnchorCss();
  const style = level === 2 ? Type.section : Type.part;
  Element(level === 2 ? "h2" : "h3", {
    attrs: { id, tabindex: -1 },
    modifier: Modifier.css({
      "font-size": style.fontSize, "line-height": style.lineHeight, "font-weight": isCode ? "600" : style.fontWeight, "letter-spacing": isCode ? "normal" : style.letterSpacing, "font-family": isCode ? MONO : style.fontFamily,
      "overflow-wrap": "anywhere", ...(isCode && { "font-size": "1.125rem" }),
    }),
  }, () => {
    Text(text);
    Link({
      href: `#${id}`, contentDescription: `Link to "${text}"`,
      modifier: Modifier.attr("data-anchor", "").color(Colors.primaryText).padding({ horizontal: "0.35em" }).css({ "text-decoration": "none", "font-family": MONO, "font-weight": "400" }),
    }, () => Text("#"));
  });
};
