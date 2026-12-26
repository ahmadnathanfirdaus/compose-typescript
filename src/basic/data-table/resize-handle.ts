import { Element } from "../../foundation/element.ts";
import { minWidthOf } from "./column-layout.ts";
import type { DataTableState } from "./data-table-state.ts";
import type { DataColumn } from "./types.ts";

const STEP = 16;
const MAX_WIDTH = 2000;

export interface ResizeHandleProps<T> {
  column: DataColumn<T>;
  state: DataTableState;
  label: string;
  hasMenu?: boolean;
}
/** Drag it, or use the arrow keys. Double-click or Home gives the column its first width back. */
export const ResizeHandle = <T>({ column, state, label, hasMenu }: ResizeHandleProps<T>): void => {
  const min = minWidthOf(column, hasMenu);
  const width = state.widths[column.id] ?? column.width;
  const set = (next: number) => state.setWidth(column.id, Math.min(MAX_WIDTH, Math.max(min, next)));
  const isMirrored = (el: HTMLElement) => getComputedStyle(el).direction === "rtl";
  const widthNow = (el: HTMLElement) => el.closest("th")!.getBoundingClientRect().width;

  Element("span", {
    attrs: {
      "data-k-resize": "", role: "separator", tabindex: 0, "aria-orientation": "vertical", "aria-label": label,
      "aria-valuemin": min, "aria-valuemax": MAX_WIDTH, "aria-valuenow": Math.round(width ?? min),
    },
    on: {
      pointerdown: (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        const handle = e.currentTarget;
        const [startX, startWidth] = [e.clientX, widthNow(handle)];
        const direction = isMirrored(handle) ? -1 : 1;
        const controller = new AbortController();
        const { signal } = controller;
        const stop = () => {
          controller.abort();
          handle.removeAttribute("data-k-active");
        };
        handle.setPointerCapture(e.pointerId);
        handle.setAttribute("data-k-active", "");
        handle.addEventListener("pointermove", (move: PointerEvent) => set(startWidth + (move.clientX - startX) * direction), { signal });
        for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) handle.addEventListener(type, stop, { signal });
      },
      // The header below it would sort.
      click: (e) => e.stopPropagation(),
      dblclick: () => state.setWidth(column.id, null),
      keydown: (e) => {
        const step = { ArrowRight: STEP, ArrowLeft: -STEP }[e.key];
        if (e.key === "Home") state.setWidth(column.id, null);
        else if (step) set(widthNow(e.currentTarget) + (isMirrored(e.currentTarget) ? -step : step));
        else return;
        e.preventDefault();
        e.stopPropagation();
      },
    },
  });
};
