export interface TimeLimit {
  readonly signal: AbortSignal;
  /** Starts counting again, for work that may take long as long as it moves. */
  restart(): void;
  stop(): void;
}

/** Infinity means no limit. */
export const timeLimit = (millis: number): TimeLimit => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => clearTimeout(timer);
  const restart = () => {
    stop();
    if (millis === Infinity) return;
    timer = setTimeout(() => controller.abort(new DOMException("The time limit passed.", "TimeoutError")), millis);
  };
  restart();
  return { signal: controller.signal, restart, stop };
};
