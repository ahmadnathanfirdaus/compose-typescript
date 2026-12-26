import type { ElementRef } from "../../host/types.ts";
import { flushSync } from "../../runtime/composer.ts";
import { announce } from "../text/live-region.ts";
import type { PlacedColumn } from "./column-layout.ts";
import { movedNextTo } from "./column-order.ts";
import type { DataTableColumnAction } from "./data-table-scope.ts";
import type { TableContext } from "./table-context.ts";
import type { DataColumn } from "./types.ts";

/** Puts a column next to another, and says where it is now. */
export const moveColumn = <T>({ p, state, labels, tools }: TableContext<T>, columns: readonly PlacedColumn<T>[], id: string, target: string, side: "before" | "after", near: Element): void => {
  const shown = columns.slice(tools.length).map((placed) => placed.id);
  state.setOrder(movedNextTo(p.columns.map((c) => c.id), id, target, side));
  flushSync();
  const { header } = p.columns.find((c) => c.id === id)!;
  announce(near, labels.columnMoved?.(header, movedNextTo(shown, id, target, side).indexOf(id) + 1, shown.length), "polite");
};

/** What can be done with a column. The same as with dragging its head, for the keyboard, and more. `button` opens the menu with them. */
export const actionsFor = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[], column: DataColumn<T>, button: ElementRef): DataTableColumnAction[] => {
  const { state, labels, isServer } = c;
  const { id } = column;
  const shown = columns.filter((x) => x.column);
  // Pinned columns stay among each other, or they would not be at the edge anymore.
  const beside = shown.filter((x) => x.pin === column.pin);
  const at = beside.findIndex((x) => x.id === id);

  const actions: DataTableColumnAction[] = [];
  const add = (name: DataTableColumnAction["name"], label: string | undefined, act: () => void, enabled = true) => actions.push({
    name, label: label!, enabled,
    run: () => {
      act();
      flushSync();
      // Moving an element on the page takes its focus away, and a hidden column has none to give back.
      const focused = button.current?.isConnected ? button.current : null;
      focused?.focus({ preventScroll: true });
      focused?.closest("th")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    },
  });
  const move = (step: 1 | -1) => {
    const target = beside[at + step];
    if (target) moveColumn(c, columns, id, target.id, step === 1 ? "after" : "before", button.current!);
  };

  if (column.movable !== false) {
    add("moveToStart", labels.moveToStart, () => move(-1), at > 0);
    add("moveToEnd", labels.moveToEnd, () => move(1), at < beside.length - 1);
  }
  if (column.pinnable !== false) {
    if (column.pin !== "start") add("pinToStart", labels.pinToStart, () => state.setPin(id, "start"));
    if (column.pin !== "end") add("pinToEnd", labels.pinToEnd, () => state.setPin(id, "end"));
    if (column.pin) add("unpin", labels.unpin, () => state.setPin(id, null));
  }
  if (column.groupable === true && !isServer && column.value !== undefined) {
    const isGrouped = state.groupBy === id;
    add(isGrouped ? "ungroup" : "groupBy", isGrouped ? labels.ungroup : labels.groupBy, () => state.setGroupBy(isGrouped ? null : id));
  }
  if (column.hideable !== false && shown.length > 1) {
    add("hide", labels.hideColumn, () => {
      const frame = button.current?.closest<HTMLElement>("[data-k-dt-box]");
      state.setHidden(id, true);
      flushSync();
      frame?.querySelector<HTMLElement>("[data-k-column-menu] button")?.focus();
    });
  }
  return actions;
};
