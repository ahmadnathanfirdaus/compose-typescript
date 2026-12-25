/** Passes on at most one value per interval, and always the last one. */
export class ProgressThrottle {
  latest = 0;
  private shownAt = -Infinity;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly intervalMillis: number, private readonly show: (bytes: number) => void) {}

  report = (bytes: number): void => {
    this.latest = bytes;
    const early = this.shownAt + this.intervalMillis - Date.now();
    if (early <= 0) this.flush();
    else this.timer ??= setTimeout(this.flush, early);
  };

  flush = (): void => {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.shownAt = Date.now();
    this.show(this.latest);
  };
}
