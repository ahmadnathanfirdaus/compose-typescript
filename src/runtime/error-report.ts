/** What was going on when something failed. */
export type ErrorMoment = "compose" | "effect" | "event" | "load";

export interface ErrorReport {
  error: unknown;
  during: ErrorMoment;
  /** The composables around the place, innermost first. Builds shorten names, so this is for the dev server. */
  composables: readonly string[];
  /** Something else is on the page in place of the broken part: an ErrorBoundary, or the error screen of the app. */
  isHandled: boolean;
}
export type ErrorListener = (report: ErrorReport) => void;

const listeners = new Set<ErrorListener>();

/** Hears about every error in composables, effects, event handlers, and load(). Returns a function that stops it. */
export const onErrorReport = (listener: ErrorListener): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** A listener that fails must not hide the error it was told about. */
export const reportError = (report: ErrorReport): void => {
  for (const listener of listeners) {
    try {
      listener(report);
    } catch (error) {
      console.error(error);
    }
  }
};
