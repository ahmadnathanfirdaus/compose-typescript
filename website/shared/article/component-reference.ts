import { Arrangement, Column, Element, Modifier, Row, key } from "compose-typescript";
import { Text } from "../text.ts";
import type { ComponentReference, OptionRow } from "../content/blocks.ts";
import { DocsColors, MONO, Type } from "../theme.ts";
import { FoldMark } from "./fold-mark.ts";
import { Heading } from "./heading.ts";
import { InlineText } from "./inline.ts";
import { DocBlocks } from "./blocks.ts";

/** One component as its types describe it: how to call it, its comment, and every option. */
export const ComponentDetails = (id: string, c: ComponentReference) => {
  Column({ as: "section", modifier: Modifier.fillMaxWidth().padding({ top: 20 }).attrs({ "aria-labelledby": id, "data-component": c.name }), verticalArrangement: Arrangement.spacedBy(14) }, () => {
    Heading({ id, level: 3, text: c.name, isCode: true });
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy("4px 20px") }, () => {
      Text(c.call, { as: "code", fontFamily: MONO, fontSize: "0.875rem" });
      Text(`from "${c.from}"`, { fontFamily: MONO, fontSize: "0.875rem", color: DocsColors.quiet });
    });
    DocBlocks(c.doc);
    for (const table of c.tables) key(table.title, () => FoldingTable(table.title, `${table.title} of ${c.name}`, table.rows));
  });
};

const line = `1px solid ${DocsColors.line}`;
const cell = Modifier.css({ "text-align": "start", "vertical-align": "top", "border-bottom": line, "overflow-wrap": "anywhere" }).padding({ vertical: 10, horizontal: 0 });

/** More rows than this are folded away, except for the ones that everyone needs. */
const MAX_ROWS = 14;

const FoldingTable = (title: string, label: string, rows: readonly OptionRow[]) => {
  const required = rows.filter((row) => row.required);
  if (rows.length <= MAX_ROWS) return OptionTable(title, label, rows);
  if (required.length) OptionTable(title, `Required ${label.charAt(0).toLowerCase()}${label.slice(1)}`, required);
  Element("details", { modifier: Modifier.fillMaxWidth() }, () => {
    Element("summary", { modifier: Modifier.color(DocsColors.link).padding({ vertical: 10 }).css({ display: "flex", "align-items": "center", gap: "6px" }) }, () => {
      Text(`${rows.length - required.length} more options`, { style: Type.ui, fontWeight: 500 });
      FoldMark();
    });
    OptionTable(title, label, rows.filter((row) => !row.required));
  });
};

const OptionTable = (title: string, label: string, rows: readonly OptionRow[]) => {
  Element("table", { attrs: { "aria-label": label }, modifier: Modifier.fillMaxWidth().css({ "table-layout": "fixed", "border-top": line, "border-collapse": "collapse" }) }, () => {
    Element("thead", {}, () => Element("tr", {}, () => {
      Element("th", { attrs: { scope: "col" }, modifier: cell.width("38%").md((m) => m.width("34%")).padding({ right: 16 }) }, () => Text(title === "Options" ? "Option" : "Argument", { style: Type.small, fontWeight: 600, color: DocsColors.quiet }));
      Element("th", { attrs: { scope: "col" }, modifier: cell }, () => Text("Type and meaning", { style: Type.small, fontWeight: 600, color: DocsColors.quiet }));
    }));
    Element("tbody", {}, () => {
      for (const row of rows) key(row.name, () => Option(row));
    });
  });
};

const Option = (row: OptionRow) => {
  Element("tr", {}, () => {
    Element("th", { attrs: { scope: "row" }, modifier: cell.padding({ right: 16 }).css({ "font-weight": "400" }) }, () => {
      Text(row.name, { as: "code", fontFamily: MONO, fontSize: "0.8125rem", fontWeight: 600 });
      if (row.required) Text("required", { style: Type.small, color: DocsColors.quiet, modifier: Modifier.css({ display: "block" }) });
    });
    Element("td", { modifier: cell }, () => {
      Text(row.type, { as: "code", fontFamily: MONO, fontSize: "0.8125rem", color: DocsColors.quiet });
      if (row.doc.length) {
        Element("p", { modifier: Modifier.css({ "font-size": Type.ui.fontSize, "line-height": "1.5" }).padding({ top: 2 }) }, () => InlineText(row.doc));
      }
    });
  });
};
