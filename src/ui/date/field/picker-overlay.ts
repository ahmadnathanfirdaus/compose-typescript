import { Alignment, Modifier, Column, type Content } from "../../../framework.ts";
import type { PickerFieldScope } from "../../../date/index.ts";
import { ModalBottomSheet } from "../../overlay/modal-bottom-sheet.ts";
import { Popup } from "../../overlay/popup.ts";

/** Opens a picker next to its field, or from the bottom of a small screen. */
export const PickerOverlay = (field: PickerFieldScope, label: string, content: Content): void => {
  const inside = () => Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: Alignment.CenterHorizontally }, content);
  if (field.opensFrom === "bottom") {
    ModalBottomSheet({ open: field.isOpen, onDismissRequest: field.close, label, skipPartiallyExpanded: true, onWideScreens: "dialog", modifier: Modifier.padding({ horizontal: 16 }) }, inside);
  } else {
    Popup({ expanded: field.isOpen, onDismissRequest: field.close, label, anchor: field.anchor }, inside);
  }
};
