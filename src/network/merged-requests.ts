interface Flight<T> {
  callers: number;
  readonly controller: AbortController;
  readonly answer: Promise<T>;
}

/** Lets identical requests that overlap share one trip to the server. */
export class MergedRequests<T> {
  private readonly flights = new Map<string, Flight<T>>();

  /** One caller cancelling only affects that caller. The request itself stops when nobody waits for it any more. */
  join(key: string, start: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal): Promise<T> {
    if (signal?.aborted) return Promise.reject(signal.reason);
    const flight = this.flights.get(key) ?? this.takeOff(key, start);
    flight.callers++;
    return new Promise<T>((resolve, reject) => {
      const leave = () => {
        reject(signal!.reason);
        if (--flight.callers > 0) return;
        this.land(key, flight);
        flight.controller.abort(signal!.reason);
      };
      signal?.addEventListener("abort", leave, { once: true });
      flight.answer.then(resolve, reject).finally(() => signal?.removeEventListener("abort", leave));
    });
  }

  /** Requests on their way still answer their callers, but new callers get a newer answer. */
  closeToNewCallers(): void {
    this.flights.clear();
  }

  private takeOff(key: string, start: (signal: AbortSignal) => Promise<T>): Flight<T> {
    const controller = new AbortController();
    const flight: Flight<T> = { callers: 0, controller, answer: start(controller.signal) };
    this.flights.set(key, flight);
    const land = () => this.land(key, flight);
    flight.answer.then(land, land);
    return flight;
  }
  private land(key: string, flight: Flight<T>): void {
    if (this.flights.get(key) === flight) this.flights.delete(key);
  }
}
