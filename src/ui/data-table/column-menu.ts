import { Element, flushSync, Icon, Modifier, mutableStateOf, remember, rememberElementRef } from "../../framework.ts";
import { announce } from "../../building-blocks/index.ts";
import { IconButton } from "../button/button.ts";
import { DropdownMenu } from "../overlay/dropdown-menu.ts";
import { DropdownMenuItem } from "../overlay/menu-items.ts";
import { Text } from "../text/text.ts";
import type { PlacedColumn } from "./column-layout.ts";
import { movedNextTo } from "./column-order.ts";
import type { TableContext } from "./table-context.ts";
import type { DataColumn } from "./types.ts";

const DOTS = "M12 5.5v.01M12 12v.01M12 18.5v.01";

/** Puts a column next to another, and says where it is now. */
export const moveColumn = <T>({ p, state, labels, tools }: TableContext<T>, columns: readonly PlacedColumn<T>[], id: string, target: string, side: "before" | "after", near: Element): void => {
  const shown = columns.slice(tools.length).map((placed) => placed.id);
  state.setOrder(movedNextTo(p.columns.map((c) => c.id), id, target, side));
  flushSync();
  const { header } = p.columns.find((c) => c.id === id)!;
  announce(near, labels.columnMoved?.(header, movedNextTo(shown, id, target, side).indexOf(id) + 1, shown.length), "polite");
};

/** What can be done with a column. The same as with dragging its head, for the keyboard, and more. */
export const ColumnMenu = <T>(c: TableContext<T>, columns: readonly PlacedColumn<T>[], column: DataColumn<T>): void => {
  const { state, labels, isServer } = c;
  const isOpen = remember(() => mutableStateOf(false));
  const button = rememberElementRef();
  const close = () => { isOpen.value = false; };
  const shown = columns.filter((x) => x.column);
  // Pinned columns stay among each other, or they would not be at the edge anymore.
  const beside = shown.filter((x) => x.pin === column.pin);
  const at = beside.findIndex((x) => x.id === column.id);
  const canGroup = column.groupable === true && !isServer && column.value !== undefined;
  const canHide = column.hideable !== false && shown.length > 1;
  if (column.movable === false && column.pinnable === false && !canHide && !canGroup) return;

  const item = (label: string, onClick: () => void, enabled = true) => DropdownMenuItem({
    enabled,
    onClick: () => {
      close();
      onClick();
      flushSync();
      // Moving an element on the page takes its focus away, and a hidden column has none to give back.
      const focused = button.current?.isConnected ? button.current : null;
      focused?.focus({ preventScroll: true });
      focused?.closest("th")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    },
  }, () => Text(label));
  const move = (step: 1 | -1) => {
    const target = beside[at + step];
    if (target) moveColumn(c, columns, column.id, target.id, step === 1 ? "after" : "before", button.current!);
  };

  // CSS puts it at the end of the head, or at the start where the names are at the end.
  Element("div", { attrs: { "data-k-column-menu": "" } }, () => {
    IconButton({
      contentDescription: labels.columnMenu!(column.header), size: 28, onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.ref(button).attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }),
    }, () => Icon(DOTS, { size: 18, strokeWidth: 3 }));
    DropdownMenu({ expanded: isOpen.value, onDismissRequest: close, label: labels.columnMenu!(column.header), align: "end" }, () => {
      if (column.movable !== false) {
        item(labels.moveToStart!, () => move(-1), at > 0);
        item(labels.moveToEnd!, () => move(1), at < beside.length - 1);
      }
      if (column.pinnable !== false) {
        if (column.pin !== "start") item(labels.pinToStart!, () => state.setPin(column.id, "start"));
        if (column.pin !== "end") item(labels.pinToEnd!, () => state.setPin(column.id, "end"));
        if (column.pin) item(labels.unpin!, () => state.setPin(column.id, null));
      }
      if (canGroup) {
        const isGrouped = state.groupBy === column.id;
        item(isGrouped ? labels.ungroup! : labels.groupBy!, () => state.setGroupBy(isGrouped ? null : column.id));
      }
      if (canHide) {
        item(labels.hideColumn!, () => {
          const frame = button.current?.closest<HTMLElement>("[data-k-dt-box]");
          state.setHidden(column.id, true);
          flushSync();
          frame?.querySelector<HTMLElement>("[data-k-column-menu] button")?.focus();
        });
      }
    });
  });
};
