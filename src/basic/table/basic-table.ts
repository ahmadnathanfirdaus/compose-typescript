import { key, type Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf, type MutableState } from "../../runtime/state.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { rowEvents } from "./row-keys.ts";
import { nextSort, SortHeader, usePlainHeaderCss, type HeaderState, type TableSort } from "./sort-header.ts";

export interface BasicTableColumn<T> {
  /** Name of the column. It is also its key, unless there is an `id`. */
  header: string;
  /** What `sort` and onSortChange call it. The header by default. */
  id?: string;
  /** Shown in the header instead of its name. */
  headerContent?: (state: HeaderState) => void;
  /** Cell text, or a composable for richer content. */
  cell: (row: T) => string | number | void;
  /** Text at the end of the column, such as a sum, or a composable. */
  footer?: string | number | Content;
  width?: Size;
  /** Its header is a button that calls onSortChange. */
  sortable?: boolean;
  /** The first press sorts from high to low, as people expect of dates and amounts. */
  descendingFirst?: boolean;
  /** For the cells of this column, after cellModifier of the table. */
  headerModifier?: ModifierChain;
  cellModifier?: ModifierChain | ((row: T) => ModifierChain);
  footerModifier?: ModifierChain;
}

export interface RowState {
  isSelected: boolean;
}

export interface BasicTableProps<T> extends WithModifier {
  /** Name of the table. Shown above it: hide it with captionModifier, not by leaving it out. */
  caption: string;
  columns: readonly BasicTableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string | number;
  /** Which column the rows are sorted by. The rows have to come in that order: the table only shows and asks. */
  sort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  /** Keeps the header in view while the page, or the box around the table, scrolls. In px: how far from the top. It needs a background. */
  stickyHeader?: boolean | number;
  /** The column whose cells name their row for screen readers. The first one by default, null for none. */
  rowHeader?: string | null;
  /** Marks the chosen row, or several. */
  isSelected?: (row: T) => boolean;
  /**
   * Makes rows something to choose with a click, or with the arrow keys and Enter. Buttons and links in a row keep
   * their own click.
   */
  onRowClick?: (row: T) => void;
  /** Shown instead of rows when there are none. */
  empty?: string | Content;
  /** Rows of your own after the others, e.g. placeholders: <tr> elements. */
  moreRows?: Content;
  captionModifier?: ModifierChain;
  /** For the <tr> of the header. */
  headerModifier?: ModifierChain;
  rowModifier?: ModifierChain | ((row: T, state: RowState) => ModifierChain);
  footerModifier?: ModifierChain;
  /** For every cell, headers and footers included. */
  cellModifier?: ModifierChain;
}

const idOf = <T>(c: BasicTableColumn<T>): string => c.id ?? c.header;
/** `cell` and `footer` give a text back, or draw something themselves. */
const draw = (content: () => string | number | void): Content => () => {
  const text = content();
  if (text !== undefined) Element("span", { text: String(text) });
};

/**
 * A real <table> without a look: header, rows, and footer, sorting by a click on a header, and rows to choose. For a
 * narrow screen, put it into a Box with Modifier.horizontalScroll().
 */
export const BasicTable = <T>(p: BasicTableProps<T>): void => {
  const { columns, rows, stickyHeader, onRowClick } = p;
  const top = stickyHeader === true ? 0 : stickyHeader === false ? undefined : stickyHeader;
  const headerCell = (p.cellModifier ?? Modifier).then(top === undefined ? undefined : Modifier.position("sticky", { top }).zIndex(1));
  /** The row that had the focus last. Tab goes to one row only, and the arrow keys to the others. */
  const visited = remember(() => mutableStateOf<string | number | null>(null));
  const tabStop = onRowClick && (rows.find((r) => p.rowKey(r) === visited.value) ?? rows.find((r) => p.isSelected?.(r)) ?? rows[0]);

  Element("table", { modifier: p.modifier, attrs: { role: onRowClick ? "grid" : null } }, () => {
    Element("caption", { modifier: p.captionModifier, text: p.caption });
    if (columns.some((c) => c.width !== undefined)) {
      Element("colgroup", {}, () => {
        for (const c of columns) key(idOf(c), () => Element("col", { modifier: c.width === undefined ? undefined : Modifier.style({ width: px(c.width) }) }));
      });
    }
    Element("thead", {}, () => Element("tr", { modifier: p.headerModifier }, () => {
      for (const c of columns) key(idOf(c), () => HeaderCell(p, c, headerCell.then(c.headerModifier)));
    }));
    Element("tbody", {}, () => {
      for (const row of rows) key(p.rowKey(row), () => BodyRow(p, row, row === tabStop, visited));
      if (!rows.length && p.empty !== undefined) {
        const { empty } = p;
        Element("tr", {}, () => Element("td", { modifier: p.cellModifier, attrs: { colspan: columns.length } }, typeof empty === "string" ? draw(() => empty) : empty));
      }
      p.moreRows?.();
    });
    if (columns.some((c) => c.footer !== undefined)) {
      Element("tfoot", {}, () => Element("tr", { modifier: p.footerModifier }, () => {
        for (const c of columns) {
          const { footer } = c;
          key(idOf(c), () => Element("td", { modifier: (p.cellModifier ?? Modifier).then(c.footerModifier) }, typeof footer === "function" ? footer : draw(() => footer)));
        }
      }));
    }
  });
};

const HeaderCell = <T>(p: BasicTableProps<T>, c: BasicTableColumn<T>, modifier: ModifierChain): void => {
  const { sort, onSortChange } = p;
  const id = idOf(c);
  const sorted = sort?.column === id ? (sort.descending ? "descending" : "ascending") : null;
  const { headerContent } = c;
  const content = headerContent && (() => headerContent({ sorted }));
  if (!c.sortable || !onSortChange) {
    return Element("th", { modifier, attrs: { scope: "col" }, ...(!content && { text: c.header }) }, content);
  }
  usePlainHeaderCss();
  Element("th", { modifier, attrs: { scope: "col", "aria-sort": sorted ?? "none" } }, () => {
    SortHeader({ onClick: () => onSortChange(nextSort(sort, id, c.descendingFirst)) }, content ?? draw(() => c.header));
  });
};

const BodyRow = <T>(p: BasicTableProps<T>, row: T, isTabStop: boolean, visited: MutableState<string | number | null>): void => {
  const { columns, rowModifier, onRowClick } = p;
  const isSelected = p.isSelected?.(row) ?? false;
  const nameColumn = p.rowHeader === undefined ? idOf(columns[0]) : p.rowHeader;
  // Only a grid has rows that can be selected. In a plain table, the chosen one is the current one.
  const attrs = onRowClick
    ? { "aria-selected": p.isSelected ? (String(isSelected) as "true" | "false") : null, tabindex: isTabStop ? 0 : -1 }
    : { "aria-current": isSelected ? "true" as const : null };
  Element("tr", {
    modifier: typeof rowModifier === "function" ? rowModifier(row, { isSelected }) : rowModifier,
    attrs, on: onRowClick && rowEvents({ onChoose: () => onRowClick(row), onFocus: () => { visited.value = p.rowKey(row); } }),
  }, () => {
    for (const c of columns) {
      const { cellModifier } = c;
      const modifier = (p.cellModifier ?? Modifier).then(typeof cellModifier === "function" ? cellModifier(row) : cellModifier);
      key(idOf(c), () => {
        const content = draw(() => c.cell(row));
        if (idOf(c) === nameColumn) Element("th", { modifier, attrs: { scope: "row" } }, content);
        else Element("td", { modifier }, content);
      });
    }
  });
};
