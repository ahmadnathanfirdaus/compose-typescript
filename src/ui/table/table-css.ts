import { mix, widgetCss, type TextStyle } from "../../framework.ts";
import { textCss } from "../../building-blocks/index.ts";
import { Colors, Shapes, Sizes, Typography } from "../theme/theme.ts";

/** A text style as declarations, for rules. */
export const textRule = (style: TextStyle): string => Object.entries(textCss({ style })).map(([name, value]) => `${name}:${value}`).join(";");

/** Only the table of this frame, not another one in a cell of it. */
export const TABLE = "[data-k-table]>table";
export const ROW = `${TABLE}>:is(thead,tbody,tfoot)>tr`;
export const CELL = `${ROW}>:is(td,th)`;
export const HEAD_CELL = `${TABLE}>thead>tr>th`;

/** The colors of a table are variables of its frame, so a cell needs no class of its own. */
export const tableColor = (name: string): string => `var(--k-table-${name})`;
export const tableColors = (colors: object = {}): Record<string, string> =>
  Object.fromEntries(Object.entries(colors as Record<string, string | undefined>).flatMap(([name, value]) => (value === undefined ? [] : [[`--k-table-${name}`, value]])));

const DEFAULTS = tableColors({
  container: Colors.surface, content: Colors.onSurface, label: Colors.muted, headerContainer: tableColor("container"), border: Colors.outline,
  selected: Colors.selected, indicator: Colors.primary, hover: mix(tableColor("content"), 4, tableColor("container")),
});

/**
 * Rules rather than classes on every cell: a table has many of them. They are in the lowest layer, so a modifier from outside
 * always wins, in every state.
 */
export const usePlateCss = widgetCss("table", [
  // Every frame says all of them, so a table inside a table does not get the colors of the first. A row is as high as a key,
  // and with normal density it has a little more air.
  `[data-k-table]{${Object.entries(DEFAULTS).map((d) => d.join(":")).join(";")};` +
    `--k-table-y:calc((${Sizes.control} - 1lh) / 2 + (${Sizes.control} - 34px) / 5);` +
    `background:${tableColor("container")};color:${tableColor("content")};border-radius:${Shapes.medium};overflow-x:auto;overscroll-behavior-x:contain}`,
  `${TABLE}{border-collapse:separate;border-spacing:0;font-variant-numeric:tabular-nums}`,
  `${TABLE}>caption{padding:12px 12px 4px;text-align:start;${textRule(Typography.label)};line-height:1.25rem;color:${tableColor("label")}}`,
  `${CELL}{padding:var(--k-table-y) 12px;text-align:start;vertical-align:top;font-weight:400;overflow-wrap:break-word}`,
  `[data-k-table][data-k-valign=middle]>table>tbody>tr>*{vertical-align:middle}[data-k-table][data-k-valign=bottom]>table>tbody>tr>*{vertical-align:bottom}`,
  `${CELL}[data-k-align=center]{text-align:center}${CELL}[data-k-align=end]{text-align:end}`,
  // Lines are between rows only, so the last one ends with the plate.
  `${TABLE}>tbody>tr+tr>*,${TABLE}>tfoot>tr>*{border-top:1px solid ${tableColor("border")}}`,
  `${TABLE}>thead>tr{background:${tableColor("headerContainer")}}`,
  `${HEAD_CELL}{height:calc(${Sizes.control} + 1px);padding-block:0;vertical-align:middle;border-bottom:1px solid ${tableColor("border")};${textRule(Typography.labelSmall)};color:${tableColor("label")}}`,
  `${TABLE}>tfoot>tr>:is(td,th){font-weight:600}`,
  `${CELL}[data-k-table-empty]{padding:32px 16px;text-align:center;color:${tableColor("label")}}`,
]);
