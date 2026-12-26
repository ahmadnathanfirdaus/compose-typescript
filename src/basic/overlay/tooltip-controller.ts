import { mutableStateOf } from "../../runtime/state.ts";
import { swallowNextClick } from "../../style/modifier/pointer-input.ts";

const LONG_PRESS = 500;
const LEAVE_DELAY = 150;
const TOUCH_STAY = 1500;
const SLOP = 10;
/** Someone who just read one tooltip gets the next one at once, e.g. along a toolbar. */
const WARM = 400;
let lastClosed = -Infinity;

/** Decides when a tooltip shows, from the mouse, the keyboard, and long presses. */
export class TooltipController {
  readonly open = mutableStateOf(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private press: { x: number; y: number } | null = null;
  /** The mouse button was used: the person knows what it does, so it stays away until the mouse comes back. */
  private used = false;

  constructor(private readonly popup: () => HTMLElement | null | undefined, private readonly openDelay: () => number) {}

  set(open: boolean): void {
    clearTimeout(this.timer);
    if (!open && this.open.value) lastClosed = performance.now();
    this.open.value = open;
  }
  private later(open: boolean, delay: number): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.set(open), delay);
  }
  stop(): void {
    clearTimeout(this.timer);
  }

  readonly events = {
    pointerover: (e: PointerEvent) => {
      if (e.pointerType === "touch" || staysInside(e) || this.used) return;
      if (this.open.value) return this.stop();
      this.later(true, performance.now() - lastClosed < WARM ? 0 : this.openDelay());
    },
    pointerout: (e: PointerEvent) => {
      if (e.pointerType === "touch" || staysInside(e)) return;
      this.used = false;
      // Long enough to cross the space between the two, because the tooltip itself may be used too.
      this.later(false, LEAVE_DELAY);
    },
    focusin: (e: FocusEvent) => {
      if ((e.target as HTMLElement).matches(":focus-visible")) this.set(true);
    },
    focusout: (e: FocusEvent) => {
      if (!staysInside(e)) this.set(false);
    },
    pointerdown: (e: PointerEvent) => {
      if (this.popup()?.contains(e.target as Node)) return;
      if (e.pointerType !== "touch") {
        this.used = true;
        return this.set(false);
      }
      this.press = { x: e.clientX, y: e.clientY };
      this.later(true, LONG_PRESS);
    },
    pointermove: (e: PointerEvent) => {
      const { press } = this;
      if (press && !this.open.value && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP) this.endPress();
    },
    pointerup: () => {
      if (!this.press) return;
      this.endPress();
      if (!this.open.value) return;
      // The finger was only asking what this is.
      swallowNextClick();
      this.later(false, TOUCH_STAY);
    },
    pointercancel: () => this.press && this.endPress(),
    // Android opens its own menu for the same long press.
    contextmenu: (e: Event) => { if (this.press) e.preventDefault(); },
  };
  private endPress(): void {
    this.press = null;
    clearTimeout(this.timer);
  }
}
const staysInside = (e: MouseEvent | FocusEvent) => (e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null);
