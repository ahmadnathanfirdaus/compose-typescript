import { boundsOf } from "../../../animation/shared/geometry.ts";
import { inheritedStyles, setStyles } from "../../../animation/shared/top-layer.ts";
import type { Content } from "../../../runtime/composer.ts";
import { Modifier, type ModifierChain } from "../../../style/modifier.ts";
import { pointerScope, type PointerOffset } from "../../../style/modifier/pointer-input.ts";
import { AutoScroll } from "./auto-scroll.ts";
import { ARROWS } from "./direction.ts";
import type { DragKind } from "./drag-kind.ts";
import { DragPreview, renderDetached } from "./drag-preview.ts";
import { dragSession } from "./drag-session.ts";
import { detectItemDrag, HOLD_CSS } from "./item-drag.ts";
import { announce, prepareLiveRegion } from "../../../basic/text/live-region.ts";

/** Read aloud. The framework has no words of its own, because it does not know the language. */
export interface DragAnnouncements {
  /** Read together with the element, e.g. "Press Space to pick up, arrow keys to choose a place, Space to drop". */
  instructions?: string;
  /** e.g. "Picked up Beach. 3 places to drop it." */
  pickedUp?: (label: string, targets: number) => string;
  /** e.g. "Above Holiday." */
  over?: (label: string, target: string) => string;
  dropped?: (label: string, target: string) => string;
  cancelled?: (label: string) => string;
}

export interface DragAndDropSourceOptions<T> {
  kind: DragKind<T>;
  data: T;
  /** Name in announcements. */
  label: string;
  /** Follows the pointer instead of a copy of the element, e.g. a count of what is selected. */
  preview?: Content;
  enabled?: boolean;
  announcements?: DragAnnouncements;
  /**
   * Lets a mouse also drag it out of the window, as text or as a link. The browser then draws the preview by itself.
   * Targets in this window still get `data`.
   */
  external?: { text?: string; url?: string };
  onDragStarted?: () => void;
  onDragEnded?: (dropped: boolean) => void;
}

const below = ({ x, y }: PointerOffset): Element | null => document.elementFromPoint(x, y);

class Source<T> {
  private preview: DragPreview | null = null;
  private grabbed: PointerOffset = { x: 0, y: 0 };
  private at: PointerOffset = { x: 0, y: 0 };
  private keyboard: AbortController | null = null;
  private readonly scroll = new AutoScroll(() => this.look());

  constructor(private readonly element: HTMLElement, private readonly read: () => DragAndDropSourceOptions<T>, signal: AbortSignal) {
    const { on } = pointerScope(element, signal);
    prepareLiveRegion(element);
    detectItemDrag(element, signal, {
      onStart: (at) => this.start(at),
      onMove: (at) => this.move(at),
      onEnd: () => this.drop(),
      onCancel: () => this.cancel(),
      // The browser takes care of a mouse when the drag may leave the window.
    }, { isEnabled: (e) => !(this.read().external && e.pointerType === "mouse") });
    // Before clickable(), which would take Space for a click. Enter still clicks.
    on("keydown", (e) => this.onPickUp(e), { capture: true });
    // A button would take the end of the same key press as a click.
    on("keyup", (e) => { if (e.key === " " && this.keyboard) e.preventDefault(); });
    on("dragstart", (e) => this.onNativeStart(e));
    on("dragend", (e) => {
      if (dragSession.isActive && !dragSession.isFromOutside) dragSession.end(e.dataTransfer?.dropEffect !== "none");
    });
    signal.addEventListener("abort", () => { if (this.preview) this.cancel(); });
  }

  private begin(): void {
    const { kind, data, onDragStarted, onDragEnded } = this.read();
    dragSession.start({ kinds: [kind], data, onEnded: onDragEnded });
    onDragStarted?.();
  }

  private start(at: PointerOffset): void {
    this.grabbed = this.at = at;
    this.preview = new DragPreview(this.element, this.read().preview);
    this.begin();
    const { label, announcements } = this.read();
    announce(this.element, announcements?.pickedUp?.(label, dragSession.possibleCount));
  }
  private move(at: PointerOffset): void {
    this.at = at;
    this.preview?.moveBy({ x: at.x - this.grabbed.x, y: at.y - this.grabbed.y });
    this.look();
  }
  private look(): void {
    const element = below(this.at);
    dragSession.moveOver(dragSession.targetAt(element), this.at);
    this.scroll.update(this.at, element);
  }

  private drop(): void {
    const target = dragSession.target;
    const name = target ? dragSession.labelOf(target) : "";
    const taken = dragSession.drop(this.at);
    this.finish(taken ? this.read().announcements?.dropped?.(this.read().label, name) : this.read().announcements?.cancelled?.(this.read().label), !taken);
  }
  private cancel(): void {
    dragSession.end(false);
    this.finish(this.read().announcements?.cancelled?.(this.read().label), true);
  }
  private finish(words: string | undefined, goesBack: boolean): void {
    this.scroll.stop();
    this.keyboard?.abort();
    this.keyboard = null;
    this.preview?.settle(goesBack && this.element.isConnected ? boundsOf(this.element) : null);
    this.preview = null;
    announce(this.element, words);
  }

  private onPickUp(e: KeyboardEvent): void {
    if (e.key !== " " || e.target !== this.element || e.repeat || e.defaultPrevented || this.keyboard || this.preview) return;
    e.preventDefault();
    const { x, y } = boundsOf(this.element);
    this.start({ x, y });
    const controller = (this.keyboard = new AbortController());
    const { signal } = controller;
    // Before anything around the element uses the same keys.
    window.addEventListener("keydown", (next) => next !== e && this.onHeldKey(next), { signal, capture: true });
    this.element.addEventListener("blur", () => this.cancel(), { signal });
  }
  private onHeldKey(e: KeyboardEvent): void {
    const direction = ARROWS[e.key];
    if (!direction && ![" ", "Enter", "Escape"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") return this.cancel();
    if (!direction) return e.repeat ? undefined : this.drop();
    const target = dragSession.step(direction, this.element);
    if (!target) return;
    const { x, y } = boundsOf(target);
    this.at = { x: x + 8, y: y + 8 };
    this.preview?.moveTo(this.at);
    const { label, announcements } = this.read();
    announce(this.element, announcements?.over?.(label, dragSession.labelOf(target)));
  }

  private onNativeStart(e: DragEvent): void {
    const { external, preview } = this.read();
    const data = e.dataTransfer;
    if (!external || !data || e.defaultPrevented) return;
    // A finger is dragging it already.
    if (this.preview) return e.preventDefault();
    e.stopPropagation();
    data.effectAllowed = "copyMove";
    if (external.url) data.setData("text/uri-list", external.url);
    const text = external.text ?? external.url;
    if (text) data.setData("text/plain", text);
    if (preview) {
      const box = document.createElement("div");
      setStyles(box, { ...inheritedStyles(this.element), position: "fixed", left: "-9999px", top: "0" });
      document.body.append(box);
      const dispose = renderDetached(box, preview);
      data.setDragImage(box, 12, 12);
      // The browser takes its picture right after this event.
      setTimeout(() => { dispose(); box.remove(); });
    }
    this.begin();
  }
}

/**
 * Something that can be picked up and dropped on a dragAndDropTarget():
 *
 *   Modifier.then(dragAndDropSource({ kind: PhotoDrag, data: photo, label: photo.name, announcements }))
 *
 * With a mouse or pen by dragging, with a finger after holding it for a moment, and from the keyboard: Space picks it
 * up, the arrow keys go from target to target, Space or Enter drops it, and Escape cancels. The element can get focus,
 * so give it a role and a name.
 */
export const dragAndDropSource = <T>(options: DragAndDropSourceOptions<T>): ModifierChain => {
  if (options.enabled === false) return Modifier;
  return Modifier.focusable().css({ cursor: "grab", ...HOLD_CSS })
    .attrs({ draggable: options.external ? "true" : undefined, "aria-description": options.announcements?.instructions })
    .attach<DragAndDropSourceOptions<T>>({
      name: "drag-source", key: Boolean(options.external), value: options,
      setup: (element, read) => {
        const controller = new AbortController();
        new Source(element, read, controller.signal);
        return () => controller.abort();
      },
    });
};
