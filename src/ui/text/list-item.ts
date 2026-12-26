import { emit, Alignment, Modifier, Element, Column, type Content, type ModifierChain, type TextStyle } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { quiet } from "../look/relief.ts";
import { selectedContentOf } from "../theme/color-from-accent.ts";
import { Colors, Shapes, Sizes, Spacing, Typography } from "../theme/theme.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";
import { Text } from "./text.ts";

/** `label` is the color of the text above and below the main one. */
export interface ListItemLook extends Look<"container" | "content" | "label" | "selected" | "selectedContent", "overline" | "supporting"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks {
    /** ListItem as a row, not as a plain item of a BulletList. */
    listItem: ListItemLook;
  }
}

export interface ListItemProps extends PressableProps, ListItemLook {
  /** "li" by default. Use "div" outside a list. */
  as?: "li" | "div";
  /** Small text above the main text. */
  overline?: string | Content;
  /** Explanation below the main text. */
  supporting?: string | Content;
  /** Icon, picture, or checkbox at the start. */
  leading?: Content;
  /** Icon, time, or badge at the end. Part of what is clicked. */
  trailing?: Content;
  /** A control of its own at the end, such as a menu button. Not part of what is clicked. */
  trailingAction?: Content;
  selected?: boolean;
}

/**
 * An item of a BulletList or NumberedList. With any of the slots or onClick/href it becomes a row, for menus and lists of people or settings:
 *
 *   ListItem({ leading: () => Avatar(user), supporting: "2 mutual friends", href: "/budi" }, () => Text("Budi"));
 */
export const ListItem: ContainerWidget<ListItemProps> = (a: ListItemProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  const isRow = p.overline ?? p.supporting ?? p.leading ?? p.trailing ?? p.trailingAction ?? p.onClick ?? p.href;
  if (isRow === undefined) emit(p.as ?? "li", (p.modifier ?? Modifier).toProps(), content);
  else ListRow(p, content!);
};

const line = (value: string | Content | undefined, style: TextStyle, color: string, modifier?: ModifierChain): void => {
  if (typeof value === "string") Text(value, { style, color, modifier });
  else value?.();
};

/** A row is quiet: it answers to the pointer, but an edge on every row would be too loud. */
const HOVER = `color-mix(in oklab, currentColor 7%, transparent)`;

const ListRow = (props: ListItemProps, content: Content): void => {
  const p = { ...props, ...lookFor("listItem", props) };
  const { href, newTab, onClick, enabled = true, selected, colors = {}, parts, shape = Shapes.small } = p;
  const label = colors.label ?? (selected ? "inherit" : Colors.muted);
  const row = Modifier
    .css({ display: "flex", "align-items": "center", gap: Spacing.medium, flex: "1 1 0", "min-width": "0" })
    .heightIn({ min: Sizes.row }).padding({ horizontal: Spacing.medium, vertical: 6 }).borderRadius(shape)
    .overrideWith(lookModifier({ textStyle: p.textStyle, contentPadding: p.contentPadding }));
  const slots = () => {
    p.leading?.();
    Column({ as: "span", modifier: Modifier.weight(1), horizontalAlignment: Alignment.Stretch }, () => {
      line(p.overline, Typography.labelSmall, label, parts?.overline);
      content();
      line(p.supporting, Typography.bodySmall, label, parts?.supporting);
    });
    p.trailing?.();
  };
  let look = Modifier.css({ display: "flex", "align-items": "center", "list-style": "none" }).borderRadius(shape);
  if (selected) look = look.background(colors.selected ?? Colors.selected).color(selectedContentOf(colors, Colors.onSurface));
  else {
    if (colors.container) look = look.background(colors.container);
    if (colors.content) look = look.color(colors.content);
  }
  Element(p.as ?? "li", { modifier: look.overrideWith(p.modifier) }, () => {
    if (href === undefined && !onClick) {
      Element("div", { modifier: row }, slots);
    } else {
      Pressable({
        href, newTab, onClick, enabled, contentDescription: p.contentDescription,
        // Rows lie close together, so the ring stays inside.
        modifier: row.then(quiet(HOVER)).focus((m) => m.css({ "outline-offset": "-2px" })).attrs({ "aria-current": selected ? "true" : undefined }),
      }, slots);
    }
    p.trailingAction?.();
  });
};
