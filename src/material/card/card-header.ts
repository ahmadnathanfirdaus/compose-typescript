import { Element, Modifier, type Content, type ModifierChain, type WithTag } from "../../framework.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { slotLook } from "../layout/slot.ts";
import { Typography, type TypographyVariant } from "../typography/typography.ts";

export interface CardHeaderDefaults extends Look<"container" | "content" | "border" | "subheader", "avatar" | "content" | "title" | "subheader" | "action"> {}
declare module "../look/customize.ts" {
  interface MaterialComponents { cardHeader: CardHeaderDefaults }
}
export interface CardHeaderProps extends WithTag, CardHeaderDefaults {
  /** A text, or content for a heading: `() => Typography("Lizard", { variant: "h5", as: "h2" })`. */
  title: string | Content;
  /** A quieter line below the title. */
  subheader?: string | Content;
  /** At the start, usually an Avatar. The title is smaller then. */
  avatar?: Content;
  /** At the end, usually an IconButton. */
  action?: Content;
}

/** The top of a Card: what it is about, who it is from, and a button. */
export const CardHeader = (props: CardHeaderProps): void => {
  const p = { ...props, ...lookFor("cardHeader", props) };
  const { avatar, action, colors = {}, parts = {}, textStyle, ...rest } = p;
  const line = (text: string | Content, variant: TypographyVariant, color: string | undefined, own?: ModifierChain) => {
    if (typeof text === "string") Typography(text, { variant, color, as: "span", modifier: Modifier.css({ display: "block" }).overrideWith(own) });
    else Element("div", { modifier: own }, text);
  };
  Element(p.as ?? "div", { modifier: slotLook(Modifier.css({ display: "flex", "align-items": "center" }).padding(16), { ...rest, colors, textStyle }).overrideWith(p.modifier) }, () => {
    if (avatar) Element("div", { modifier: Modifier.css({ display: "flex", flex: "0 0 auto", "margin-inline-end": "16px" }).overrideWith(parts.avatar) }, avatar);
    Element("div", { modifier: Modifier.css({ flex: "1 1 auto", "min-width": "0" }).overrideWith(parts.content) }, () => {
      line(p.title, avatar ? "body2" : "h5", undefined, parts.title);
      if (p.subheader !== undefined) line(p.subheader, avatar ? "body2" : "body1", colors.subheader ?? "textSecondary", parts.subheader);
    });
    if (action) Element("div", { modifier: Modifier.css({ flex: "0 0 auto", "align-self": "flex-start", "margin-block": "-4px", "margin-inline-end": "-8px" }).overrideWith(parts.action) }, action);
  });
};
