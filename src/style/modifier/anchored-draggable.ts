import type { AnimationSpec } from "../../animation/types.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import { Modifier, type ModifierChain } from "../modifier.ts";
import { draggable, type DraggableOptions } from "./drag.ts";

/** Where each value rests, in px. */
export type DraggableAnchors<T extends string> = Partial<Record<T, number>>;

export interface AnchoredDraggableOptions<T extends string> {
  /** Its type comes from the anchors. Without those, name the values: new AnchoredDraggableState<"open" | "closed">(...). */
  initialValue: NoInfer<T>;
  anchors?: DraggableAnchors<T>;
  /** How far to drag before letting go moves on to the next value. The default is half the distance. */
  positionalThreshold?: (totalDistance: number) => number;
  /** A throw faster than this, in px per second, always moves on. */
  velocityThreshold?: number;
  /** Return false to stay at the current value. */
  confirmValueChange?: (value: T) => boolean;
  animationSpec?: AnimationSpec;
}

const DURATION = 250;
/** Starts fast and slows down, like something that was let go. */
const settleSpec: AnimationSpec = {
  valueAt: (elapsed, from, to) => ({ value: from + (to - from) * (1 - (1 - Math.min(1, elapsed / DURATION)) ** 3), velocity: 0 }),
  durationOf: () => DURATION,
};

/**
 * Something that is dragged between fixed places, such as a sheet or a row that swipes open.
 *
 *   const state = remember(() => new AnchoredDraggableState({ initialValue: "closed", anchors: { closed: 0, open: -96 } }));
 *   Row({ modifier: Modifier.graphicsLayer(() => ({ translationX: state.offset }))
 *     .then(anchoredDraggable(state, { orientation: "horizontal" })) }, ...);
 */
export class AnchoredDraggableState<T extends string> {
  private readonly position = mutableStateOf(0);
  private readonly settled = mutableStateOf<T>(undefined!);
  private readonly places = mutableStateOf<DraggableAnchors<T>>({});
  /** Set while an animation is on its way. */
  private readonly heading = mutableStateOf<T | null>(null);
  private readonly dragging = mutableStateOf(false);
  private cancelAnimation: (() => void) | undefined;

  constructor(private readonly options: AnchoredDraggableOptions<T>) {
    this.settled.value = options.initialValue;
    this.updateAnchors(options.anchors ?? {});
  }

  /** The value it rests at, or rested at last. */
  get currentValue(): T { return this.settled.value; }
  /** The value it would rest at if it were let go now. */
  get targetValue(): T { return this.heading.value ?? this.valueAfter(this.position.value, 0); }
  /** Current place in px. Read it in graphicsLayer(() => ...) to follow it without recomposition. */
  get offset(): number { return this.position.value; }
  get anchors(): DraggableAnchors<T> { return this.places.value; }
  get isAnimationRunning(): boolean { return this.heading.value !== null; }

  /** 0 at `from`, 1 at `to`. */
  progress(from: T, to: T): number {
    const [a, b] = [this.places.value[from], this.places.value[to]];
    if (a === undefined || b === undefined || a === b) return 1;
    return Math.min(1, Math.max(0, (this.position.value - a) / (b - a)));
  }

  /** Call it when sizes are known, e.g. from onSizeChanged(). Something at rest moves along with its anchor. */
  updateAnchors(anchors: DraggableAnchors<T>): void {
    this.places.value = anchors;
    if (this.dragging.value) return;
    const running = this.heading.value;
    this.stop();
    const value = running ?? this.settled.value;
    const place = anchors[value];
    if (place === undefined) return;
    this.settled.value = value;
    this.position.value = place;
  }

  dispatchRawDelta(delta: number): void {
    const places = this.sorted();
    if (!places.length) return;
    this.position.value = Math.min(places.at(-1)![1], Math.max(places[0][1], this.position.value + delta));
  }

  /** What anchoredDraggable() gives to draggable(). */
  readonly dragCallbacks = {
    onDragStarted: () => this.startDrag(),
    onDelta: (delta: number) => this.dispatchRawDelta(delta),
    onDragStopped: (velocity: number) => void this.settle(velocity),
  };

  /** A finger takes over from a running animation. */
  startDrag(): void {
    this.stop();
    this.dragging.value = true;
  }

  /** Go to where a throw with this velocity ends. */
  settle(velocity: number): Promise<void> {
    this.dragging.value = false;
    const target = this.valueAfter(this.position.value, velocity);
    const allowed = target === this.settled.value || (this.options.confirmValueChange?.(target) ?? true);
    return this.animateTo(allowed ? target : this.settled.value, velocity);
  }

  snapTo(value: T): void {
    this.stop();
    const place = this.places.value[value];
    if (place !== undefined) this.position.value = place;
    this.settled.value = value;
  }

  /** Resolves when it is there, or when something else took over. */
  animateTo(value: T, velocity = 0): Promise<void> {
    this.stop();
    const [from, to] = [this.position.value, this.places.value[value]];
    if (to === undefined || from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.snapTo(value);
      return Promise.resolve();
    }
    const spec = this.options.animationSpec ?? settleSpec;
    const duration = spec.durationOf(from, to, velocity);
    this.heading.value = value;
    return new Promise((resolve) => {
      const started = performance.now();
      const step = (now: number) => {
        const elapsed = Math.max(0, now - started);
        if (elapsed >= duration) return this.snapTo(value);
        this.position.value = spec.valueAt(elapsed, from, to, velocity).value;
        frame = requestAnimationFrame(step);
      };
      let frame = requestAnimationFrame(step);
      this.cancelAnimation = () => {
        cancelAnimationFrame(frame);
        resolve();
      };
    });
  }

  /** For the keyboard: go `steps` values further, or to the end with Infinity. */
  moveBy(steps: number): void {
    const places = this.sorted();
    const at = places.findIndex(([v]) => v === (this.heading.value ?? this.settled.value));
    const target = places[Math.min(places.length - 1, Math.max(0, at + steps))]?.[0];
    if (target === undefined || target === this.settled.value && this.heading.value === null) return;
    if (this.options.confirmValueChange?.(target) ?? true) void this.animateTo(target);
  }

  private stop(): void {
    this.cancelAnimation?.();
    this.cancelAnimation = undefined;
    this.heading.value = null;
  }

  private sorted(): [T, number][] {
    return (Object.entries(this.places.value) as [T, number][]).sort((a, b) => a[1] - b[1]);
  }

  private valueAfter(offset: number, velocity: number): T {
    const places = this.sorted();
    const current = this.settled.value;
    const home = this.places.value[current];
    if (home === undefined || !places.length) return current;
    const before = places.findLast(([, at]) => at <= offset) ?? places[0];
    const after = places.find(([, at]) => at >= offset) ?? places.at(-1)!;
    if (before === after) return before[0];
    if (Math.abs(velocity) >= (this.options.velocityThreshold ?? 125)) return (velocity > 0 ? after : before)[0];
    // Measured from the side it came from, so going back is as easy as going on.
    const [from, to] = home <= before[1] ? [before, after] : [after, before];
    const total = Math.abs(to[1] - from[1]);
    const threshold = this.options.positionalThreshold?.(total) ?? total / 2;
    return (Math.abs(offset - from[1]) >= threshold ? to : from)[0];
  }
}

export type AnchoredDraggableModifierOptions = Pick<DraggableOptions, "orientation" | "enabled" | "interactionSource" | "startDragImmediately" | "reverseDirection"> & {
  /** Arrow keys, Home, and End go from value to value. Turn off only when the same can be done another way. */
  keyboard?: boolean;
};

/** Drags the state between its anchors. With the keyboard: arrow keys, Home, and End. Give the element a role and label. */
export const anchoredDraggable = <T extends string>(state: AnchoredDraggableState<T>, o: AnchoredDraggableModifierOptions): ModifierChain => {
  if (o.enabled === false) return Modifier;
  const { keyboard = true } = o;
  const drag = draggable({ ...o, ...state.dragCallbacks, keyboardStep: false });
  if (!keyboard) return drag;
  return drag.focusable().attach({
    name: "anchoredDraggable", key: state, value: o,
    setup: (el, read) => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.target !== el || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
        const { orientation, reverseDirection } = read();
        const [back, on] = orientation === "horizontal" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
        const step = { [back]: -1, [on]: 1, Home: -Infinity, End: Infinity }[e.key];
        if (!step) return;
        e.preventDefault();
        state.moveBy(reverseDirection ? -step : step);
      };
      el.addEventListener("keydown", onKeyDown);
      return () => el.removeEventListener("keydown", onKeyDown);
    },
  });
};
