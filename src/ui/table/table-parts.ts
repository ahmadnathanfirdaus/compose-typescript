import { key, type Content } from "../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors } from "../../style/theme.ts";
import { Element } from "../element.ts";
import { Skeleton } from "../feedback/progress.ts";
import { Text } from "../text/text.ts";

export type CellAlign = "start" | "center" | "end";
export type CellVerticalAlign = "top" | "middle" | "bottom";

export const cellModifier = (align: CellAlign = "start", vertical: CellVerticalAlign = "top"): ModifierChain =>
  Modifier.padding({ horizontal: 12, vertical: 12 }).css({ "text-align": align, "border-bottom": `1px solid ${Colors.outline}`, "vertical-align": vertical });

export const PlaceholderRows = (rows: number, columns: number): void => {
  for (let i = 0; i < rows; i++) {
    const row = i;
    key(row, () => Element("tr", { attrs: { "aria-hidden": "true" } }, () => {
      for (let j = 0; j < columns; j++) {
        const column = j;
        key(column, () => Element("td", { modifier: cellModifier() }, () => {
          // As high as a line of text, so the table does not jump when the rows arrive.
          Skeleton({ width: ["80%", "60%", "70%"][(row + column) % 3], height: "0.9em", modifier: Modifier.margin({ vertical: "0.3em" }).widthIn({ min: 32 }) });
        }));
      }
    }));
  }
};

export const EmptyRow = (empty: string | Content, columns: number): void => {
  Element("tr", {}, () => {
    Element("td", { modifier: cellModifier().padding({ vertical: 32 }).css({ "text-align": "center" }), attrs: { colspan: columns } }, () => {
      if (typeof empty === "string") Text(empty, { color: Colors.muted });
      else empty();
    });
  });
};
