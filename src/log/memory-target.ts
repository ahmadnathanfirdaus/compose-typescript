import type { LogThreshold } from "./level.ts";
import type { LogEntry, LogTarget } from "./target.ts";

export interface MemoryLogTarget extends LogTarget {
  /** Oldest first. */
  readonly entries: readonly LogEntry[];
  clear(): void;
}

/** Keeps the last lines, for tests and for a view inside of the app. */
export const memoryLogTarget = ({ level, limit = 200 }: { level?: LogThreshold; limit?: number } = {}): MemoryLogTarget => {
  let entries: readonly LogEntry[] = [];
  return {
    level,
    isOnDevice: true,
    get entries() { return entries; },
    write: (entry) => void (entries = [...entries, entry].slice(-limit)),
    clear: () => void (entries = []),
  };
};
