import { Element, Modifier, type Content, type TagName, type WithTag } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, FontWeights, TextStyles } from "../theme/theme.ts";
import { asItem, LocalList } from "./local-list.ts";

export interface ListSubheaderDefaults extends Look<"container" | "content"> {
  /** Default: "default", a quiet gray */
  color?: "default" | "inherit" | "primary";
  /** No room at the left and right. */
  disableGutters?: boolean;
  /** Scrolls away with its rows. */
  disableSticky?: boolean;
  /** Starts where the text next to an avatar does. */
  inset?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { listSubheader: ListSubheaderDefaults }
}
export interface ListSubheaderProps extends WithTag, ListSubheaderDefaults {}

const COLORS = { default: Colors.textSecondary, inherit: "inherit", primary: Colors.primaryText };

/** The name of the rows below it, which stays at the top while they scroll: `ListSubheader("Settings")`. */
export const ListSubheader = (text: string | Content, props: ListSubheaderProps = {}): void => {
  const p = { ...props, ...lookFor("listSubheader", props) };
  const { container, content = COLORS[p.color ?? "default"] } = p.colors ?? {};
  let m = Modifier.css({ "list-style": "none", "font-family": TextStyles.body2.fontFamily!, "font-weight": FontWeights.medium, "font-size": "0.875rem", "line-height": "48px" }).color(content)
    .padding({ horizontal: p.disableGutters ? 0 : 16 });
  if (p.inset) m = m.css({ "padding-inline-start": "72px" });
  if (!p.disableSticky) m = m.position("sticky", { top: 0 }).zIndex(1).css({ "background-color": container ?? Colors.backgroundPaper });
  else if (container) m = m.css({ "background-color": container });
  const isText = typeof text === "string";
  const draw = (as: TagName) => Element(as, { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier), ...(isText && { text }) }, isText ? undefined : text);
  const { as } = p;
  if (as === undefined || as === "li") draw(as ?? (LocalList.current.holdsItems ? "li" : "div"));
  else asItem(() => draw(as));
};
