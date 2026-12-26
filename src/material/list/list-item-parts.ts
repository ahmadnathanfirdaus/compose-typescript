import { Element, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, spacing } from "../theme/theme.ts";
import { Typography } from "../typography/typography.ts";
import { LocalList } from "./local-list.ts";

export interface ListItemSlotDefaults extends Look<"container" | "content"> {}
export interface ListItemTextDefaults extends Look<"content" | "secondary", "primary" | "secondary"> {
  /** Starts where the text next to an avatar does, for a row without one. */
  inset?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { listItemIcon: ListItemSlotDefaults; listItemAvatar: ListItemSlotDefaults; listItemText: ListItemTextDefaults }
}
export interface ListItemSlotProps extends WithModifier, ListItemSlotDefaults {}

const slotModifier = (p: ListItemSlotDefaults, own: ModifierChain): ModifierChain => {
  const { colors = {} } = p;
  let m = own.css({ "flex-shrink": "0" });
  if (LocalList.current.alignItems === "flex-start") m = m.css({ "margin-top": "8px" });
  if (colors.container) m = m.css({ "background-color": colors.container });
  if (colors.content) m = m.color(colors.content);
  return m.overrideWith(lookModifier(p));
};

/** The place of an icon at the start of a row, as wide as in all other rows: `ListItemIcon(() => InboxIcon())`. */
export const ListItemIcon: ContainerWidget<ListItemSlotProps> = (a: ListItemSlotProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("listItemIcon", props) };
  Element("span", { modifier: slotModifier(p, Modifier.css({ display: "inline-flex" }).widthIn({ min: spacing(4.5) }).color(Colors.actionActive)).overrideWith(p.modifier) }, content);
};

/** The place of an Avatar at the start of a row. */
export const ListItemAvatar: ContainerWidget<ListItemSlotProps> = (a: ListItemSlotProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("listItemAvatar", props) };
  Element("span", { modifier: slotModifier(p, Modifier.css({ display: "block" }).widthIn({ min: 56 })).overrideWith(p.modifier) }, content);
};

export interface ListItemTextProps extends WithModifier, ListItemTextDefaults {
  /** A second line, quieter than the first. */
  secondary?: string | Content;
}
/** The words of a row: `ListItemText("Ana Putri", { secondary: "Online" })`. */
export const ListItemText = (primary: string | Content, props: ListItemTextProps = {}): void => {
  const p = { ...props, ...lookFor("listItemText", props) };
  const { secondary, colors = {}, parts = {} } = p;
  const line = (text: string | Content, variant: "body1" | "body2", color: string | undefined, own?: ModifierChain) => {
    const look = { variant, color, as: "span", modifier: Modifier.css({ display: "block" }).overrideWith(own) } as const;
    if (typeof text === "string") Typography(text, look);
    else Typography(look, text);
  };
  let m = Modifier.css({ display: "block", flex: "1 1 auto", "min-width": "0" }).margin({ vertical: LocalList.current.isMenu ? 0 : secondary === undefined ? 4 : 6 });
  if (p.inset) m = m.css({ "padding-inline-start": "56px" });
  Element("span", { modifier: m.overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).overrideWith(p.modifier) }, () => {
    line(primary, LocalList.current.dense ? "body2" : "body1", colors.content, lookModifier({ textStyle: p.textStyle }).overrideWith(parts.primary));
    if (secondary !== undefined) line(secondary, "body2", colors.secondary ?? "textSecondary", parts.secondary);
  });
};
