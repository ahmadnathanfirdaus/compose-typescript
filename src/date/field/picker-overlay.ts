import type { ElementRef } from "../../host/types.ts";
import type { Content } from "../../runtime/composer.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Alignment } from "../../style/arrangement.ts";
import { screenFrom } from "../../style/breakpoints.ts";
import { Modifier } from "../../style/modifier.ts";
import { Column } from "../../ui/layout/flex.ts";
import { ModalBottomSheet } from "../../ui/overlay/modal-bottom-sheet.ts";
import { Popup } from "../../ui/overlay/popup.ts";

/** Phones, also when they are held sideways. */
const smallScreen = () => `not all and ${screenFrom("sm")},(max-height:31rem)`;

/** Opens a picker next to its field, or from the bottom of a small screen. */
export class PickerOverlayState {
  readonly isOpen = mutableStateOf(false);
  readonly kind = mutableStateOf<"popup" | "sheet">("popup");
  readonly button: ElementRef = { current: null };
  /** The box around the text, so the popup lines up with the field and not with the button. */
  readonly anchor: ElementRef = (() => {
    const { button } = this;
    return { get current() { return button.current?.closest<HTMLElement>("[data-k-field]") ?? button.current; }, set current(_) {} };
  })();

  readonly open = (): void => {
    this.kind.value = globalThis.matchMedia?.(smallScreen()).matches ? "sheet" : "popup";
    this.isOpen.value = true;
  };
  readonly close = (): void => { this.isOpen.value = false; };
}

export interface PickerOverlayProps {
  state: PickerOverlayState;
  label: string;
}
export const PickerOverlay = ({ state, label }: PickerOverlayProps, content: Content): void => {
  const open = state.isOpen.value;
  const inside = () => Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: Alignment.CenterHorizontally }, content);
  if (state.kind.value === "sheet") {
    ModalBottomSheet({ open, onDismissRequest: state.close, label, skipPartiallyExpanded: true, onWideScreens: "dialog", modifier: Modifier.padding({ horizontal: 16 }) }, inside);
  } else {
    Popup({ expanded: open, onDismissRequest: state.close, label, anchor: state.anchor }, inside);
  }
};
