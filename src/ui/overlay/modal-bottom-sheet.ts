import { fadeIn, fadeOut, slideInVertically, slideOutVertically } from "../../animation/enter-exit.ts";
import { DismissWhenHidden, measureSheet } from "../../basic/overlay/draggable-sheet.ts";
import { SheetState } from "../../basic/overlay/sheet-state.ts";
import type { Content } from "../../runtime/composer.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { screenFrom } from "../../style/breakpoints.ts";
import { Modifier } from "../../style/modifier.ts";
import { Shapes } from "../../style/theme.ts";
import type { DialogProps } from "./dialog.ts";
import { ModalSurface } from "./modal-surface.ts";
import { shaded } from "./scrim.ts";
import { SheetBody, SheetHandle, sheetLook } from "./sheet-parts.ts";

export interface ModalBottomSheetProps extends DialogProps {
  /** Name of the drag handle, e.g. "Resize". Needed for people who use the keyboard or a screen reader. */
  dragHandleLabel?: string;
  /** Opens at its full height right away. Otherwise a tall sheet first opens to half the screen. */
  skipPartiallyExpanded?: boolean;
  /** From 768px on: a sheet of at most 640px wide, or a dialog in the middle. */
  onWideScreens?: "sheet" | "dialog";
  /** To expand it from code, or to read how far it is open. */
  state?: SheetState;
}

const sheetFrame = Modifier.css({ "align-items": "end", "justify-items": "center" });
const sheetPanel = Modifier.css({ display: "flex", "flex-direction": "column", width: "100%", "max-width": "640px", "max-height": "calc(100dvh - 48px - var(--k-keyboard,0px))" });
const slightlyBelow = () => 8;
const fromBelow = (height: number) => height;

/** Slides up from the bottom. Drag it by the handle or its content: up to open it fully, down to close it. */
export const ModalBottomSheet = (p: ModalBottomSheetProps, content: Content): void => {
  const ownState = remember(() => new SheetState());
  const { state = ownState, skipPartiallyExpanded, onWideScreens } = p;
  const wide = remember(() => mutableStateOf(false));
  const latest = rememberUpdatedState(p);
  const isDialog = onWideScreens === "dialog";
  const panel = remember(state, isDialog, () => {
    const m = sheetPanel.graphicsLayer(() => ({ translationY: wide.value ? 0 : state.offset }));
    return isDialog ? m.md((x) => x.css({ width: "min(560px, calc(100vw - 32px))", "max-height": "calc(100dvh - 32px - var(--k-keyboard,0px))" })) : m;
  });
  const scrim = remember(state, () => shaded("medium").scrim.graphicsLayer(() => ({ alpha: wide.value ? 1 : state.visibility })));

  const onShown = (element: HTMLElement) => {
    const query = matchMedia(screenFrom("md"));
    const update = () => { wide.value = isDialog && query.matches; };
    update();
    window.addEventListener("resize", update);
    const stop = measureSheet(element, state, () => Boolean(skipPartiallyExpanded) || wide.value);
    return () => {
      window.removeEventListener("resize", update);
      stop();
    };
  };

  ModalSurface({ ...p, modifier: undefined }, {
    aria: { "aria-label": p.label },
    frame: isDialog ? sheetFrame.md((m) => m.css({ "align-items": "center" })) : sheetFrame,
    panel,
    surface: isDialog ? sheetLook.md((m) => m.css({ "border-radius": Shapes.large })) : sheetLook,
    ...shaded("medium"), scrim,
    enter: () => (wide.value ? fadeIn().plus(slideInVertically(slightlyBelow)) : slideInVertically(fromBelow)),
    exit: () => (wide.value ? fadeOut().plus(slideOutVertically(slightlyBelow)) : slideOutVertically(fromBelow)),
    onShown,
  }, () => {
    SheetHandle({
      state, label: p.dragHandleLabel, modifier: isDialog ? Modifier.md((m) => m.css({ display: "none" })) : undefined,
      onClick: () => {
        if (state.currentValue === "partial") void state.expand();
        else if (state.drag.anchors.partial !== undefined) void state.partialExpand();
        else p.onDismissRequest();
      },
    });
    SheetBody({ state, draggable: () => !wide.value, look: sheetPadding, modifier: p.modifier }, content);
  });
  if (p.open) DismissWhenHidden(state, () => latest.value.open, () => latest.value.onDismissRequest());
};
const sheetPadding = Modifier.padding({ horizontal: 24, bottom: 24 }).css({ "padding-bottom": "max(24px, env(safe-area-inset-bottom))" });
