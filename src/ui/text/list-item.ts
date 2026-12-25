import { emit, type Content } from "../../runtime/composer.ts";
import { Alignment } from "../../style/arrangement.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors, Shapes, Typography, type TextStyle } from "../../style/theme.ts";
import { Pressable, type PressableProps } from "../content/pressable.ts";
import { stateLayer } from "../content/state-layer.ts";
import { Element, splitArgs, type ContainerWidget } from "../element.ts";
import { Column } from "../layout/flex.ts";
import { Text } from "./text.ts";

export interface ListItemProps extends PressableProps {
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
 * An item of a BulletList or NumberedList. With any of the slots or onClick/href it becomes a row in the Material
 * sense, for menus and lists of people or settings:
 *
 *   ListItem({ leading: () => Avatar(user), supporting: "2 mutual friends", href: "/budi" }, () => Text("Budi"));
 */
export const ListItem: ContainerWidget<ListItemProps> = (a: ListItemProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  const isRow = p.overline ?? p.supporting ?? p.leading ?? p.trailing ?? p.trailingAction ?? p.onClick ?? p.href;
  if (isRow === undefined) emit(p.as ?? "li", (p.modifier ?? Modifier).toProps(), content);
  else ListRow(p, content!);
};

const line = (value: string | Content | undefined, style: TextStyle): void => {
  if (typeof value === "string") Text(value, { style, color: Colors.muted });
  else value?.();
};

const ListRow = (p: ListItemProps, content: Content): void => {
  const { href, newTab, onClick, enabled = true, selected } = p;
  const row = Modifier
    .css({ display: "flex", "align-items": "center", gap: "16px", flex: "1 1 0", "min-width": "0" })
    .heightIn({ min: 48 }).padding({ horizontal: 16, vertical: 8 });
  const parts = () => {
    p.leading?.();
    Column({ as: "span", modifier: Modifier.weight(1), horizontalAlignment: Alignment.Stretch }, () => {
      line(p.overline, Typography.labelSmall);
      content();
      line(p.supporting, Typography.bodySmall);
    });
    p.trailing?.();
  };
  const colors: ModifierChain = selected ? Modifier.background(Colors.primaryContainer).color(Colors.onPrimaryContainer) : Modifier;
  Element(p.as ?? "li", { modifier: Modifier.css({ display: "flex", "align-items": "center", "list-style": "none" }).then(colors).borderRadius(selected ? Shapes.small : 0).then(p.modifier) }, () => {
    if (href === undefined && !onClick) {
      Element("div", { modifier: row }, parts);
    } else {
      Pressable({
        href, newTab, onClick, enabled, contentDescription: p.contentDescription,
        modifier: row.borderRadius(Shapes.small).alpha(enabled ? 1 : 0.5).then(stateLayer(enabled)).attrs({ "aria-current": selected ? "true" : undefined }),
      }, parts);
    }
    p.trailingAction?.();
  });
};
