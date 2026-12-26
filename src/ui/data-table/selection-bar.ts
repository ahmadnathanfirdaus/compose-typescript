import { rememberCoroutineScope, remember, mutableStateOf, Alignment, Arrangement, Modifier, Row, Announcement } from "../../framework.ts";
import { copyText } from "../../device/index.ts";
import { Colors, Shapes, Sizes, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { Text } from "../text/text.ts";
import { toClipboardText } from "./csv.ts";
import { selectionOf, visibleColumns, type TableContext } from "./table-context.ts";

/** The color of the rows it is about. */
const bar = Modifier.fillMaxWidth().color(Colors.onSurface).borderRadius(Shapes.medium).heightIn({ min: Sizes.control }).padding({ horizontal: 12, vertical: 4 });

/** What can be done with the selected rows. */
export const SelectionBar = <T>(c: TableContext<T>): void => {
  const { state, labels, matching, p } = c;
  const { selection, hasSelection } = state;
  const scope = rememberCoroutineScope();
  const copied = remember(() => mutableStateOf(0));
  const count = selection.isAll ? c.totalItems : selection.keys.size;

  Announcement(hasSelection ? labels.selected(count) : "");
  Announcement(copied.value ? labels.copied : "", copied.value);
  if (!hasSelection) return;
  const all = selectionOf(c);
  Row({
    modifier: bar.background(p.colors?.selected ?? Colors.selected).overrideWith(p.parts?.selectionBar),
    wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End),
  }, () => {
    Text(labels.selected(count), { style: Typography.label, modifier: Modifier.css({ "margin-inline-end": "auto" }) });
    if (count < c.totalItems) {
      Button({
        variant: "text", size: "small", onClick: () => (c.isServer ? state.selectEverything() : state.selectRows(matching.map(p.rowKey))),
      }, () => Text(labels.selectAll(c.totalItems)));
    }
    p.selectionActions?.(all);
    // Rows that only the server knows cannot be copied from here.
    if (all.rows.length === count) {
      Button({
        variant: "text", size: "small",
        onClick: () => scope.launch(async () => {
          await copyText(toClipboardText(all.rows, visibleColumns(c), c.locale));
          copied.value++;
        }),
      }, () => Text(labels.copy));
    }
    Button({ variant: "text", size: "small", onClick: () => state.clearSelection() }, () => Text(labels.clearSelection));
  });
};
