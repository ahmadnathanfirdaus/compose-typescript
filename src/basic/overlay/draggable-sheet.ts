import { DisposableEffect } from "../../runtime/effects.ts";
import { remember, rememberUpdatedState } from "../../runtime/remember.ts";
import { widgetCss } from "../../style/css-registry.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { runLive } from "../../style/modifier/live.ts";
import { scrollStop } from "./scroll-stop.ts";
import { contentDragsSheet, dragsSheet, sheetTranslation } from "./sheet-drag.ts";
import { SheetState } from "./sheet-state.ts";

export interface DraggableSheetOptions {
  open: boolean;
  /** Dragged off the screen. When `open` stays true, the sheet comes back. */
  onDismissRequest: () => void;
  /** To expand it from code, or for another edge: new SheetState({ edge: "left" }). */
  state?: SheetState;
  /** Opens at its full size right away. Otherwise a tall sheet at the top or bottom first opens to half the screen. */
  skipPartiallyExpanded?: boolean;
  /** false for as long as it cannot be dragged, e.g. on wide screens. */
  enabled?: () => boolean;
  /** Arrow keys on the handle. The handle then needs a role and a name, so use a button. */
  keyboard?: boolean;
}

export interface DraggableSheet {
  state: SheetState;
  /** For the panel: moves it. */
  panel: ModifierChain;
  /** For the area behind it: lighter while the sheet is dragged away. */
  scrim: ModifierChain;
  /** For something to drag it by. */
  handle: ModifierChain;
  /** For the part with the content, which scrolls. */
  content: ModifierChain;
  /** For onShown of BasicDialog: measures the panel. */
  onShown: (panel: HTMLElement) => () => void;
  /** For a click on the handle: between half and full, or closed when there is only one size. */
  toggle: () => void;
}

const always = () => true;
// The end of a partly opened sheet is off the screen, so there has to be room to scroll it into view.
const useRoomCss = widgetCss("sheet-room", ["[data-k-sheet-content]::after{content:\"\";display:block;height:var(--k-sheet-room,0px)}"]);
const roomBelow = (state: SheetState): ModifierChain => Modifier.attr("data-k-sheet-content", "").attach({
  name: "sheetRoom", key: state, value: null,
  setup: (el) => runLive(() => {
    const isCut = state.edge === "bottom" && state.currentValue === "partial";
    el.style.setProperty("--k-sheet-room", `${isCut ? state.drag.anchors.partial ?? 0 : 0}px`);
  }).stop,
});
const scrolls = Modifier.css({ flex: "1 1 auto", "min-height": "0", "overflow-y": "auto", "overscroll-behavior": "contain" });

/**
 * Dragging for a BasicDialog at an edge of the screen, without a look:
 *
 *   const sheet = rememberDraggableSheet({ open, onDismissRequest });
 *   BasicDialog({
 *     open, onDismissRequest, label: "Comments", contentAlignment: Alignment.BottomCenter, onShown: sheet.onShown,
 *     panelModifier: Modifier.css({ display: "flex", "flex-direction": "column" }).background("white").then(sheet.panel),
 *   }, () => {
 *     Element("button", { modifier: sheet.handle, attrs: { "aria-label": "Resize" }, on: { click: sheet.toggle } });
 *     Element("div", { modifier: sheet.content }, () => ...);
 *   });
 */
export const rememberDraggableSheet = (options: DraggableSheetOptions): DraggableSheet => {
  useRoomCss();
  const own = remember(() => new SheetState());
  const { state = own, open, keyboard = true, enabled = always } = options;
  const latest = rememberUpdatedState(options);
  if (open) DismissWhenHidden(state, () => latest.value.open, () => latest.value.onDismissRequest());
  return remember(state, keyboard, (): DraggableSheet => {
    const canDrag = () => (latest.value.enabled ?? enabled)();
    return {
      state,
      panel: Modifier.graphicsLayer(() => (canDrag() ? sheetTranslation(state) : {})),
      scrim: Modifier.graphicsLayer(() => ({ alpha: canDrag() ? state.visibility : 1 })),
      handle: dragsSheet(state, keyboard),
      content: scrolls.then(scrollStop()).then(contentDragsSheet(state, canDrag)).then(roomBelow(state)),
      onShown: (panel) => measureSheet(panel, state, () => Boolean(latest.value.skipPartiallyExpanded) || !canDrag()),
      toggle: () => {
        if (state.currentValue === "partial") void state.expand();
        else if (state.drag.anchors.partial !== undefined) void state.partialExpand();
        else latest.value.onDismissRequest();
      },
    };
  });
};

/** Tells the state how large the sheet is, and starts it at its first step. */
export const measureSheet = (panel: HTMLElement, state: SheetState, isWhole: () => boolean): (() => void) => {
  const measure = () => {
    if (state.edge === "left" || state.edge === "right") return state.measure({ full: panel.offsetWidth, canHide: true });
    const [full, half] = [panel.offsetHeight, window.innerHeight / 2];
    // A step that hides only a little is not worth stopping at.
    state.measure({ full, partial: isWhole() || full < half + 80 ? undefined : half, canHide: true });
  };
  measure();
  state.snapTo("partial");
  const observer = new ResizeObserver(measure);
  observer.observe(panel);
  window.addEventListener("resize", measure);
  return () => {
    observer.disconnect();
    window.removeEventListener("resize", measure);
  };
};

/** Dragging it off the screen asks the app to close it. When the app does not, it comes back. */
export const DismissWhenHidden = (state: SheetState, isOpen: () => boolean, dismiss: () => void): void => {
  const value = state.currentValue;
  /** Opened again after it was dragged away, it is still where it was left. */
  const start = remember(() => ({ isLeftover: value === "hidden" }));
  DisposableEffect(value, () => {
    const { isLeftover } = start;
    start.isLeftover = false;
    if (value !== "hidden" || isLeftover || !isOpen()) return;
    dismiss();
    queueMicrotask(() => queueMicrotask(() => { if (isOpen()) void state.partialExpand(); }));
  });
};
