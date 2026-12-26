import { key, Modifier, Element, type Content, type ModifierChain } from "../../framework.ts";
import { Shapes } from "../theme/theme.ts";
import { Skeleton } from "../feedback/progress.ts";
import { RefreshLine } from "../loading/refresh-line.ts";
import { Text } from "../text/text.ts";

export type CellAlign = "start" | "center" | "end";
export type CellVerticalAlign = "top" | "middle" | "bottom";

/** Said with an attribute, because the rules for cards on phones have to take it back. */
export const alignment = (align: CellAlign | undefined): ModifierChain => (align && align !== "start" ? Modifier.attr("data-k-align", align) : Modifier);

/** As high as a line of text, so the table does not jump when the rows arrive. */
export const PlaceholderText = (row: number, column: number): void => {
  Skeleton({ width: ["80%", "60%", "70%"][(row + column) % 3], height: "0.9em", modifier: Modifier.margin({ vertical: "0.3em" }).widthIn({ min: 32 }) });
};

export const PlaceholderRows = (rows: number, columns: number, cell?: ModifierChain): void => {
  for (let i = 0; i < rows; i++) {
    const row = i;
    key(row, () => Element("tr", { attrs: { "aria-hidden": "true" } }, () => {
      for (let j = 0; j < columns; j++) {
        const column = j;
        key(column, () => Element("td", { modifier: cell }, () => PlaceholderText(row, column)));
      }
    }));
  }
};

/** For the cell that says that there are no rows. */
export const emptyCell = Modifier.attr("data-k-table-empty", "");

export const EmptyRow = (empty: string | Content, columns: number): void => {
  Element("tr", {}, () => {
    Element("td", { modifier: emptyCell, attrs: { colspan: columns } }, () => {
      if (typeof empty === "string") Text(empty);
      else empty();
    });
  });
};

const betweenCorners = Modifier.position("absolute", { top: 0 }).css({ "inset-inline": Shapes.medium }).zIndex(4);
/** The line of a refresh, over the straight part of the upper edge. */
export const PlateRefreshLine = (active: boolean, label: string): void => {
  if (active) Element("div", { modifier: betweenCorners }, () => RefreshLine(true, label));
};
