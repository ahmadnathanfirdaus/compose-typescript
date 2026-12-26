import type { BringIntoViewRequester } from "./bring-into-view.ts";
import type { ScrollState } from "./scroll-state.ts";
import { AlignValue, type Alignment } from "../arrangement.ts";
import { px, type Sides, type Size } from "./units.ts";
import { AppearanceModifier } from "./appearance.ts";

/** Where the element sits, and scrolling. */
export class PlacementModifier extends AppearanceModifier {
  // Position
  align(v: Alignment) {
    return this.css(v instanceof AlignValue ? { "align-self": v.block, "justify-self": v.inline } : { "align-self": v });
  }
  /**
   * Pass a rememberScrollState() to read or change the position. Safari only lets the keyboard scroll a box with
   * something in it that can have the focus. For a box of only text, add focusable() and a label.
   */
  verticalScroll(state?: ScrollState) { return this.css({ "overflow-y": "auto" }).attachIf(state?.attachment("vertical")); }
  horizontalScroll(state?: ScrollState) { return this.css({ "overflow-x": "auto" }).attachIf(state?.attachment("horizontal")); }
  bringIntoViewRequester(requester: BringIntoViewRequester) { return this.attach(requester.attachment); }

  position(v: "relative" | "absolute" | "fixed" | "sticky", inset: Omit<Sides, "horizontal" | "vertical"> = {}) {
    return this.css({ position: v, ...Object.fromEntries(Object.entries(inset).map(([k, x]) => [k, px(x as Size)])) });
  }
  zIndex(v: number | string) { return this.css({ "z-index": String(v) }); }
  /** Number of columns to span inside a Grid. */
  gridSpan(columns: number) { return this.css({ "grid-column": `span ${columns}` }); }
}
