import {
  Alignment, BasicDialog, Element, slideInVertically, slideOutVertically, SheetState, remember, rememberDraggableSheet, mutableStateOf, screenFrom, Modifier,
  type Content,
} from "../../framework.ts";
import type { ModalProps } from "../../building-blocks/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { Shapes } from "../theme/theme.ts";
import { DIALOG_WIDTH, modalOf, rising } from "./dialog.ts";
import { shaded } from "./scrim.ts";
import { SheetHandle, sheetLook, sheetPadding, type SheetColors } from "./sheet-parts.ts";

export interface ModalBottomSheetLook extends Look<SheetColors, "scrim" | "handle" | "content"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { modalBottomSheet: ModalBottomSheetLook }
}

export interface ModalBottomSheetProps extends ModalProps, ModalBottomSheetLook {
  /** Name for screen readers. */
  label: string;
  /** Name of the drag handle, e.g. "Resize". Needed for people who use the keyboard or a screen reader. */
  dragHandleLabel?: string;
  /** Opens at its full height right away. Otherwise a tall sheet first opens to half the screen. */
  skipPartiallyExpanded?: boolean;
  /** From 768px on: a sheet of at most 640px wide, or a dialog in the middle. */
  onWideScreens?: "sheet" | "dialog";
  /** To expand it from code, or to read how far it is open. */
  state?: SheetState;
}

const PLACE = Modifier.css({ width: "100%", "max-width": "640px", "max-height": "calc(100dvh - 48px - var(--k-keyboard,0px))" });
const IN_THE_MIDDLE = { width: DIALOG_WIDTH, "max-height": "calc(100dvh - 32px - var(--k-keyboard,0px))" };
const fromBelow = (height: number) => height;

/** Slides up from the bottom. Drag it by the handle or its content: up to open it fully, down to close it. */
export const ModalBottomSheet = (props: ModalBottomSheetProps, content: Content): void => {
  const p = { ...props, ...lookFor("modalBottomSheet", props) };
  const ownState = remember(() => new SheetState());
  const { state = ownState, onDismissRequest, dragHandleLabel, parts = {} } = p;
  const isDialog = p.onWideScreens === "dialog";
  const wide = remember(() => mutableStateOf(false));
  const sheet = rememberDraggableSheet({
    open: p.open, onDismissRequest, state, skipPartiallyExpanded: p.skipPartiallyExpanded, keyboard: Boolean(dragHandleLabel), enabled: () => !wide.value,
  });

  const onShown = (panel: HTMLElement) => {
    const query = matchMedia(screenFrom("md"));
    const update = () => { wide.value = isDialog && query.matches; };
    update();
    window.addEventListener("resize", update);
    const stop = sheet.onShown(panel);
    return () => {
      window.removeEventListener("resize", update);
      stop();
    };
  };

  const look = sheetLook(p).then(PLACE);
  const { scrimModifier, ...motion } = shaded("medium", parts.scrim);
  BasicDialog({
    ...modalOf(p), label: p.label, contentAlignment: Alignment.BottomCenter, ...motion, scrimModifier: scrimModifier.then(sheet.scrim),
    panelModifier: (isDialog ? look.md((m) => m.align(Alignment.Center).css(IN_THE_MIDDLE).borderRadius(p.shape ?? Shapes.large)) : look).overrideWith(p.modifier).then(sheet.panel),
    enter: () => (wide.value ? rising.enter : slideInVertically(fromBelow)),
    exit: () => (wide.value ? rising.exit : slideOutVertically(fromBelow)),
    onShown,
  }, () => {
    SheetHandle({
      drag: sheet.handle, label: dragHandleLabel, isExpanded: state.currentValue === "expanded", onClick: sheet.toggle, color: p.colors?.handle, look: parts.handle,
      modifier: isDialog ? Modifier.md((m) => m.css({ display: "none" })) : undefined,
    });
    const padding = isDialog && p.contentPadding === undefined ? sheetPadding(p).md((m) => m.padding({ top: 24 })) : sheetPadding(p);
    Element("div", { modifier: sheet.content.then(padding).overrideWith(parts.content) }, content);
  });
};
