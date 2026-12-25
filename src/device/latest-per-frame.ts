export interface FrameValue<T> {
  push(value: T): void;
  cancel(): void;
}
/** Sensors report far more often than the screen paints. Only the latest value of each frame is passed on. */
export const latestPerFrame = <T>(apply: (value: T) => void): FrameValue<T> => {
  let waiting: { value: T; frame: number } | null = null;
  return {
    push: (value) => {
      if (waiting) {
        waiting.value = value;
        return;
      }
      waiting = { value, frame: 0 };
      waiting.frame = requestAnimationFrame(() => {
        const latest = waiting!.value;
        waiting = null;
        apply(latest);
      });
    },
    cancel: () => {
      if (waiting) cancelAnimationFrame(waiting.frame);
      waiting = null;
    },
  };
};
