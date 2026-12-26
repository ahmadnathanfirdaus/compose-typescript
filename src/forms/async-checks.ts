import type { AsyncRule, FormMessage } from "./form-rules.ts";

/** Where the async work of a form runs: viewModelScope, or rememberCoroutineScope(). Both cancel it when the screen closes. */
export interface FormScope {
  launch(block: (signal: AbortSignal) => Promise<void> | void): { cancel(): void };
}

export interface CheckResult {
  /** The answer is only about this value. */
  value: unknown;
  message: FormMessage | null;
  isPending: boolean;
}
interface Running {
  value: unknown;
  cancel: () => void;
  /** Ends the pause, because somebody sends the form. */
  hurry: () => void;
  done: Promise<void>;
  isDone: boolean;
}

const opening = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
};

/** Runs the rules that have to ask somebody: one at a time per field, and never for a value that is out of date. */
export class AsyncChecks {
  private readonly running = new Map<string, Running>();

  constructor(private readonly scope: FormScope, private readonly report: (key: string, result: CheckResult | null) => void) {}

  /** null when the answer for this value is known already. Otherwise it resolves once there is one, or nobody needs it anymore. */
  start(key: string, value: unknown, rules: readonly AsyncRule[], isUrgent: boolean): Promise<void> | null {
    const before = this.running.get(key);
    if (before && Object.is(before.value, value)) {
      if (isUrgent) before.hurry();
      return before.isDone ? null : before.done;
    }
    this.stop(key);
    const pause = opening();
    const end = opening();
    const timer = setTimeout(pause.resolve, isUrgent ? 0 : Math.max(...rules.map((rule) => rule.delay)));
    const run: Running = { value, cancel: () => {}, hurry: pause.resolve, done: end.promise, isDone: false };
    this.running.set(key, run);
    this.report(key, { value, message: null, isPending: true });
    const job = this.scope.launch(async (signal) => {
      let message: FormMessage | null = null;
      try {
        await pause.promise;
        for (const { check } of rules) {
          if (signal.aborted) return;
          message = (await check(value as never, { signal })) || null;
          if (message) break;
        }
      } finally {
        // A check that failed says nothing about the value, so the server has to find out when the form is sent.
        if (!signal.aborted) {
          run.isDone = true;
          this.report(key, { value, message, isPending: false });
        }
        end.resolve();
      }
    });
    run.cancel = () => {
      clearTimeout(timer);
      job.cancel();
      pause.resolve();
      end.resolve();
    };
    return run.done;
  }

  stop(key: string): void {
    const run = this.running.get(key);
    if (!run) return;
    this.running.delete(key);
    run.cancel();
    this.report(key, null);
  }
  /** Those of all fields that `matches` accepts. */
  stopAll(matches: (key: string) => boolean = () => true): void {
    for (const key of [...this.running.keys()]) if (matches(key)) this.stop(key);
  }
}
