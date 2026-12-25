import { mutableStateOf } from "../../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../../../style/modifier.ts";
import type { PointerOffset } from "../../../style/modifier/pointer-input.ts";
import type { DataOf, DragKind } from "./drag-kind.ts";
import { dragSession, type DropEvent, type DropTarget } from "./drag-session.ts";

/** What goes on at a target, as state, to give it another color while something can be dropped. */
export class DropTargetState {
  private readonly possible = mutableStateOf(false);
  private readonly over = mutableStateOf(false);
  /** Something is being dragged that can be dropped here. */
  get isPossible(): boolean { return this.possible.value; }
  /** It is held right above. */
  get isOver(): boolean { return this.over.value; }

  /** Internal. */
  update(change: { possible?: boolean; over?: boolean }): void {
    if (change.possible !== undefined) this.possible.value = change.possible;
    if (change.over !== undefined) this.over.value = change.over;
  }
}

export interface DragAndDropTargetOptions<K extends DragKind<unknown>> {
  accepts: K | readonly K[];
  /** Name in announcements, e.g. "Album Holiday". */
  label?: string;
  /** Looks at the data before the drop. For something from outside, the browser does not tell yet, so it is not asked. */
  canDrop?: (data: DataOf<K>) => boolean;
  /** Return false to refuse, and the preview goes back to where it came from. */
  onDrop: (data: DataOf<K>, event: DropEvent) => boolean | void;
  /** A drag that could be dropped here has started. */
  onStarted?: () => void;
  onEntered?: () => void;
  /** Position inside the target, in px. */
  onMoved?: (position: PointerOffset) => void;
  onExited?: () => void;
  /** The drag is over, here or anywhere else. */
  onEnded?: () => void;
  state?: DropTargetState;
}

const toTarget = <K extends DragKind<unknown>>(o: DragAndDropTargetOptions<K>): DropTarget => ({
  ...o,
  kinds: Array.isArray(o.accepts) ? o.accepts : [o.accepts as K],
  // The session only passes on data of the kinds above.
  canDrop: o.canDrop && ((data) => o.canDrop!(data as DataOf<K>)),
  onDrop: (data, event) => o.onDrop(data as DataOf<K>, event),
  onStarted: () => { o.state?.update({ possible: true }); o.onStarted?.(); },
  onEntered: () => { o.state?.update({ over: true }); o.onEntered?.(); },
  onExited: () => { o.state?.update({ over: false }); o.onExited?.(); },
  onEnded: () => { o.state?.update({ possible: false, over: false }); o.onEnded?.(); },
});

/**
 * A place where things can be dropped, from dragAndDropSource() or from outside the window:
 *
 *   Modifier.then(dragAndDropTarget({ accepts: [PhotoDrag, DroppedFiles], label: "Album", onDrop: (data, { kind }) => add(data) }))
 */
export const dragAndDropTarget = <K extends DragKind<unknown>>(options: DragAndDropTargetOptions<K>): ModifierChain =>
  Modifier.attach<DragAndDropTargetOptions<K>>({
    name: "drop-target", value: options,
    setup: (element, read) => {
      const controller = new AbortController();
      const remove = dragSession.addTarget(element, () => toTarget(read()));
      for (const type of ["dragenter", "dragover"] as const) {
        element.addEventListener(type, (e) => dragSession.onNativeOver(element, e), { signal: controller.signal });
      }
      element.addEventListener("drop", (e) => dragSession.onNativeDrop(element, e), { signal: controller.signal });
      return () => {
        controller.abort();
        remove();
        read().state?.update({ possible: false, over: false });
      };
    },
  });
