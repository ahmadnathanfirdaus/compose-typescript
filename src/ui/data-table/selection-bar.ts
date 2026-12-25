import { copyText } from "../../device/copy-text.ts";
import { rememberCoroutineScope } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Shapes, Typography } from "../../style/theme.ts";
import { Button } from "../button/button.ts";
import { Row } from "../layout/flex.ts";
import { Announcement } from "../loading/announcement.ts";
import { Text } from "../text/text.ts";
import { toClipboardText } from "./csv.ts";
import { selectionOf, visibleColumns, type TableContext } from "./table-context.ts";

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
    modifier: Modifier.fillMaxWidth().background(Colors.primaryContainer).color(Colors.onPrimaryContainer).borderRadius(Shapes.small).padding({ horizontal: 12, vertical: 4 }),
    wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8),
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
