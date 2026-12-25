import { mutableStateOf } from "../runtime/state.ts";

const IDLE_MILLIS = 2800;

/** Controls stay for a moment after the last sign of life, and for as long as the keyboard is in them. */
export class ControlsVisibility {
  private readonly awake = mutableStateOf(true);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private root: HTMLElement | null = null;

  /** The caller also shows the controls while nothing plays. */
  get isAwake(): boolean { return this.awake.value; }

  readonly wake = (): void => {
    this.awake.value = true;
    clearTimeout(this.timer);
    if (this.root) this.timer = setTimeout(this.sleepWhenIdle, IDLE_MILLIS);
  };
  readonly sleep = (): void => {
    clearTimeout(this.timer);
    this.awake.value = false;
  };
  private readonly sleepWhenIdle = (): void => {
    if (this.isInUse()) this.wake();
    else this.sleep();
  };
  /** An open menu, or focus that came from the keyboard. A button that was just clicked does not count. */
  private isInUse(): boolean {
    const active = document.activeElement;
    return Boolean(active && active !== this.root && this.root?.contains(active) && (active.localName === "select" || active.matches(":focus-visible")));
  }

  readonly connect = (root: HTMLElement): (() => void) => {
    this.root = root;
    const controller = new AbortController();
    const { signal } = controller;
    // A finger that touches the picture decides by itself; see player-gestures.ts.
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || (e.target as Element).closest("button,select,input,[role=slider]")) this.wake();
    };
    root.addEventListener("pointermove", onPointer, { signal });
    root.addEventListener("pointerdown", onPointer, { signal });
    root.addEventListener("keydown", this.wake, { signal });
    root.addEventListener("focusin", (e) => e.target !== root && this.wake(), { signal });
    root.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") this.sleepWhenIdle();
    }, { signal });
    this.wake();
    return () => {
      controller.abort();
      clearTimeout(this.timer);
      this.root = null;
    };
  };
}
