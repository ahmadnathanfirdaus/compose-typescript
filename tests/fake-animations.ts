/** Records what the browser would be asked to run. A test ends the animations itself. */
export class FakeAnimation {
  onfinish: (() => void) | null = null;
  playState = "running";
  currentTime = 0;
  readonly finished: Promise<unknown>;
  private settle!: { resolve: (v: unknown) => void; reject: (e: unknown) => void };
  constructor(readonly target: Element, readonly frames: Record<string, string>[], readonly options: KeyframeAnimationOptions) {
    this.finished = new Promise((resolve, reject) => { this.settle = { resolve, reject }; });
    this.finished.catch(() => {});
  }
  pause() { this.playState = "paused"; }
  finish() {
    if (this.playState === "idle") return;
    this.playState = "finished";
    this.settle.resolve(this);
    this.onfinish?.();
  }
  cancel() {
    this.playState = "idle";
    this.settle.reject(new Error("cancelled"));
  }
}

export interface FakeAnimations {
  readonly all: FakeAnimation[];
  running(): FakeAnimation[];
  /** Ends everything that runs. */
  finish(): Promise<void>;
  restore(): void;
}
export const fakeAnimations = (): FakeAnimations => {
  const before = Element.prototype.animate;
  const all: FakeAnimation[] = [];
  Element.prototype.animate = function (this: Element, frames: any, options: any) {
    const animation = new FakeAnimation(this, frames, options);
    all.push(animation);
    return animation as unknown as Animation;
  };
  const running = () => all.filter((a) => a.playState === "running");
  return {
    all, running,
    finish: async () => {
      running().forEach((a) => a.finish());
      for (let i = 0; i < 12; i++) await Promise.resolve();
    },
    restore: () => { Element.prototype.animate = before; },
  };
};
