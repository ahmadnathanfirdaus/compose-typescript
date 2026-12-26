import type { Attachment } from "../../host/types.ts";
import type { LazyLayout } from "../../lazy/lazy-layout.ts";
import { isTextEntry } from "../../style/modifier/text-entry.ts";

const CONTROLS = "a[href],button,input,select,textarea,[tabindex]";
const CELLS = "td,th";
const PAGE = 10;

/** Which cell has the focus. Row -1 is the header. */
export interface GridPlace {
  row: number;
  column: number;
}
export interface GridSize {
  rows: number;
  columns: number;
}

/** Where a key leads, or null when it means nothing here. `isMirrored` is for right-to-left pages. */
export const nextCell = (at: GridPlace, size: GridSize, key: string, isWhole: boolean, isMirrored = false): GridPlace | null => {
  const last = { row: size.rows - 1, column: size.columns - 1 };
  const forward = isMirrored ? -1 : 1;
  const to: Record<string, GridPlace> = {
    ArrowUp: { row: at.row - 1, column: at.column }, ArrowDown: { row: at.row + 1, column: at.column },
    ArrowRight: { row: at.row, column: at.column + forward }, ArrowLeft: { row: at.row, column: at.column - forward },
    PageUp: { row: Math.max(0, at.row - PAGE), column: at.column }, PageDown: { row: at.row + PAGE, column: at.column },
    Home: { row: isWhole ? 0 : at.row, column: 0 }, End: { row: isWhole ? last.row : at.row, column: last.column },
  };
  const next = to[key];
  return next ? { row: Math.min(last.row, Math.max(-1, next.row)), column: Math.min(last.column, Math.max(0, next.column)) } : null;
};

interface GridBehavior {
  layout: LazyLayout;
  rows: number;
  columns: number;
}

const controlsIn = (cell: Element): HTMLElement[] =>
  [...cell.querySelectorAll<HTMLElement>(CONTROLS)].filter((el) => !el.matches(":disabled,input[type=hidden],[role=separator]"));

const startGrid = (table: HTMLElement, read: () => GridBehavior): (() => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  let at: GridPlace = { row: -1, column: 0 };

  /** The whole grid is one stop for the Tab key: the table until something inside has the focus. */
  const hideControls = () => {
    for (const el of table.querySelectorAll<HTMLElement>(CONTROLS)) if (el.tabIndex >= 0) el.tabIndex = -1;
  };
  const placeOf = (cell: Element): GridPlace => {
    const row = cell.parentElement as HTMLElement;
    return { row: Number(row.dataset.kRow ?? -1), column: [...row.children].indexOf(cell) };
  };
  const cellAt = ({ row, column }: GridPlace): HTMLElement | undefined => {
    const line = row < 0 ? table.querySelector("thead tr") : read().layout.elementAt(row);
    // The head of a group has fewer cells.
    return line?.children[Math.min(column, line.children.length - 1)] as HTMLElement | undefined;
  };
  const enter = (cell: HTMLElement | undefined) => {
    if (!cell) return;
    const controls = controlsIn(cell);
    // A cell with one button is that button. Fields keep the arrow keys for themselves, so they wait for Enter.
    const target = controls.length === 1 && !isTextEntry(controls[0]) && !controls[0].matches("select") ? controls[0] : cell;
    if (target === cell) cell.tabIndex = -1;
    target.focus();
  };

  table.addEventListener("focusin", (e) => {
    const target = e.target as HTMLElement;
    if (target === table) return enter(cellAt(at) ?? cellAt({ row: -1, column: 0 }));
    const cell = target.closest(CELLS);
    if (cell) at = placeOf(cell);
    table.tabIndex = -1;
  }, { signal });
  table.addEventListener("focusout", (e) => {
    if (!table.contains(e.relatedTarget as Node | null)) table.tabIndex = 0;
  }, { signal });
  table.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement;
    const cell = target.closest<HTMLElement>(CELLS);
    if (!cell || e.defaultPrevented || e.altKey || e.metaKey) return;
    // The handle for the width is no stop of its own here, so its keys work from the header with Shift.
    const handle = e.shiftKey && cell.querySelector("[role=separator]");
    if (handle && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      handle.dispatchEvent(new KeyboardEvent("keydown", { key: e.key }));
      return;
    }
    const controls = controlsIn(cell);
    const isInside = target !== cell && (controls.length > 1 || isTextEntry(target) || target.matches("select"));
    if (isInside) {
      if (e.key === "Escape") {
        e.preventDefault();
        cell.tabIndex = -1;
        cell.focus();
      }
      if (isTextEntry(target) || target.matches("select")) return;
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      const next = step && controls[controls.indexOf(target) + step * (getComputedStyle(table).direction === "rtl" ? -1 : 1)];
      if (!next) return;
      e.preventDefault();
      return next.focus();
    }
    if (target === cell && (e.key === "Enter" || e.key === "F2") && controls.length) {
      e.preventDefault();
      return controls[0].focus();
    }
    const { rows, columns } = read();
    const next = nextCell(placeOf(cell), { rows, columns }, e.key, e.ctrlKey, getComputedStyle(table).direction === "rtl");
    if (!next) return;
    e.preventDefault();
    enter(cellAt(next));
  }, { signal });

  const observer = new MutationObserver(hideControls);
  observer.observe(table, { childList: true, subtree: true });
  hideControls();
  if (!table.contains(document.activeElement)) table.tabIndex = 0;
  return () => {
    controller.abort();
    observer.disconnect();
  };
};

/** The keys of the ARIA grid pattern: arrows between cells, Enter to use what is in one, Escape to get out again. Shift with an arrow changes the width of a column. */
export const gridKeys = (value: GridBehavior): Attachment<GridBehavior> => ({ name: "gridKeys", value, setup: startGrid });
