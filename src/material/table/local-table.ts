import { compositionLocalOf } from "../../framework.ts";
import type { Look } from "../look/customize.ts";

export type CellPadding = "normal" | "checkbox" | "none";
export type TableSize = "small" | "medium";
/** What a table says to its cells. */
export interface TableState {
  size: TableSize;
  padding: CellPadding;
  stickyHeader: boolean;
  look: Pick<Look<"content" | "border">, "colors" | "contentPadding" | "textStyle">;
}
export const LocalTable = compositionLocalOf<TableState>(() => ({ size: "medium", padding: "normal", stickyHeader: false, look: {} }));
export type TableSection = "head" | "body" | "footer";
export const LocalSection = compositionLocalOf<TableSection>(() => "body");
