import { BasicPage, BasicPagination, Element, key, Modifier, rememberId, touchTarget, type WithModifier } from "../../framework.ts";
import { CHEVRON_LEFT, CHEVRON_RIGHT, FIRST_PAGE, LAST_PAGE } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { Select } from "../select/select.ts";
import { ripple } from "../press/ripple.ts";
import { cellModifier } from "../table/table-cell.ts";
import { LocalTable } from "../table/local-table.ts";
import { Colors, createTransition, dense, denseHeight } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";
import { variantModifier } from "../typography/typography.ts";
import type { PageLabel, PageStep } from "./pagination.ts";
import { useArrowCss } from "./pagination-item.ts";

export interface DisplayedRows {
  from: number;
  to: number;
  /** undefined while nobody knows how many there are. */
  count: number | undefined;
  page: number;
}
export interface TablePaginationDefaults extends Look<"container" | "content" | "border", "toolbar" | "selectLabel" | "select" | "displayedRows" | "actions"> {
  /** Sizes to choose from. With one or none there is no choice. Default: [10, 25, 50, 100] */
  rowsPerPageOptions?: readonly number[];
  /** An arrow to the first page. */
  showFirstButton?: boolean;
  /** An arrow to the last page. */
  showLastButton?: boolean;
  /** Default: "Rows per page:" */
  labelRowsPerPage?: string;
  /** Default: "1–10 of 97" */
  labelDisplayedRows?: (rows: DisplayedRows) => string;
  /** Says for people who cannot see it what an arrow does. Default: "Go to next page" */
  pageLabel?: PageLabel;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { tablePagination: TablePaginationDefaults }
}
export interface TablePaginationProps extends WithModifier, TablePaginationDefaults {
  /** "td" for a row of a TableFooter, and "div" for below a table. Default: "td" */
  as?: "td" | "div";
  /** How many columns the cell covers. Default: all of them */
  colSpan?: number;
  /** The page that is open. The first one is 1. */
  page: number;
  /** How many rows there are on all pages. Leave it out while nobody knows. */
  count?: number;
  /** How many rows are on a page. */
  rowsPerPage: number;
  /** Runs with the page that an arrow leads to. */
  onPageChange: (page: number) => void;
  /** Runs with another number of rows. Go back to the first page there, because the open one may be gone. */
  onRowsPerPageChange?: (rowsPerPage: number) => void;
  /** false switches the arrows and the choice off. */
  enabled?: boolean;
  /** Name of the arrows for screen readers. Default: "table pagination" */
  contentDescription?: string;
}

/** Digits in groups of three, in English. No locale of the system, or the exported page would differ from the one in the browser. */
const grouped = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
const ENGLISH = ({ from, to, count }: DisplayedRows): string => `${grouped(from)}–${grouped(to)} of ${count === undefined ? `more than ${grouped(to)}` : grouped(count)}`;
const ICONS: Record<PageStep, string> = { first: FIRST_PAGE, previous: CHEVRON_LEFT, next: CHEVRON_RIGHT, last: LAST_PAGE };
/** As an IconButton. */
const arrowLook = () => Modifier.css({ display: "inline-flex", position: "relative", padding: dense(8), "border-radius": "50%", "background-color": "transparent", cursor: "pointer" }).attr("data-m-page-arrow", "")
  .transition(createTransition("background-color", { duration: "shortest" })).hover((at) => at.css({ "background-color": Colors.actionHover }))
  .disabled((at) => at.color(Colors.actionDisabled).css({ "background-color": "transparent", cursor: "default" })).then(ripple({ centered: true })).then(touchTarget());

/**
 * Says below a table which rows are shown, with arrows to the others and a choice of how many are on a page.
 *
 *   TableFooter(() => TableRow(() => TablePagination({ page, count: orders.length, rowsPerPage, onPageChange, onRowsPerPageChange })));
 */
export const TablePagination = (props: TablePaginationProps): void => {
  const p = { ...props, ...lookFor("tablePagination", props) };
  const {
    as = "td", page, count, rowsPerPage, rowsPerPageOptions = [10, 25, 50, 100], onPageChange, onRowsPerPageChange, enabled = true, labelRowsPerPage = "Rows per page:", labelDisplayedRows = ENGLISH,
    pageLabel = (to) => `Go to ${to} page`, colors, parts = {},
  } = p;
  const id = rememberId("rows-per-page");
  useArrowCss();
  const last = count === undefined ? undefined : Math.max(1, Math.ceil(count / rowsPerPage));
  const from = count === 0 ? 0 : (page - 1) * rowsPerPage + 1;
  const to = Math.min(count ?? Infinity, page * rowsPerPage);
  const text = variantModifier("body2").css({ "flex-shrink": "0", margin: "0" });
  const cell = as === "td" ? cellModifier({ colors }, "body", LocalTable.current) : variantModifier("body2").color(colors?.content ?? Colors.textPrimary).css(colors?.container ? { "background-color": colors.container } : {});

  const steps: PageStep[] = [p.showFirstButton && "first", "previous", "next", p.showLastButton && "last"].filter((step) => step !== false && step !== undefined) as PageStep[];

  Element(as, {
    modifier: cell.css({ overflow: "auto", padding: "0" }).overrideWith(lookModifier(p)).overrideWith(p.modifier), attrs: as === "td" ? { colspan: p.colSpan ?? 1000 } : {},
  }, () => {
    // On a phone the arrows go below the rest. Cut off, nobody would find them.
    const toolbar = Modifier.css({ position: "relative", display: "flex", "flex-wrap": "wrap", "justify-content": "flex-end", "align-items": "center", "min-height": denseHeight(52, 3), "padding-inline-start": "16px", "padding-inline-end": "2px" }).sm((at) => at.css({ "padding-inline-start": "24px" }));
    Element("div", { modifier: toolbar.overrideWith(parts.toolbar) }, () => InheritText(() => {
      Element("div", { modifier: Modifier.css({ flex: "1 1 0" }) });
      if (rowsPerPageOptions.length > 1) {
        Element("p", { modifier: text.overrideWith(parts.selectLabel), attrs: { id, "aria-hidden": "true" }, text: labelRowsPerPage });
        Select({
          label: labelRowsPerPage, hiddenLabel: true, variant: "standard", disableUnderline: true, enabled, value: String(rowsPerPage), onValueChange: (value) => onRowsPerPageChange?.(Number(value)),
          options: rowsPerPageOptions.map((size) => ({ value: String(size), label: String(size) })), textStyle: { fontSize: "inherit" }, colors: { content: "inherit" },
          modifier: Modifier.css({ "flex-shrink": "0" }).margin({ left: 8, right: 32 }).overrideWith(parts.select),
          // The field is narrower than its longest number needs in the list.
          parts: { list: Modifier.css({ "min-width": "max-content" }), field: Modifier.focusWithin((at) => at.css({ "background-color": Colors.actionFocus })), input: Modifier.css({ width: `${String(rowsPerPage).length}ch`, "text-align": "end", "padding-inline-start": "8px", "font-size": "inherit" }) },
        });
      }
      Element("p", { modifier: text.overrideWith(parts.displayedRows), text: labelDisplayedRows({ from, to: Number.isFinite(to) ? to : page * rowsPerPage, count, page }) });
      BasicPagination({
        label: p.contentDescription ?? "table pagination", page, pageCount: last ?? page + 1, onPageChange, enabled, modifier: Modifier.css({ "flex-shrink": "0", "margin-inline-start": "20px" }).overrideWith(parts.actions),
        listModifier: Modifier.css({ padding: "0", margin: "0", "list-style": "none" }),
      }, () => {
        for (const step of steps) key(step, () => BasicPage({ to: step, label: pageLabel(step, false), modifier: arrowLook() }, () => SvgIcon(ICONS[step])));
      });
    }));
  });
};
