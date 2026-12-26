/** Where an error goes: who hears about it, and which ErrorBoundary steps in. */
import type { HostNode } from "../host/types.ts";
import type { Group } from "./composer.ts";
import { reportError, type ErrorMoment, type ErrorReport } from "./error-report.ts";
import { withObserver } from "./state.ts";

/** Gets the error itself first, so it can be passed on to a service as it is. */
export type ErrorHandler = (error: unknown, report: ErrorReport) => void;

/** What the group of an ErrorBoundary carries. The boundary itself is in error-boundary.ts. */
export interface Catcher {
  /** Set while the fallback is shown. An error in the fallback is one for the next boundary. */
  readonly failure: { error: unknown } | null;
  /** false for the error screen of the app: a page that is complete stays when only an effect fails. */
  readonly catchesEffects: boolean;
  readonly onError: ErrorHandler | undefined;
  /** Ends the content. The next run of the group shows the fallback. */
  take(error: unknown): void;
  retry(): void;
}

export const findBoundary = (from: Group, during: ErrorMoment): Group | null => {
  for (let g: Group | null = from; g; g = g.parent) {
    if (g.catcher && !g.catcher.failure && (during !== "effect" || g.catcher.catchesEffects)) return g;
  }
  return null;
};

/** An app goes on after any error, so there nothing is thrown at the code that changed a state. */
export const isInApp = (from: Group): boolean => {
  for (let g: Group | null = from; g; g = g.parent) if (g.catcher && !g.catcher.catchesEffects) return true;
  return false;
};

const COMPOSABLE = /^([A-Z]|remember[A-Z])|AsState$/;
const composablesAround = (from: Group | null | undefined): string[] => {
  const names: string[] = [];
  for (let g = from; g; g = g.parent) if (g.fn && COMPOSABLE.test(g.fn.name)) names.push(g.fn.name);
  return names;
};

/** The place is only known while the error passes through, because boundaries catch it further up. Dev only. */
let latestFailure: { error: unknown; composables: string[] } | null = null;
export const notePlace = (g: Group, error: unknown): void => {
  if (latestFailure?.error !== error) latestFailure = { error, composables: composablesAround(g) };
};
const placeOf = (g: Group | null | undefined, error: unknown): string[] => {
  const known = latestFailure;
  latestFailure = null;
  return known && known.error === error ? known.composables : composablesAround(g);
};

/** Tells the listeners of the app, and the boundary that steps in. */
export const tell = (g: Group | null | undefined, error: unknown, during: ErrorMoment, isHandled: boolean, onError?: ErrorHandler): void => {
  const report: ErrorReport = { error, during, composables: import.meta.env.DEV ? placeOf(g, error) : [], isHandled };
  withObserver(null, () => {
    reportError(report);
    try {
      onError?.(error, report);
    } catch (e) {
      console.error(e);
    }
  });
};

/** Errors on their way out of the framework. They may pass another place that reports, e.g. an event handler with flushSync(). */
const reported = new WeakSet<object>();
export const markReported = (error: unknown): void => {
  if (typeof error === "object" && error) reported.add(error);
};
export const wasReported = (error: unknown): boolean => typeof error === "object" && error !== null && reported.has(error);

let writeLog = (error: unknown): void => console.error(error);
/** Where errors are written that have something else on the page in their place. The default is the console. */
export const setErrorLog = (write: (error: unknown) => void): void => {
  writeLog = write;
};
export const logHandled = (error: unknown): void => writeLog(error);

/** What the browser does with an error that nobody caught: window.onerror, and once in the console. */
export const raise = (error: unknown): void => {
  if (typeof globalThis.reportError === "function") globalThis.reportError(error);
  else console.error(error);
};

/** Which group made an element, for the names in reports about events. Dev only. */
const makers = new WeakMap<HostNode, Group>();
export const noteMaker = (node: HostNode, g: Group): void => void makers.set(node, g);
export const makerOf = (node: HostNode): Group | undefined => makers.get(node);

/** For event handlers. The caller throws the error again, so it reaches the browser as usual. */
export const tellAboutEvent = (node: HostNode, error: unknown): void => {
  if (wasReported(error)) return;
  tell(import.meta.env.DEV ? makers.get(node) : null, error, "event", false);
  markReported(error);
};
