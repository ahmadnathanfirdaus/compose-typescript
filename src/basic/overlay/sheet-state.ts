import { mutableStateOf } from "../../runtime/state.ts";
import { AnchoredDraggableState } from "../../style/modifier/anchored-draggable.ts";

/** "partial" shows the first part: half the screen for a modal sheet, the peek height for one that is always there. */
export type SheetValue = "hidden" | "partial" | "expanded";

export interface SheetHeights {
  /** The whole sheet, in px. For one at the left or right, this and the others are widths. */
  full: number;
  /** What "partial" shows, in px. Left out when there is no such step. */
  partial?: number;
  /** Whether it can be dragged off the screen. */
  canHide: boolean;
}

/** The side of the screen it comes from. */
export type SheetEdge = "top" | "right" | "bottom" | "left";

/** How far a sheet is open. Keep it in remember(() => new SheetState()) to open and close it from code. */
export class SheetState {
  readonly edge: SheetEdge;
  /** The offset is how much of the sheet is below the edge of the screen, in px. */
  readonly drag: AnchoredDraggableState<SheetValue>;
  private readonly fullHeight = mutableStateOf(0);

  constructor({ initialValue = "partial", edge = "bottom" }: { initialValue?: SheetValue; edge?: SheetEdge } = {}) {
    this.edge = edge;
    this.drag = new AnchoredDraggableState<SheetValue>({ initialValue });
  }

  get currentValue(): SheetValue { return this.drag.currentValue; }
  get targetValue(): SheetValue { return this.drag.targetValue; }
  get offset(): number { return this.drag.offset; }
  /** false until the sheet is on the page. */
  get isMeasured(): boolean { return this.fullHeight.value > 0; }
  /** 0 while hidden, 1 from the first step on. */
  get visibility(): number {
    const full = this.fullHeight.value;
    const first = this.drag.anchors.partial ?? 0;
    return full > first ? Math.min(1, Math.max(0, (full - this.offset) / (full - first))) : 1;
  }

  expand(): Promise<void> { return this.go("expanded"); }
  partialExpand(): Promise<void> { return this.go("partial"); }
  hide(): Promise<void> { return this.go("hidden"); }

  /** Goes there without moving, e.g. before it is shown. */
  snapTo(value: SheetValue): void { this.drag.snapTo(this.available(value)); }

  /** Called by the sheet itself whenever its size changes. */
  measure({ full, partial, canHide }: SheetHeights): void {
    this.fullHeight.value = full;
    this.drag.updateAnchors({
      expanded: 0,
      ...(partial !== undefined && partial < full && { partial: full - partial }),
      ...(canHide && { hidden: full }),
    });
    if (this.available(this.currentValue) !== this.currentValue) this.snapTo(this.currentValue);
  }

  private go(value: SheetValue): Promise<void> { return this.drag.animateTo(this.available(value)); }
  /** A short sheet has no partial step, and some sheets cannot be hidden. */
  private available(value: SheetValue): SheetValue {
    const { anchors } = this.drag;
    if (!this.isMeasured || anchors[value] !== undefined) return value;
    return value === "hidden" && anchors.partial !== undefined ? "partial" : "expanded";
  }
}
