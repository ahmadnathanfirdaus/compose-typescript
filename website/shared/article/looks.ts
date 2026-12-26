import { Column, Element, Modifier, key } from "compose-typescript";
import { Text } from "../text.ts";
import type { LookReference } from "../content/blocks.ts";
import { DocsColors, MONO, Type } from "../theme.ts";
import { InlineCode, InlineText } from "./inline.ts";

const line = `1px solid ${DocsColors.line}`;
const cell = Modifier.css({ "text-align": "start", "vertical-align": "top", "border-bottom": line, "overflow-wrap": "anywhere" }).padding({ vertical: 8, right: 16, left: 0 });

/** The names that a theme, `colors`, and `parts` take, with what each of them is. */
export const Looks = (looks: readonly LookReference[]) => {
  Column({ modifier: Modifier.fillMaxWidth().css({ gap: "36px" }), horizontalAlignment: "stretch" }, () => {
    for (const look of looks) key(look.name, () => LookDetails(look));
  });
};

const LookDetails = (look: LookReference) => {
  const id = `look-${look.name}`;
  const hasNames = look.colors.length + look.parts.length > 0;
  Element("section", { attrs: { "aria-labelledby": id, "data-look": look.name } }, () => {
    Text(look.name, { as: "h3", fontFamily: MONO, fontSize: "1rem", fontWeight: 600, modifier: Modifier.id(id) });
    Element("p", { modifier: Modifier.css({ "font-size": Type.ui.fontSize, "line-height": "1.55" }).color(DocsColors.quiet).padding({ top: 4, bottom: 10 }) }, () => {
      if (look.doc.length) { InlineText(look.doc); Text(" "); }
      if (!look.options.length) return Text("It has no `shape`, `textStyle`, or `contentPadding`.".replaceAll("`", ""));
      Text(hasNames ? "Next to these it takes " : "It takes ");
      look.options.forEach((option, i) => key(option, () => {
        if (i) Text(i === look.options.length - 1 ? " and " : ", ");
        InlineCode(option);
      }));
      Text(".");
    });
    if (!hasNames) return;
    Element("table", { attrs: { "aria-label": `Colors and parts of ${look.name}` }, modifier: Modifier.fillMaxWidth().css({ "table-layout": "fixed", "border-collapse": "collapse", "border-top": line }) }, () => {
      Group("colors", look.colors);
      Group("parts", look.parts);
    });
  });
};

const Group = (title: string, rows: LookReference["colors"]) => {
  if (!rows.length) return;
  Element("tbody", {}, () => {
    rows.forEach((row, i) => key(row.name, () => Element("tr", {}, () => {
      // One name for all rows of a kind. A screen reader says it with each of them.
      if (!i) Element("th", { attrs: { scope: "rowgroup", rowspan: rows.length }, modifier: cell.width("5.5rem").color(DocsColors.quiet).css({ "font-weight": "400" }) }, () => Text(title, { fontFamily: MONO, fontSize: "0.8125rem" }));
      Element("th", { attrs: { scope: "row" }, modifier: cell.width("34%").css({ "font-weight": "400" }) }, () => Text(row.name, { as: "code", fontFamily: MONO, fontSize: "0.8125rem", fontWeight: 600 }));
      Element("td", { modifier: cell.css({ "font-size": Type.ui.fontSize, "line-height": "1.5" }) }, () => InlineText(row.doc));
    })));
  });
};
