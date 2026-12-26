import type { ElementAnimationSpec } from "../../animation/element-spec.ts";
import { ExpandableContent } from "../../animation/expandable-content.ts";
import { Announcement } from "../../foundation/announcement.ts";
import { rememberDelayedVisible } from "../../foundation/delayed-visible.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import type { DataTableCheckbox, DataTableColumnMenu, DataTableDetailsButton, DataTableGroup, DataTableHeader, DataTableScope, DataTableSelectionTools } from "./data-table-scope.ts";
import { rememberDataTableState } from "./data-table-state.ts";
import { queryOf, rememberTable, selectionToolsOf, type TableContext } from "./table-context.ts";
import { useCardCss, useTableCss } from "./table-css.ts";
import { TableFrame } from "./table-frame.ts";
import { canSort } from "./table-query.ts";
import type { DataTableBehavior } from "./types.ts";

export interface BasicDataTableProps<T> extends DataTableBehavior<T>, WithModifier {
  /** Above the table: a search field, filters, menus. Everything in it works through what it gets. */
  toolbar?: (table: DataTableScope<T>) => void;
  /** Only shown while the rows are cards, which have no heads to press: a choice for sorting, and `pageCheckbox`. */
  cardControls?: (table: DataTableScope<T>) => void;
  /** Slides open with the first chosen row: how many there are, and what can be done with them. */
  selectionBar?: (selection: DataTableSelectionTools<T>) => void;
  /** Below the table: page numbers, from `paging`. */
  pages?: (table: DataTableScope<T>) => void;
  /** Draws every text in the table, such as (text) => Text(text) of your design system. */
  text?: (text: string | number) => void;
  /** Draws the checkboxes. Those of the browser by default. */
  checkbox?: (box: DataTableCheckbox) => void;
  /** What is in the head of a column, and in its button when it can be sorted. Draw `name` and an arrow. */
  headerContent?: (header: DataTableHeader<T>) => void;
  /** A menu in the head of every column. With it, heads can also be dragged to another place. It needs the labels for that, from `columnMenu` on. */
  columnMenu?: (menu: DataTableColumnMenu<T>) => void;
  /** Draws the button that opens the details of a row. */
  detailsButton?: (button: DataTableDetailsButton) => void;
  /** What is in the button above rows that belong together. The value and how many there are by default. */
  groupHeader?: (group: DataTableGroup<T>) => void;
  /** Draws the text of `failed`, e.g. with a button to try again. */
  failure?: (text: string) => void;
  /** What is in a cell while the first rows are on their way. */
  placeholder?: (row: number, column: number) => void;
  /** Lies over the table while new rows are on their way and the old ones are still there. */
  refreshIndicator?: Content;

  /** For the box around the table, which scrolls. `modifier` is for the element around everything. */
  frameModifier?: ModifierChain;
  captionModifier?: ModifierChain;
  /** For the <tr> of the head. */
  headerModifier?: ModifierChain;
  headerCellModifier?: ModifierChain;
  sortButtonModifier?: ModifierChain;
  rowModifier?: ModifierChain | ((row: T, state: { isSelected: boolean }) => ModifierChain | undefined);
  /** For every cell below the head, also those with a checkbox or a button. */
  cellModifier?: ModifierChain;
  /** For the distances around what a column shows: its cells, its head or the button in it, and the details of a row. */
  contentModifier?: ModifierChain;
  /** For the row above rows that belong together. */
  groupModifier?: ModifierChain;
  footerModifier?: ModifierChain;
  /** For the cell that says that there are no rows, or that something went wrong. */
  noticeModifier?: ModifierChain;
  /** How groups fade and the bar for chosen rows opens. null switches it off. */
  animationSpec?: ElementAnimationSpec | null;
  /** The same for the details of a row. Follows `animationSpec` by default. */
  detailsAnimationSpec?: ElementAnimationSpec | null;
}

const DEFAULT_CARDS_BELOW = 600;
/** Typing goes on for a moment; a server does not have to answer every letter. */
const SEARCH_DELAY = 250;

/**
 * A table that people can sort, search, filter, select from, and arrange as they like, without a look. It is a real table for screen
 * readers, also with thousands of rows, of which only those near the screen are on the page. On narrow screens every row becomes a card.
 *
 *   BasicDataTable({
 *     caption: "Members", rows: members, rowKey: (m) => m.id, cellModifier: Modifier.padding(8),
 *     columns: [{ id: "name", header: "Name", value: (m) => m.name }, { id: "joined", header: "Joined", value: (m) => m.joined }],
 *     toolbar: ({ state }) => BasicTextField({ label: "Search", value: state.search, onValueChange: (text) => state.setSearch(text) }),
 *   });
 *
 * Shift with a head sorts by several columns, Shift with a checkbox selects a range. Heads and rows stay for as long as the props are
 * the same objects, so keep `columns` in remember() when there are many rows.
 */
export const BasicDataTable = <T>(given: BasicDataTableProps<T>): void => {
  useTableCss();
  const cardsBelow = given.cardsBelow ?? DEFAULT_CARDS_BELOW;
  if (cardsBelow) useCardCss(cardsBelow);
  const own = rememberDataTableState();
  const state = given.state ?? own;
  const c = rememberTable(given, state);
  const { p, labels } = c;
  const loading = p.loading ?? false;
  const showsPlaceholders = rememberDelayedVisible(loading && !p.rows.length).value;
  const isNarrowed = Boolean(state.search.trim()) || state.activeFilterCount > 0;

  DisposableEffect(state, () => state.tellSort());
  TellQuery(c);
  Element("div", {
    modifier: Modifier.fillMaxWidth().css({ display: "flex", "flex-direction": "column" }).then(p.modifier),
    attrs: { "data-k-dt": state.density, "data-k-dt-cards": cardsBelow || null },
  }, () => {
    Tools(p.toolbar, c);
    if (p.cardControls && cardsBelow && (p.selectable || p.columns.some(canSort))) {
      Element("div", { attrs: { "data-k-dt-card-only": "" } }, () => p.cardControls!(c));
    }
    if (p.selectable && p.selectionBar) SelectionBar(c);
    Announcement(showsPlaceholders ? labels.loading : typeof p.failed === "string" ? p.failed : isNarrowed && !loading ? labels.results?.(c.totalItems) ?? "" : "");
    Element("div", { modifier: Modifier.fillMaxWidth().position("relative"), attrs: { "aria-busy": loading ? "true" : null } }, () => {
      if (loading && p.rows.length) p.refreshIndicator?.();
      TableFrame(c, { showsPlaceholders, isNarrowed });
    });
    if (p.pagination) Tools(p.pages, c);
  });
};

/** On their own, so what they read does not run the table. */
const Tools = <T>(draw: ((table: DataTableScope<T>) => void) | undefined, c: TableContext<T>): void => draw?.(c);

/** On its own, so choosing a row does not run the table. */
const SelectionBar = <T>(c: TableContext<T>): void => {
  const { state, labels, p, copies } = c;
  const tools = selectionToolsOf(c);
  Announcement(state.hasSelection ? labels.selected(tools.count) : "");
  Announcement(copies.value ? labels.copied ?? "" : "", copies.value);
  ExpandableContent(state.hasSelection, () => p.selectionBar!(tools), { animationSpec: p.animationSpec });
};

/** On its own, so typing does not wait for it. */
const TellQuery = <T>(c: TableContext<T>): void => {
  const query = queryOf(c);
  const text = JSON.stringify(query);
  const latest = rememberUpdatedState(c.p.onQueryChange);
  const last = remember(() => ({ text: JSON.stringify({ search: "", filters: {}, sort: c.sort }), search: "" }));
  DisposableEffect(text, () => {
    if (text === last.text) return;
    const tell = () => {
      Object.assign(last, { text, search: query.search });
      latest.value?.(query);
    };
    if (query.search === last.search) return tell();
    const timer = setTimeout(tell, SEARCH_DELAY);
    return () => clearTimeout(timer);
  });
};
