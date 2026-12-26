import { withObserver } from "../runtime/state.ts";
import { consoleLogTarget } from "./console-target.ts";
import { type LogLevel, type LogThreshold, passes } from "./level.ts";
import { addSecretNames } from "./secret-names.ts";
import { tellLogObserver } from "./log-observer.ts";
import type { LogEntry, LogTarget } from "./target.ts";
import { setThreshold, thresholdOf, thresholdOnDevice } from "./thresholds.ts";

/** A function is only called when somebody listens. */
export type LogMessage = string | (() => string);

let targets: readonly LogTarget[] = [consoleLogTarget()];
/** A target that logs while it writes would otherwise call itself without end. */
const writing = new Set<LogTarget>();

const accepts = (target: LogTarget, level: LogLevel, tag: string | undefined): boolean =>
  passes(level, target.isOnDevice ? thresholdOnDevice(tag) : thresholdOf(tag)) && passes(level, target.level ?? "v");

const isLoggable = (level: LogLevel, tag?: string): boolean => targets.some((target) => accepts(target, level, tag));

const textOf = (message: LogMessage): string => {
  if (typeof message !== "function") return String(message);
  try {
    return String(message());
  } catch (error) {
    return `(the message could not be made: ${String(error)})`;
  }
};

const write = (level: LogLevel, tag: string, message: LogMessage, details: readonly unknown[]): void => {
  const open = targets.filter((target) => !writing.has(target) && accepts(target, level, tag));
  if (!open.length) return;
  // Reading state for a line in the log must not make a composable run again when it changes.
  withObserver(null, () => {
    const entry: LogEntry = { level, tag, message: textOf(message), details, time: Date.now() };
    if (import.meta.env.DEV) tellLogObserver(entry);
    for (const target of open) {
      writing.add(target);
      try {
        target.write(entry);
      } catch (error) {
        console.error(error);
      } finally {
        writing.delete(target);
      }
    }
  });
};

/** Lines for people who look for a mistake, named as on Android. Builds leave out `v` and `d`, with their arguments. */
export const Log = {
  v: (tag: string, message: LogMessage, ...details: unknown[]): void => write("v", tag, message, details),
  d: (tag: string, message: LogMessage, ...details: unknown[]): void => write("d", tag, message, details),
  i: (tag: string, message: LogMessage, ...details: unknown[]): void => write("i", tag, message, details),
  w: (tag: string, message: LogMessage, ...details: unknown[]): void => write("w", tag, message, details),
  e: (tag: string, message: LogMessage, ...details: unknown[]): void => write("e", tag, message, details),
  /** Whether anybody listens. For work that is only done for the log. */
  isLoggable,
  /** For one tag, or for all that have no level of their own. `null` takes the level of a tag away again. */
  setLevel: setThreshold,
};

export interface LogConfig {
  /** Defaults to "v" in the dev server, "i" on the server, and "w" in the browser. */
  level?: LogThreshold;
  tags?: Readonly<Record<string, LogThreshold>>;
  /** Replaces the ones before. Defaults to the console. */
  targets?: readonly LogTarget[];
  /** More names of fields that no target may show, next to password, token, cookie, and the like. */
  redact?: readonly string[];
}

export const configureLog = ({ level, tags = {}, targets: next, redact = [] }: LogConfig): void => {
  if (level) setThreshold(level);
  for (const [tag, threshold] of Object.entries(tags)) setThreshold(threshold, tag);
  if (next) targets = [...next];
  addSecretNames(redact);
};

/** Returns a function that takes the target away again. */
export const addLogTarget = (target: LogTarget): (() => void) => {
  targets = [...targets, target];
  return () => void (targets = targets.filter((t) => t !== target));
};

/** Finishes what targets still hold. In a service worker: `event.waitUntil(flushLog())`. */
export const flushLog = async (): Promise<void> => {
  await Promise.allSettled(targets.map((target) => target.flush?.()));
};
