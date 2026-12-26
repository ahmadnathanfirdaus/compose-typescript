import type { LogLevel, LogThreshold } from "./level.ts";

export interface LogEntry {
  level: LogLevel;
  tag: string;
  message: string;
  /** What was passed after the message, as it is. A target that sends it away should use `toPlain()`. */
  details: readonly unknown[];
  /** Milliseconds since 1970. */
  time: number;
}

/** Where lines go. It may throw: that never reaches the app. */
export interface LogTarget {
  write(entry: LogEntry): void;
  /** Less than this is not written here, even when the level of the tag lets it through. */
  level?: LogThreshold;
  /** Nothing leaves the device, so the person using it may ask for more lines in the console of the browser. */
  isOnDevice?: boolean;
  /** Finishes what is still waiting. */
  flush?(): Promise<void>;
}
