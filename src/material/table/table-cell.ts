import { Element, Modifier, type Content, type ModifierChain, type TagName, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, provideLooks, type Look } from "../look/customize.ts";
import { Colors, dense, FontWeights } from "../theme/theme.ts";
import { contrastTextOn, lightDark, withBlack } from "../theme/tones.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";
import { LocalSection, LocalTable, type CellPadding, type TableSection, type TableSize, type TableState } from "./local-table.ts";
import type { SortDirection } from "./table-sort-label.ts";

export type { CellPadding } from "./local-table.ts";
/** Numbers are easier to compare at the "end". "start" and "end" follow the reading direction. */
export type CellAlign = "start" | "center" | "end" | "left" | "right" | "justify" | "inherit";

export interface TableCellDefaults extends Look<"container" | "content" | "border"> {
  /** Default: "inherit", the start of the line */
  align?: CellAlign;
  /** "checkbox" is a narrow column for one, and "none" is for content with room of its own. Default: that of the table */
  padding?: CellPadding;
  /** Default: that of the table */
  size?: TableSize;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { tableCell: TableCellDefaults }
}
export interface TableCellProps extends WithModifier, TableCellDefaults {
  /** `as: "th"` with `scope: "row"` for the cell that names its row, which screen readers then say with every other cell. */
  as?: Extract<TagName, "td" | "th">;
  /** Default: "col" in a TableHead */
  scope?: "col" | "row" | "colgroup" | "rowgroup";
  /** Looks like a cell of another section. Default: that of the section it is in */
  variant?: TableSection;
  /** How the rows are sorted by this column. For the cell around a TableSortLabel, so screen readers know it too. */
  sortDirection?: SortDirection | false;
  /** How many columns it covers. */
  colSpan?: number;
  /** How many rows it covers. */
  rowSpan?: number;
}

/** Internal: the line between rows, which lets nothing through, because the lines of two cells may lie on each other. */
export const LINE = lightDark(Colors.grey300, withBlack(Colors.grey700, 16.5));
const paddingOf = (padding: CellPadding, size: TableSize): ModifierChain => {
  if (padding === "none") return Modifier.padding(0);
  if (padding === "checkbox") return size === "small" ? Modifier.width(24).padding({ left: 16, right: 12, vertical: 0 }) : Modifier.width(48).padding({ left: 4, right: 0, vertical: 0 });
  return Modifier.padding({ horizontal: 16, vertical: size === "small" ? dense(6) : dense(16, 3) });
};

/** Internal: in a low row, the narrow column has no room for the round area around a checkbox. */
export const inCell = ({ padding, size }: TableCellDefaults, table: TableState, content: Content): Content =>
  (padding === "checkbox" && (size ?? table.size) === "small" ? () => provideLooks({ checkbox: { contentPadding: 0 }, radio: { contentPadding: 0 } }, content) : content);

/** Internal: the look of a cell, for a table made of parts and for one made of columns. */
export const cellModifier = (p: TableCellDefaults, section: TableSection, table: TableState): ModifierChain => {
  const { align = "inherit", padding = table.padding, size = table.size } = p;
  const colors = { ...table.look.colors, ...p.colors };
  let m = variantModifier("body2").css({ "vertical-align": "inherit", "text-align": align === "inherit" ? "start" : align, "border-bottom": `1px solid ${colors.border ?? LINE}` })
    .color(colors.content ?? (p.colors?.container ? contrastTextOn(p.colors.container) : section === "footer" ? Colors.textSecondary : Colors.textPrimary)).then(paddingOf(padding, size));
  if (section === "head") m = m.css({ "line-height": "1.5rem", "font-weight": FontWeights.medium });
  if (section === "footer") m = m.css({ "line-height": "1.3125rem", "font-size": "0.75rem" });
  // The arrow of a TableSortLabel comes before its words then, so the words line up with the numbers below.
  if (align === "end" || align === "right") m = m.css({ "flex-direction": "row-reverse" });
  if (section === "head" && table.stickyHeader) m = m.position("sticky", { top: 0 }).zIndex(2).css({ "background-color": Colors.backgroundDefault });
  if (p.colors?.container) m = m.css({ "background-color": p.colors.container });
  return m.overrideWith(lookModifier(table.look)).overrideWith(lookModifier(p));
};

interface TableCellWidget {
  (text: string | number, props?: TableCellProps): void;
  (props: TableCellProps, content?: Content): void;
  (content: Content): void;
}
/** One cell, with a text or other content: `TableCell("$ 12", { align: "end" })`. In a TableHead it names its column. */
export const TableCell: TableCellWidget = (a: string | number | TableCellProps | Content, b?: TableCellProps | Content): void => {
  const isText = typeof a === "string" || typeof a === "number";
  const props = (isText ? b ?? {} : typeof a === "function" ? {} : a) as TableCellProps;
  const content = (typeof a === "function" ? a : isText ? undefined : b) as Content | undefined;
  const p = { ...props, ...lookFor("tableCell", props) };
  const section = LocalSection.current;
  const { as = section === "head" ? "th" : "td", sortDirection } = p;
  const isName = as === "th";
  Element(as, {
    modifier: cellModifier(p, p.variant ?? section, LocalTable.current).overrideWith(p.modifier), ...(isText && { text: String(a) }),
    attrs: {
      colspan: p.colSpan, rowspan: p.rowSpan,
      ...(isName && { scope: p.scope ?? (section === "head" ? "col" : undefined), "aria-sort": sortDirection ? (sortDirection === "asc" ? "ascending" : "descending") : undefined }),
    },
  }, content && (() => InheritText(inCell(p, LocalTable.current, content))));
};
