import { Modifier, onKeyEvent, widgetCss, type Content, type ModifierChain } from "../../framework.ts";
import type { DateLabels, PickerFieldScope } from "../../date/index.ts";
import { Button } from "../button/button.ts";
import { Dialog, DialogActions } from "../dialog/index.ts";
import { Popover } from "../popover/popover.ts";
import { Typography } from "../typography/typography.ts";

// A phone held sideways has more room next to the calendar than above it.
const useBoxCss = widgetCss("material-picker", [
  "[data-m-picker]{display:flex;flex-direction:column;align-items:center}" +
    "@media (orientation:landscape) and (max-height:31rem){[data-m-picker]{display:grid;grid-template-columns:minmax(0,1fr) auto}[data-m-picker]>[data-m-picker-toolbar]{max-width:200px}[data-m-picker]>[data-m-picker-actions]{grid-column:1/-1}}",
]);
/** Internal: around a toolbar, what is below it, and the buttons at the end. */
export const pickerBox = (): ModifierChain => {
  useBoxCss();
  return Modifier.attr("data-m-picker", "");
};

/** Internal: opens a picker next to its field, or as a dialog on a small screen, which has no room there. */
export const PickerOverlay = (field: PickerFieldScope, label: string, { popup, dialog }: { popup: Content; dialog: Content }): void => {
  const shared = { open: field.isOpen, onDismissRequest: field.close, contentDescription: label };
  if (field.opensFrom === "bottom") Dialog({ ...shared, maxWidth: false, modifier: Modifier.css({ "max-width": "calc(100% - 32px)", "scrollbar-width": "thin" }) }, dialog);
  else Popover({ ...shared, anchor: field.anchor }, popup);
};

export interface Actions {
  labels: DateLabels;
  onCancel: () => void;
  /** null while there is nothing to accept. */
  onConfirm: (() => void) | null;
}
/** Internal: the two buttons at the end. */
export const ActionBar = ({ labels, onCancel, onConfirm }: Actions): void => DialogActions({ modifier: Modifier.css({ width: "100%", "box-sizing": "border-box" }).attr("data-m-picker-actions", "") }, () => {
  Button({ onClick: onCancel }, () => Typography(labels.cancel));
  Button({ onClick: onConfirm ?? undefined, enabled: onConfirm !== null }, () => Typography(labels.confirm));
});

/** Internal: Enter while typing a time accepts it, instead of sending the form around the field. */
export const enterAccepts = (accept: (() => void) | null): ModifierChain => onKeyEvent((e) => {
  if (e.type !== "keydown" || e.key !== "Enter" || !(e.target as HTMLElement).matches("input")) return false;
  accept?.();
  return true;
});
