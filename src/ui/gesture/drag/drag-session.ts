import { boundsOf } from "../../../animation/shared/geometry.ts";
import type { PointerOffset } from "../../../style/modifier/pointer-input.ts";
import { nearestInDirection, type ArrowDirection } from "./direction.ts";
import { DroppedFiles, outsideKindsOf, readOutside, type DragKind, type OutsideKind } from "./drag-kind.ts";

type AnyKind = DragKind<unknown>;

export interface DropEvent {
  /** Which of the accepted kinds it is. */
  kind: AnyKind;
  /** Inside the target, in px. */
  position: PointerOffset;
  /** From another window or the desktop. */
  isFromOutside: boolean;
}
/** A target as the session sees it. The types of kind and data were checked by dragAndDropTarget(). */
export interface DropTarget {
  kinds: readonly AnyKind[];
  label?: string;
  canDrop?: (data: unknown) => boolean;
  onStarted?: () => void;
  onEntered?: () => void;
  onMoved?: (position: PointerOffset) => void;
  onExited?: () => void;
  onEnded?: () => void;
  onDrop: (data: unknown, event: DropEvent) => boolean | void;
}
export interface ActiveDrag {
  /** Several for something from outside, which can be read in more than one way. */
  kinds: readonly AnyKind[];
  /** Absent as long as the browser does not tell. */
  data?: unknown;
  isFromOutside?: boolean;
  onEnded?: (dropped: boolean) => void;
}

/** One drag at a time on a page. Only effects and events use this, so HTML export never does. */
class DragSession {
  private readonly targets = new Map<HTMLElement, () => DropTarget>();
  private possible = new Set<HTMLElement>();
  private active: ActiveDrag | null = null;
  private over: HTMLElement | null = null;
  private listening: AbortController | null = null;

  get isActive(): boolean { return this.active !== null; }
  get target(): HTMLElement | null { return this.over; }
  get isFromOutside(): boolean { return Boolean(this.active?.isFromOutside); }
  get possibleCount(): number { return this.possible.size; }
  labelOf(element: HTMLElement): string { return this.targets.get(element)?.().label ?? ""; }

  addTarget(element: HTMLElement, read: () => DropTarget): () => void {
    this.targets.set(element, read);
    // A list can scroll new targets into view while something is held.
    if (this.active && this.accepts(element)) this.offer(element);
    this.listening ??= this.listenOutside();
    return () => {
      this.targets.delete(element);
      this.possible.delete(element);
      if (this.over === element) this.over = null;
      if (this.targets.size) return;
      this.listening?.abort();
      this.listening = null;
    };
  }

  start(drag: ActiveDrag): void {
    this.end(false);
    this.active = drag;
    for (const element of this.targets.keys()) if (this.accepts(element)) this.offer(element);
  }

  /** The innermost target around an element that takes what is being dragged. */
  targetAt(element: Element | null): HTMLElement | null {
    for (let e = element; e; e = e.parentElement) if (this.possible.has(e as HTMLElement)) return e as HTMLElement;
    return null;
  }

  moveOver(target: HTMLElement | null, at: PointerOffset): void {
    if (target !== this.over) {
      this.read(this.over)?.onExited?.();
      this.over = target;
      this.read(target)?.onEntered?.();
    }
    if (target) this.read(target)?.onMoved?.(positionIn(target, at));
  }

  /** The next target in this direction. `from` is where the drag is while it is over none. */
  step(direction: ArrowDirection, from: HTMLElement): HTMLElement | null {
    const start = this.over ?? from;
    const others = [...this.possible].filter((element) => element !== start);
    const next = others[nearestInDirection(boundsOf(start), others.map(boundsOf), direction)] ?? null;
    if (next) {
      next.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      const { x, y, width, height } = boundsOf(next);
      this.moveOver(next, { x: x + width / 2, y: y + height / 2 });
    }
    return next;
  }

  /** `data` is for a drag from outside, whose content is only known now. False when nothing took it. */
  drop(at: PointerOffset, dataOf?: (kind: AnyKind) => unknown): boolean {
    const { active, over } = this;
    const target = this.read(over);
    const kind = active && target?.kinds.find((k) => active.kinds.includes(k));
    if (!active || !over || !target || !kind) {
      this.end(false);
      return false;
    }
    const data = dataOf ? dataOf(kind) : active.data;
    const position = positionIn(over, at);
    this.over = null;
    const taken = target.onDrop(data, { kind, position, isFromOutside: Boolean(active.isFromOutside) }) !== false;
    this.end(taken);
    return taken;
  }

  end(dropped: boolean): void {
    const { active, over, possible } = this;
    if (!active) return;
    this.active = null;
    this.over = null;
    this.possible = new Set();
    this.read(over)?.onExited?.();
    for (const element of possible) this.read(element)?.onEnded?.();
    active.onEnded?.(dropped);
  }

  private read(element: HTMLElement | null): DropTarget | undefined {
    return element ? this.targets.get(element)?.() : undefined;
  }
  private accepts(element: HTMLElement): boolean {
    const { kinds, canDrop } = this.read(element)!;
    const { active } = this;
    return Boolean(active?.kinds.some((kind) => kinds.includes(kind)) && (active.data === undefined || canDrop?.(active.data) !== false));
  }
  private offer(element: HTMLElement): void {
    this.possible.add(element);
    this.read(element)?.onStarted?.();
  }

  /** Something that comes in over the edge of the window. The targets handle it from there with the events below. */
  private listenOutside(): AbortController {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    window.addEventListener("dragenter", (e) => this.startOutside(e.dataTransfer), options);
    window.addEventListener("dragleave", (e) => {
      // Moving from one element to another also counts as leaving, but then there is a next element.
      if (!e.relatedTarget && this.isFromOutside) this.end(false);
    }, options);
    for (const type of ["dragover", "drop"] as const) {
      window.addEventListener(type, (e) => {
        if (!e.defaultPrevented) {
          this.moveOver(null, { x: 0, y: 0 });
          // A near miss would open the file in place of the page.
          if (outsideKindsOf(e.dataTransfer).includes(DroppedFiles) && [...this.targets.keys()].some((t) => this.read(t)!.kinds.includes(DroppedFiles))) {
            e.preventDefault();
            e.dataTransfer!.dropEffect = "none";
          }
        }
        if (type === "drop" && this.isFromOutside) this.end(false);
      }, options);
    }
    return controller;
  }
  private startOutside(data: DataTransfer | null): void {
    if (this.active) return;
    const kinds = outsideKindsOf(data);
    if (kinds.length) this.start({ kinds, isFromOutside: true });
  }

  /** The browser's own drag above a target: from outside, or from a source here that can also leave the window. */
  onNativeOver(element: HTMLElement, e: DragEvent): void {
    this.startOutside(e.dataTransfer);
    if (e.defaultPrevented || !this.possible.has(element)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = this.isFromOutside ? "copy" : "move";
    this.moveOver(element, { x: e.clientX, y: e.clientY });
  }
  onNativeDrop(element: HTMLElement, e: DragEvent): void {
    if (e.defaultPrevented || !this.possible.has(element)) return;
    e.preventDefault();
    const at = { x: e.clientX, y: e.clientY };
    this.moveOver(element, at);
    this.drop(at, this.isFromOutside ? (kind) => readOutside(kind as OutsideKind, e.dataTransfer!) : undefined);
  }
}

const positionIn = (element: HTMLElement, at: PointerOffset): PointerOffset => {
  const { left, top } = element.getBoundingClientRect();
  return { x: at.x - left, y: at.y - top };
};

export const dragSession = new DragSession();
