import {
  BasicTable, CompositionLocalProvider, emit, Element, Modifier, type BasicTableColumn, type BasicTableProps, type Content, type ModifierChain, type SortValue, type TableSort, type WithModifier,
} from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Colors, spacing } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";
import { LocalTable, type CellPadding, type TableSection, type TableSize, type TableState } from "./local-table.ts";
import { cellModifier, inCell, type CellAlign, type TableCellDefaults } from "./table-cell.ts";
import { rowContent, rowModifier } from "./table-row.ts";
import { SortArrow, sortHintModifier, sortLabelModifier } from "./table-sort-label.ts";

/** `contentPadding`, `content`, and `border` are for every cell. */
export interface TableDefaults extends Look<"container" | "content" | "border", "caption"> {
  /** "small" for low rows. Default: "medium" */
  size?: TableSize;
  /** Room in every cell. Default: "normal" */
  padding?: CellPadding;
  /** The head stays in view while the TableContainer scrolls. */
  stickyHeader?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { table: TableDefaults }
}
export interface TableProps extends WithModifier, TableDefaults {
  /** What the table is about. It is below the table, and its name for screen readers. */
  caption?: string;
}

export interface TableColumn<T> extends Pick<BasicTableColumn<T>, "id" | "cell" | "footer" | "width" | "sortable" | "descendingFirst" | "headerModifier" | "cellModifier" | "footerModifier"> {
  /** Name of the column. It is also what `sort` calls it, unless there is an `id`. */
  header: string;
  /** Shown in the head instead of its name. */
  headerContent?: Content;
  /** What the rows are sorted by. The name is then a button, and the table does the rest. */
  sortBy?: (row: T) => SortValue;
  /** Default: "start" */
  align?: CellAlign;
  /** Default: that of the table */
  padding?: CellPadding;
}
export interface ColumnTableProps<T> extends TableProps, Pick<BasicTableProps<T>, "rows" | "rowKey" | "sort" | "initialSort" | "rowHeader" | "isSelected" | "onRowClick" | "empty" | "moreRows" | "rowModifier"> {
  /** What the table is about. It is below the table, and its name for screen readers. `parts: { caption: visuallyHidden }` hides it from everybody else. */
  caption: string;
  /** One for each column, from the start of the line. */
  columns: readonly TableColumn<T>[];
  /** Somebody pressed the name of a column. For `sort`, or for rows that a server sorts. */
  onSortChange?: (sort: TableSort) => void;
  /** A tint on the row below the pointer. On by default for rows that can be pressed. */
  hover?: boolean;
}

const lookOf = (p: TableDefaults): ModifierChain => {
  const { colors = {} } = p;
  // Lines that stay in view with the head have to belong to its cells.
  const m = Modifier.css({ display: "table", width: "100%", "border-spacing": "0", "border-collapse": p.stickyHeader ? "separate" : "collapse" });
  return (colors.container ? m.css({ "background-color": colors.container }) : m).overrideWith(lookModifier({ shape: p.shape }));
};
const captionModifier = (p: TableDefaults): ModifierChain =>
  variantModifier("body2").css({ "caption-side": "bottom", "text-align": "start" }).color(Colors.textSecondary).padding(spacing(2)).overrideWith(p.parts?.caption);
const stateOf = (p: TableDefaults): TableState => ({
  size: p.size ?? "medium", padding: p.padding ?? "normal", stickyHeader: p.stickyHeader ?? false,
  look: { colors: { content: p.colors?.content, border: p.colors?.border }, contentPadding: p.contentPadding, textStyle: p.textStyle },
});

const ColumnTable = <T>(p: ColumnTableProps<T>): void => {
  const { columns, rowModifier: ownRow, parts } = p;
  // What a theme says about the parts counts here too.
  const [cellLook, rowLook, sortLook] = [lookFor("tableCell", {}), lookFor("tableRow", {}), lookFor("tableSortLabel", {})];
  const { hover = rowLook.hover ?? p.onRowClick !== undefined } = p;
  const state = stateOf(p);
  const stateIn = (isSelected?: boolean): TableState => ({ ...state, look: { ...state.look, colors: { ...state.look.colors, content: rowContent(rowLook, isSelected) ?? state.look.colors?.content } } });
  const sortColor = sortLook.colors?.content ?? cellLook.colors?.content ?? stateIn().look.colors?.content;
  const optionsOf = (c: TableColumn<T>): TableCellDefaults => ({ ...cellLook, align: c.align ?? cellLook.align, padding: c.padding ?? cellLook.padding });
  const cellOf = (c: TableColumn<T>, section: TableSection, isSelected?: boolean) => cellModifier(optionsOf(c), section, stateIn(isSelected));
  const isSorting = (c: TableColumn<T>) => c.sortBy !== undefined || (c.sortable && p.onSortChange !== undefined);
  BasicTable<T>({
    caption: p.caption, rows: p.rows, rowKey: p.rowKey, sort: p.sort, initialSort: p.initialSort, onSortChange: p.onSortChange, rowHeader: p.rowHeader, isSelected: p.isSelected,
    onRowClick: p.onRowClick, moreRows: p.moreRows, empty: p.empty, stickyHeader: false, captionModifier: captionModifier({ parts }), modifier: lookOf(p).overrideWith(p.modifier),
    cellModifier: p.empty === undefined || p.rows.length ? undefined : emptyModifier(state),
    rowModifier: (row, { isSelected }) => rowModifier({ ...rowLook, hover }, isSelected).overrideWith(typeof ownRow === "function" ? ownRow(row, { isSelected }) : ownRow),
    headerModifier: rowModifier(rowLook), footerModifier: rowModifier(rowLook),
    sortButtonModifier: Modifier.css({ "flex-direction": "inherit", display: "flex" }).then(sortHintModifier(sortColor)),
    columns: columns.map((c): BasicTableColumn<T> => ({
      header: c.header, id: c.id, footer: c.footer, width: c.width, sortBy: c.sortBy, sortable: c.sortable, descendingFirst: c.descendingFirst,
      cell: optionsOf(c).padding === "checkbox" ? (row) => inCell(optionsOf(c), state, () => void c.cell(row))() : c.cell,
      headerContent: isSorting(c) ? ({ sorted }) => {
        // The button fills the cell, so the whole head can be pressed.
        Element("span", { modifier: sortLabelModifier(sorted !== null, sortColor).overrideWith(lookModifier(sortLook)) }, () => {
          c.headerContent ? InheritText(c.headerContent) : emit("span", { text: c.header });
          SortArrow({ ...sortLook, active: sorted !== null, direction: sorted === "descending" ? "desc" : "asc" });
        });
      } : c.headerContent && (() => InheritText(inCell(optionsOf(c), state, c.headerContent!))),
      headerModifier: cellOf(c, "head").overrideWith(c.headerModifier), footerModifier: cellOf(c, "footer").overrideWith(c.footerModifier),
      // Most tables have the same look in every row, and need one only once.
      cellModifier: typeof c.cellModifier === "function" || rowLook.colors
        ? (row) => cellOf(c, "body", p.isSelected?.(row)).overrideWith(typeof c.cellModifier === "function" ? c.cellModifier(row) : c.cellModifier)
        : cellOf(c, "body").overrideWith(c.cellModifier),
    })),
  });
};
/** The cell with the words for no rows. All other cells say everything themselves. */
const emptyModifier = (state: TableState): ModifierChain => cellModifier({ align: "center" }, "body", state).color(Colors.textSecondary);

interface TableWidget {
  <T>(props: ColumnTableProps<T>): void;
  (props: TableProps, content: Content): void;
  (content: Content): void;
}
/**
 * A table, made in one of two ways that look the same. From its columns, and then it sorts by itself, knows its rows by their key, names
 * each row for screen readers, and rows can be chosen with the keyboard:
 *
 *   Table({
 *     caption: "Orders", rows: orders, rowKey: (order) => order.id,
 *     columns: [
 *       { header: "Customer", cell: (order) => order.customer, sortBy: (order) => order.customer },
 *       { header: "Total", align: "end", cell: (order) => money(order.total), sortBy: (order) => order.total, descendingFirst: true },
 *     ],
 *   });
 *
 * Or from its parts, for whatever does not fit into that: cells over several columns, two rows of heads, rows that open.
 *
 *   Table(() => {
 *     TableHead(() => TableRow(() => { TableCell("Customer"); TableCell("Total", { align: "end" }); }));
 *     TableBody(() => { for (const order of orders) key(order.id, () => TableRow(() => { TableCell(order.customer, { as: "th", scope: "row" }); TableCell(money(order.total), { align: "end" }); })); });
 *   });
 *
 * Put it into a TableContainer, or it makes a narrow page wider.
 */
export const Table: TableWidget = <T>(a: ColumnTableProps<T> | TableProps | Content, b?: Content): void => {
  const props = typeof a === "function" ? {} : a;
  const p = { ...props, ...lookFor("table", props) };
  if ("columns" in p) return ColumnTable(p as ColumnTableProps<T>);
  const content = typeof a === "function" ? a : b;
  Element("table", { modifier: lookOf(p).overrideWith(p.modifier) }, () => {
    if (p.caption !== undefined) Element("caption", { modifier: captionModifier(p), text: p.caption });
    CompositionLocalProvider([LocalTable.provides(stateOf(p))], content!);
  });
};
