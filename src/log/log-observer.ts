import type { LogEntry } from "./target.ts";

/** Hears about every line that a target takes. In a file of its own, so listening does not load the whole log. Dev only. */
let observer: ((entry: LogEntry) => void) | null = null;
export const observeLog = (next: ((entry: LogEntry) => void) | null): void => {
  observer = next;
};
export const tellLogObserver = (entry: LogEntry): void => {
  try {
    observer?.(entry);
  } catch (error) {
    console.error(error);
  }
};
