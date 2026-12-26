import { CompositionLocalProvider, Element, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors } from "../theme/theme.ts";
import { contrastTextOn, tintOf } from "../theme/tones.ts";
import { LocalTable } from "./local-table.ts";

/** `selected` is the color that a chosen row has a tint of. */
export interface TableRowDefaults extends Look<"container" | "content" | "selected"> {
  /** A tint below the pointer. */
  hover?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { tableRow: TableRowDefaults }
}
export interface TableRowProps extends WithModifier, TableRowDefaults {
  /** One of the rows that people chose, for example with a checkbox in it. */
  selected?: boolean;
}

/** Internal: the look of a row, for a table made of parts and for one made of columns. */
export const rowModifier = ({ hover, colors = {}, ...p }: TableRowDefaults, isSelected?: boolean): ModifierChain => {
  const accent = colors.selected ?? Colors.primaryText;
  let m = Modifier.css({ "vertical-align": "middle" });
  if (colors.content) m = m.color(colors.content);
  if (isSelected) m = m.css({ "background-color": tintOf(accent, "selected") }).hover((at) => at.css({ "background-color": tintOf(accent, "activated") }));
  else {
    if (colors.container) m = m.css({ "background-color": colors.container });
    if (hover) m = m.hover((at) => at.css({ "background-color": Colors.actionHover }));
  }
  return m.overrideWith(lookModifier(p));
};

/** Internal: the color of the text in a row. Every cell has a color of its own, so it has to hear that of its row. */
export const rowContent = ({ colors = {} }: TableRowDefaults, isSelected?: boolean): string | undefined => colors.content ?? (colors.container && !isSelected ? contrastTextOn(colors.container) : undefined);

/** One row of cells. A row that people can choose needs a checkbox or a button in it; a Table with `columns` has `onRowClick`. */
export const TableRow: ContainerWidget<TableRowProps> = (a: TableRowProps | Content, b?: Content): void => {
  const [props, cells] = splitArgs(a, b);
  const p = { ...props, ...lookFor("tableRow", props) };
  const table = LocalTable.current;
  const content = rowContent(p, p.selected) ?? table.look.colors?.content;
  Element("tr", { modifier: rowModifier(p, p.selected).overrideWith(p.modifier), attrs: { "aria-current": p.selected ? "true" : undefined } }, () => {
    CompositionLocalProvider([LocalTable.provides({ ...table, look: { ...table.look, colors: { ...table.look.colors, content } } })], cells!);
  });
};
