import { rememberCoroutineScope, Alignment, Arrangement, Modifier, Row, type DataTableLabels, type DataTableSelectionTools } from "../../framework.ts";
import { Colors, Shapes, Sizes, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { Text } from "../text/text.ts";
import type { DataTableProps } from "./types.ts";

/** The color of the rows it is about. */
const bar = Modifier.fillMaxWidth().color(Colors.onSurface).borderRadius(Shapes.medium).heightIn({ min: Sizes.control }).padding({ horizontal: 12, vertical: 4 });

/** What can be done with the selected rows. */
export const SelectionBar = <T>(p: DataTableProps<T>, labels: DataTableLabels, selection: DataTableSelectionTools<T>): void => {
  const { count, totalItems, selectAll, copy, clear } = selection;
  const scope = rememberCoroutineScope();
  Row({
    modifier: bar.background(p.colors?.selected ?? Colors.selected).overrideWith(p.parts?.selectionBar),
    wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End),
  }, () => {
    Text(labels.selected(count), { style: Typography.label, modifier: Modifier.css({ "margin-inline-end": "auto" }) });
    if (selectAll) Button({ variant: "text", size: "small", onClick: selectAll }, () => Text(labels.selectAll(totalItems)));
    p.selectionActions?.(selection);
    if (copy) Button({ variant: "text", size: "small", onClick: () => scope.launch(copy) }, () => Text(labels.copy));
    Button({ variant: "text", size: "small", onClick: clear }, () => Text(labels.clearSelection));
  });
};
