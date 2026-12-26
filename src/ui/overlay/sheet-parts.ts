import { scrollStop } from "../../basic/overlay/scroll-stop.ts";
import { dragsSheet, SheetScroll } from "../../basic/overlay/sheet-drag.ts";
import type { SheetState } from "../../basic/overlay/sheet-state.ts";
import type { Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";

export const sheetLook = Modifier
  .css({ display: "flex", "flex-direction": "column", "min-height": "0", "border-radius": `${Shapes.extraLarge} ${Shapes.extraLarge} 0 0`, overflow: "hidden" })
  .background(Colors.surface);

export interface SheetHandleProps extends WithModifier {
  state: SheetState;
  /** Name of the button for screen readers. Without it the handle only works for touch and the mouse. */
  label?: string;
  onClick: () => void;
}

const handleArea = Modifier.css({ display: "grid", "place-items": "center", border: "0", padding: "0", background: "none", cursor: "grab", "flex-shrink": "0" })
  .fillMaxWidth().height(44).focus((m) => m.css({ "outline-offset": "-4px", "border-radius": Shapes.extraLarge }));

/** Dragged up and down. With the keyboard: Enter, and the arrow keys. */
export const SheetHandle = (p: SheetHandleProps): void => {
  const { state, label } = p;
  const drag = dragsSheet(state, Boolean(label));
  const bar = () => Element("span", { modifier: Modifier.width(36).height(4).borderRadius(2).background(Colors.outline) });
  if (!label) return Element("div", { modifier: handleArea.then(drag).then(p.modifier) }, bar);
  Element("button", {
    modifier: handleArea.then(drag).then(p.modifier),
    attrs: { type: "button", "aria-label": label, "aria-expanded": String(state.currentValue === "expanded") },
    on: { click: () => p.onClick() },
  }, bar);
};

export interface SheetBodyProps extends WithModifier {
  state: SheetState;
  /** false while the sheet cannot be dragged. */
  draggable: () => boolean;
  look?: ModifierChain;
}
/** The part that scrolls. */
export const SheetBody = (p: SheetBodyProps, content: Content): void => {
  const { state, draggable } = p;
  const scroll = remember(state, () => new SheetScroll(state, draggable));
  const below = state.currentValue === "partial" ? state.drag.anchors.partial ?? 0 : 0;
  Element("div", {
    modifier: Modifier.css({ flex: "1 1 auto", "min-height": "0", "overflow-y": "auto", "overscroll-behavior": "contain" })
      .then(scrollStop()).then(scroll.modifier),
  }, () => {
    Element("div", { modifier: p.look?.then(p.modifier) ?? p.modifier }, content);
    // The end of a partly opened sheet is below the screen, so there has to be room to scroll it into view.
    if (below) Element("div", { modifier: Modifier.style({ height: `${below}px` }), attrs: { "aria-hidden": "true" } });
  });
};
