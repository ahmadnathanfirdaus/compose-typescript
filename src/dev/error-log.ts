import type { ErrorMoment } from "../runtime/error-report.ts";

/** What the page knows about an error. The server adds where it comes from. */
export interface CaughtError {
  error: unknown;
  /** "other": nobody but the browser noticed it. */
  during: ErrorMoment | "other";
  /** Innermost first. */
  composables: readonly string[];
  isHandled: boolean;
}
/** What is on the page in place of the broken part. After a boundary the rest of the page still works. */
export type Replacement = "boundary" | "screen" | null;
export interface LoggedError extends CaughtError {
  name: string;
  message: string;
  stack: string;
  isError: boolean;
  cause: string | null;
  handledBy: Replacement;
  /** How often it happened. */
  count: number;
  lastTime: number;
}

/** An error in an animation can come back with every frame. Within this time it is still the same trouble. */
const SAME_TROUBLE_MS = 1000;
const MAX_ERRORS = 20;

/** An error can wrap the one that says what is wrong. */
const innermost = (error: unknown): unknown => (error instanceof Error && error.name === "DownloadError" && error.cause ? innermost(error.cause) : error);
const messageOf = (error: unknown): string => {
  try {
    return String(error instanceof Error ? error.message : typeof error === "object" ? JSON.stringify(error) : error);
  } catch {
    return "Something was thrown that cannot be shown as text.";
  }
};

/** The innermost boundary counts. That of the app shows its error screen, and leaves errors in effects alone. */
const replacementOf = ({ isHandled, during, composables }: CaughtError): Replacement => {
  if (!isHandled) return null;
  if (during === "effect") return "boundary";
  return composables.find((name) => name === "ErrorBoundary" || name === "AppErrorBoundary") === "ErrorBoundary" ? "boundary" : "screen";
};

export interface ErrorLog {
  /** The new error, or null when it is one that people have already been told about. */
  add(caught: CaughtError, now?: number): LoggedError | null;
  clear(): void;
}

export const createErrorLog = (): ErrorLog => {
  /** The framework reports an error, and the browser then fires an event for the same one. */
  let seen = new WeakSet<object>();
  let lastValue: { value: unknown; time: number } | null = null;
  const errors = new Map<string, LoggedError>();

  const isSeen = (error: unknown, now: number): boolean => {
    if (typeof error === "object" && error !== null) {
      if (seen.has(error)) return true;
      seen.add(error);
      return false;
    }
    const isSame = lastValue !== null && Object.is(lastValue.value, error) && now - lastValue.time < 100;
    lastValue = { value: error, time: now };
    return isSame;
  };

  return {
    add(caught, now = Date.now()) {
      if (isSeen(caught.error, now)) return null;
      const error = innermost(caught.error);
      const isError = error instanceof Error;
      const [message, stack] = [messageOf(error), (isError && error.stack) || ""];
      const key = `${message}\n${stack}`;
      const known = errors.get(key);
      const isRecent = known !== undefined && now - known.lastTime < SAME_TROUBLE_MS;
      const entry: LoggedError = known ?? {
        ...caught, error, name: isError ? error.name : "Error", message, stack, isError,
        cause: isError && error.cause ? messageOf(error.cause) : null, handledBy: replacementOf(caught), count: 0, lastTime: now,
      };
      entry.count++;
      entry.lastTime = now;
      if (known) return isRecent ? null : entry;
      if (errors.size >= MAX_ERRORS) return null;
      errors.set(key, entry);
      return entry;
    },
    clear() {
      errors.clear();
      seen = new WeakSet();
    },
  };
};
