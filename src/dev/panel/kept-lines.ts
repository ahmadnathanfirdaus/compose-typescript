import { observeLog } from "../../log/log-observer.ts";
import type { LogEntry } from "../../log/target.ts";
import { onErrorReport } from "../../runtime/error-report.ts";

export interface KeptLine extends LogEntry {
  id: number;
  /** Where it was written, as a stack. */
  stack: string | (() => string);
  /** The composables around an error, outermost first. */
  composables?: string[];
}
export interface KeptLines {
  readonly all: readonly KeptLine[];
  /** Called for every new line, and with null when all are gone. */
  onChange: ((line: KeptLine | null) => void) | null;
  clear(): void;
}

const LIMIT = 500;
/** Enough to get past the functions of the log. More would cost time with every line. */
const FRAMES = 8;

/** The stack is only turned into text when somebody wants to see it. */
const stackHere = (): (() => string) => {
  const limits = Error as { stackTraceLimit?: number };
  const before = limits.stackTraceLimit;
  limits.stackTraceLimit = FRAMES;
  const error = new Error();
  limits.stackTraceLimit = before;
  return () => error.stack ?? "";
};

const NAMES = { compose: "Compose", effect: "Effect", event: "Event", load: "load()" } as const;

/** Keeps the last lines of `Log` and the last errors from the start of the page, so they are there when the panel opens. */
export const keepLines = (): KeptLines => {
  let all: KeptLine[] = [];
  let next = 0;
  const seen = new WeakSet<object>();
  /** An error that the framework reports often goes to the log and to the browser as well. */
  const isKnown = (error: unknown): boolean => {
    if (typeof error !== "object" || !error) return false;
    if (seen.has(error)) return true;
    seen.add(error);
    return false;
  };

  const lines: KeptLines = {
    get all() { return all; },
    onChange: null,
    clear() {
      all = [];
      lines.onChange?.(null);
    },
  };
  const add = (line: Omit<KeptLine, "id">): void => {
    const kept = { ...line, id: next++ };
    all.push(kept);
    // In one go, because taking out the first one of a long list costs time with every line.
    if (all.length > LIMIT * 1.2) all = all.slice(-LIMIT);
    lines.onChange?.(kept);
  };
  const addError = (tag: string, error: unknown, composables?: string[]): void => {
    if (error == null || isKnown(error)) return;
    const isError = error instanceof Error;
    add({
      level: "e", tag, message: isError ? `${error.name}: ${error.message}` : String(error), details: [error], time: Date.now(),
      stack: isError ? (error.stack ?? "") : "", composables,
    });
  };

  observeLog((entry) => {
    const errors = entry.details.filter((detail) => detail instanceof Error);
    if (errors.length && errors.every(isKnown)) return;
    add({ ...entry, stack: errors[0]?.stack ?? stackHere() });
  });
  onErrorReport(({ error, during, composables }) => {
    const names = [...composables].reverse();
    addError(NAMES[during], error, names.slice(names.lastIndexOf("PageContent") + 1)); // what is around a page is always the same
  });
  // One task later, because the framework may report the same error, and it knows more.
  addEventListener("error", (event) => setTimeout(() => addError("Page", event.error)));
  addEventListener("unhandledrejection", (event) => setTimeout(() => addError("Page", event.reason)));
  return lines;
};
