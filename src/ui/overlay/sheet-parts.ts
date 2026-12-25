import type { Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { anchoredDraggable } from "../../style/modifier/anchored-draggable.ts";
import { nestedScroll, type NestedScrollConnection } from "../../style/modifier/nested-scroll.ts";
import { VelocityTracker } from "../../style/modifier/velocity-tracker.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Colors, Shapes } from "../../style/theme.ts";
import { Element, type WithModifier } from "../element.ts";
import { scrollStop } from "./scroll-stop.ts";
import type { SheetState } from "./sheet-state.ts";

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
  const drag = anchoredDraggable(state.drag, { orientation: "vertical", keyboard: Boolean(label) });
  const bar = () => Element("span", { modifier: Modifier.width(36).height(4).borderRadius(2).background(Colors.outline) });
  if (!label) return Element("div", { modifier: handleArea.then(drag).then(p.modifier) }, bar);
  Element("button", {
    modifier: handleArea.then(drag).then(p.modifier),
    attrs: { type: "button", "aria-label": label, "aria-expanded": String(state.currentValue === "expanded") },
    on: { click: () => p.onClick() },
  }, bar);
};

/** Lets a finger on the content move the sheet: up until it is fully open, and down once the content is at its top. */
class SheetScroll {
  private tracker: VelocityTracker | null = null;

  constructor(private readonly state: SheetState, private readonly enabled: () => boolean) {}

  readonly connection: NestedScrollConnection = {
    onPreScroll: (available, source) => {
      if (source !== "touch" || available.y >= 0 || this.state.offset <= 0 || !this.enabled()) return;
      return this.move(Math.max(available.y, -this.state.offset));
    },
    onPostScroll: (_consumed, available, source) => {
      if (source !== "touch" || available.y <= 0 || !this.enabled()) return;
      return this.move(available.y);
    },
  };
  readonly end = (e: TouchEvent) => {
    const { tracker } = this;
    this.tracker = null;
    if (tracker) void this.state.drag.settle(tracker.velocity(e.timeStamp).y);
  };

  private move(y: number) {
    if (!this.tracker) {
      this.tracker = new VelocityTracker();
      this.state.drag.startDrag();
    }
    this.state.drag.dispatchRawDelta(y);
    this.tracker.add(performance.now(), { x: 0, y: this.state.offset });
    return { x: 0, y };
  }
}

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
      .then(scrollStop()).then(nestedScroll(scroll.connection)).on("touchend", scroll.end).on("touchcancel", scroll.end),
  }, () => {
    Element("div", { modifier: p.look?.then(p.modifier) ?? p.modifier }, content);
    // The end of a partly opened sheet is below the screen, so there has to be room to scroll it into view.
    if (below) Element("div", { modifier: Modifier.style({ height: `${below}px` }), attrs: { "aria-hidden": "true" } });
  });
};
