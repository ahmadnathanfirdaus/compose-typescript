import { Source } from "../../runtime/state.ts";

/**
 * A position that changes every frame, but only while something watches it and it is moving. Without watchers
 * there is no frame loop, so a page full of players costs nothing.
 */
export class LivePosition extends Source {
  private frame = 0;

  constructor(private readonly read: () => number, private readonly isMoving: () => boolean) {
    super();
  }

  get value(): number {
    this.track();
    this.follow();
    return this.read();
  }

  /** The position jumped, or movement started. */
  changed(): void {
    this.emitChange();
    this.follow();
  }

  private follow(): void {
    if (this.frame || !this.observers.size || !this.isMoving()) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      // Watchers sign off and on again when they run, so whether anyone is left is only certain here.
      if (this.observers.size) this.changed();
    });
  }
}
