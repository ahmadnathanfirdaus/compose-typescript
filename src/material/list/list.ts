import { CompositionLocalProvider, Element, Modifier, type Content, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { asItem, LocalList } from "./local-list.ts";

export interface ListDefaults extends Look<"container" | "content" | "border"> {
  /** Lower rows with smaller text, for everything inside. */
  dense?: boolean;
  /** No room above and below. */
  disablePadding?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { list: ListDefaults }
}
export interface ListProps extends WithTag, ListDefaults {
  /** What is in it, for screen readers. */
  contentDescription?: string;
  /** Above the rows, usually a ListSubheader. With `as: "h3"` that is a heading. */
  subheader?: Content;
}

/**
 * Rows below each other:
 *
 *   List(() => {
 *     ListItem(() => ListItemText("Ana Putri", { secondary: "Online" }));
 *     ListItem({ disablePadding: true }, () => ListItemButton({ href: "/inbox" }, () => { ListItemIcon(InboxIcon); ListItemText("Inbox"); }));
 *   });
 *
 * It is a `<ul>`, whose items are ListItem. With `as: "nav"` or `as: "div"` a ListItemButton can be in it directly. For a list that
 * opens below an item, put `Collapse(isOpen, () => List({ disablePadding: true }, ...))` after that item.
 */
export const List: ContainerWidget<ListProps> = (a: ListProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("list", props) };
  const { as = "ul", dense = false, subheader, colors = {} } = p;
  const holdsItems = as === "ul" || as === "ol";
  let m = Modifier.margin(0).css({ "list-style": "none", position: "relative" }).padding(p.disablePadding ? 0 : { top: subheader ? 0 : 8, bottom: 8 });
  // A sticky heading stays below what comes over the whole list.
  if (subheader) m = m.css({ isolation: "isolate" });
  if (colors.container) m = m.css({ "background-color": colors.container }).color(contrastTextOn(colors.container));
  if (colors.content) m = m.color(colors.content);
  if (colors.border) m = m.border(1, colors.border);
  // Safari takes a list without markers for no list.
  const says = Modifier.attrs({ role: holdsItems ? "list" : undefined, "aria-label": p.contentDescription });
  Element(as, { modifier: m.then(says).overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    CompositionLocalProvider([LocalList.provides({ dense, alignItems: "center", holdsItems, hasAction: false })], () => {
      if (subheader) asItem(subheader);
      content?.();
    });
  });
};
