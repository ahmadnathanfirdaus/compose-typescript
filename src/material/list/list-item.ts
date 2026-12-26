import { CompositionLocalProvider, Element, Modifier, type Content, type ModifierChain, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, dense as closer, spacing } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { LocalList, type ListAlign } from "./local-list.ts";

/** Shared by the rows of a list. */
export interface RowDefaults {
  /** Where what is in it sits when the text has several lines. Default: "center" */
  alignItems?: ListAlign;
  /** Lower, with smaller text. The list can say it for all rows. */
  dense?: boolean;
  /** No room at the left and right. */
  disableGutters?: boolean;
  /** A line below it. */
  divider?: boolean;
}
export interface ListItemDefaults extends Look<"container" | "content" | "border", "secondaryAction">, RowDefaults {
  /** No room at all, for a ListItemButton that fills it. */
  disablePadding?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { listItem: ListItemDefaults }
}
export interface ListItemProps extends WithTag, ListItemDefaults {
  /** What people can do with this row, such as an IconButton. It lies over its end, next to a ListItemButton and not inside of it. */
  secondaryAction?: Content;
}

/** Internal: what both kinds of rows have. */
export const rowModifier = ({ alignItems = "center", dense, disableGutters, divider }: RowDefaults, colors: Look<"border">["colors"]): ModifierChain => {
  let m = Modifier.css({ display: "flex", "justify-content": "flex-start", "align-items": alignItems, position: "relative", width: "100%", "text-align": "start", "text-decoration": "none" })
    .padding({ vertical: dense ? closer(4) : closer(8, 2), horizontal: disableGutters ? 0 : spacing(2) });
  if (divider || colors?.border) m = m.css({ "border-bottom": `1px solid ${colors?.border ?? Colors.divider}`, "background-clip": "padding-box" });
  return m;
};
/** For a button over the end of a row. */
export const ROOM_FOR_ACTION = "48px";

/** A row of a List that only shows something. For one that can be pressed, put a ListItemButton into it and set `disablePadding`. */
export const ListItem: ContainerWidget<ListItemProps> = (a: ListItemProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("listItem", props) };
  const list = LocalList.current;
  const { secondaryAction, alignItems = "center", colors = {}, parts = {} } = p;
  const dense = p.dense || list.dense;
  let m = rowModifier({ ...p, dense }, colors);
  if (p.disablePadding) m = m.padding(0);
  else if (secondaryAction) m = m.css({ "padding-inline-end": ROOM_FOR_ACTION });
  if (colors.container) m = m.css({ "background-color": colors.container }).color(contrastTextOn(colors.container));
  if (colors.content) m = m.color(colors.content);
  Element(p.as ?? (list.holdsItems ? "li" : "div"), { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    CompositionLocalProvider([LocalList.provides({ dense, alignItems, holdsItems: false, hasAction: secondaryAction !== undefined })], content ?? (() => {}));
    if (secondaryAction) {
      const place = Modifier.css({ position: "absolute", "inset-inline-end": p.disableGutters ? "0" : "16px", top: "50%", translate: "0 -50%" });
      Element("div", { modifier: place.overrideWith(parts.secondaryAction) }, secondaryAction);
    }
  });
};
