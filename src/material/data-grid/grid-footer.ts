import { Element, Modifier, pageCountOf, rememberCoroutineScope, type DataTableScope, type DataTableSelectionTools } from "../../framework.ts";
import { Button } from "../button/button.ts";
import { Pagination, TablePagination } from "../pagination/index.ts";
import { Colors, denseHeight } from "../theme/theme.ts";
import { tintOf } from "../theme/tones.ts";
import { Typography } from "../typography/typography.ts";
import type { GridTools } from "./grid-toolbar.ts";

/** Below the grid: how many rows are chosen, and the pages. */
export const GridFooter = <T>({ p, labels }: GridTools<T>, { paging, selectedCount }: DataTableScope<T>): void => {
  if (!paging) return;
  const { page, pageSize, totalItems, onPageChange, hrefFor, pageSizes = [], onPageSizeChange, labels: words } = paging;
  const bar = Modifier.css({ display: "flex", "flex-wrap": "wrap", "align-items": "center", "justify-content": "space-between", "min-height": denseHeight(52, 3), "border-top": "1px solid var(--m-grid-line)" }).color("var(--m-grid-text)");
  Element("div", { modifier: bar.overrideWith(p.parts?.footerContainer) }, () => {
    // It is there from the start, so screen readers say what comes into it.
    Typography(selectedCount && p.selectable ? labels.selected(selectedCount) : "", { variant: "body2", as: "span", modifier: Modifier.css({ margin: "0 16px" }).attr("aria-live", "polite") });
    const name = words?.navigation ?? p.caption;
    const steps = (to: number | string): string | undefined => (words ? (typeof to === "number" ? words.page(to) : words[to as "first" | "previous" | "next" | "last"]) : undefined);
    if (hrefFor) {
      return Pagination({ page, count: pageCountOf(totalItems, pageSize), hrefFor, siblingCount: paging.siblings, contentDescription: name, modifier: Modifier.padding(8), ...(words && { pageLabel: (to) => steps(to)! }) });
    }
    // The size that counts is always among the choices, or the field would be empty.
    const sizes = pageSizes.length && !pageSizes.includes(pageSize) ? [...pageSizes, pageSize].sort((a, b) => a - b) : pageSizes;
    TablePagination({
      as: "div", page, count: totalItems, rowsPerPage: pageSize, onPageChange: (to) => onPageChange?.(to), onRowsPerPageChange: onPageSizeChange, rowsPerPageOptions: onPageSizeChange ? sizes : [], contentDescription: name,
      modifier: Modifier.css({ "margin-inline-start": "auto", overflow: "visible" }), parts: { toolbar: Modifier.css({ "min-height": denseHeight(51, 3) }) }, ...(words?.pageSize && { labelRowsPerPage: words.pageSize }), ...(words && { pageLabel: (to) => steps(to)! }),
      ...(words?.range && { labelDisplayedRows: ({ from, to, count }) => words.range!(from, to, count ?? to) }),
    });
  });
};

/** What can be done with the chosen rows. */
export const SelectionBar = <T>({ p, labels }: GridTools<T>, selection: DataTableSelectionTools<T>): void => {
  const { count, totalItems, selectAll, copy, clear } = selection;
  const scope = rememberCoroutineScope();
  const bar = Modifier.css({
    display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "8px", "min-height": denseHeight(52, 2), "box-sizing": "border-box", padding: "6px 6px 6px 16px", "background-color": tintOf(p.colors?.selected ?? Colors.primaryText, "activated"),
    "border-bottom": "1px solid var(--m-grid-line)",
  }).color("var(--m-grid-text)");
  Element("div", { modifier: bar.overrideWith(p.parts?.selectionBar) }, () => {
    Typography(labels.selected(count), { variant: "body2", as: "span", modifier: Modifier.css({ "margin-inline-end": "auto" }) });
    if (selectAll) Button({ size: "small", onClick: selectAll }, () => Typography(labels.selectAll(totalItems)));
    p.selectionActions?.(selection);
    if (copy) Button({ size: "small", onClick: () => scope.launch(copy) }, () => Typography(labels.copy));
    Button({ size: "small", onClick: clear }, () => Typography(labels.clearSelection));
  });
};
