import { key } from "../../runtime/composer.ts";
import { Element } from "../../foundation/element.ts";
import { Modifier } from "../../style/modifier.ts";
import { visuallyHidden } from "../../foundation/announcement.ts";
import { LocalChart } from "./chart-context.ts";

/** With many series it is wider than a phone. Safari needs a Tab stop to scroll it from the keyboard, and only while there is something to scroll. */
const scrollsSideways = Modifier.attach({
  name: "chart-table", value: null,
  setup: (box) => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { if (box.scrollWidth > box.clientWidth + 1) box.setAttribute("tabindex", "0"); else box.removeAttribute("tabindex"); });
    observer.observe(box);
    return () => observer.disconnect();
  },
});

/** Internal: the same values as a table, for people who cannot see the shapes, and for everybody who wants the numbers. */
export const DataTable = (): void => {
  const { props, model } = LocalChart.current;
  const { texts, cellModifier, table = "hidden", contentDescription } = props;
  if (table === "none" || model.isEmpty) return;
  const { header, rows, total } = model.table(props.mostTableRows ?? 100);
  const shortened = rows.length < total && texts?.shortened?.(rows.length, total);
  const draw = () => Element("table", { modifier: props.tableModifier }, () => {
    Element("caption", { text: shortened ? `${contentDescription}. ${shortened}` : contentDescription });
    Element("thead", {}, () => Element("tr", {}, () => {
      header.forEach((given, i) => key(i, () => {
        const text = i ? given : texts?.category ?? given;
        // A header that says nothing is only a corner.
        if (text) Element("th", { modifier: cellModifier, attrs: { scope: "col" }, text });
        else Element("td", { modifier: cellModifier });
      }));
    }));
    Element("tbody", {}, () => {
      rows.forEach(([name, ...cells], row) => key(row, () => Element("tr", {}, () => {
        Element("th", { modifier: cellModifier, attrs: { scope: "row" }, text: name });
        cells.forEach((text, i) => key(i, () => Element("td", { modifier: cellModifier, text: text || (texts?.noValue ?? "–") })));
      })));
    });
  });
  if (table === "visible") Element("div", { modifier: scrollsSideways, attrs: { "data-k-chart-table": "" } }, draw);
  else Element("div", { modifier: visuallyHidden }, draw);
};
