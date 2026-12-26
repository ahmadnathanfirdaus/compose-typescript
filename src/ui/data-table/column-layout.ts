import type { DataColumn } from "./types.ts";

export const DEFAULT_MIN_WIDTH = 120;
/** The menu in a head takes room from the name. */
const MENU_WIDTH = 32;
/** A column with one checkbox or button. */
export const TOOL_WIDTH = 48;

/** One column as it is laid out. Tool columns hold the checkbox or the button for the details. */
export interface PlacedColumn<T> {
  id: string;
  column: DataColumn<T> | null;
  /** px, or null for an equal share of what is left. */
  width: number | null;
  minWidth: number;
  pin?: "start" | "end";
  /** px from the side it is pinned to. */
  inset: number;
}
export interface ColumnLayout<T> {
  columns: PlacedColumn<T>[];
  /** Below this width the table scrolls sideways. */
  minWidth: number;
  /** All widths are known, so the table does not grow to fill its place. */
  isFixed: boolean;
}

export const minWidthOf = <T>(column: DataColumn<T>, hasMenu = false): number =>
  Math.min(column.minWidth ?? DEFAULT_MIN_WIDTH + (hasMenu ? MENU_WIDTH : 0), column.width ?? Infinity);

/** Which columns show, in which order, and how wide: those pinned to the start first, those pinned to the end last. */
export const layOutColumns = <T>(
  columns: readonly DataColumn<T>[], options: { hidden: (column: DataColumn<T>) => boolean; widths: Readonly<Record<string, number>>; tools: readonly string[]; hasMenu?: boolean },
): ColumnLayout<T> => {
  const shown = columns.filter((c) => !options.hidden(c));
  const side = (pin: "start" | "end" | undefined) => shown.filter((c) => c.pin === pin);
  const hasPinned = side("start").length > 0;
  const place = (column: DataColumn<T>): PlacedColumn<T> => {
    const minWidth = minWidthOf(column, options.hasMenu);
    // What sticks to a side has to know the width of what is before it.
    const width = options.widths[column.id] ?? column.width ?? (column.pin ? Math.max(160, minWidth) : null);
    return { id: column.id, column, width: width === null ? null : Math.max(minWidth, width), minWidth, pin: column.pin, inset: 0 };
  };
  const placed: PlacedColumn<T>[] = [
    // Tools stay with the names of the rows.
    ...options.tools.map((id): PlacedColumn<T> => ({ id, column: null, width: TOOL_WIDTH, minWidth: TOOL_WIDTH, pin: hasPinned ? "start" : undefined, inset: 0 })),
    ...side("start").map(place), ...side(undefined).map(place), ...side("end").map(place),
  ];
  let inset = 0;
  for (const c of placed) if (c.pin === "start") [c.inset, inset] = [inset, inset + c.width!];
  inset = 0;
  for (const c of placed.toReversed()) if (c.pin === "end") [c.inset, inset] = [inset, inset + c.width!];

  const flexible = placed.filter((c) => c.width === null);
  const fixed = placed.reduce((sum, c) => sum + (c.width ?? 0), 0);
  return { columns: placed, minWidth: fixed + flexible.length * Math.max(0, ...flexible.map((c) => c.minWidth)), isFixed: !flexible.length };
};
