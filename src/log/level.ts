/** As on Android: verbose, debug, info, warning, error. */
export type LogLevel = "v" | "d" | "i" | "w" | "e";
/** Lets this level and everything above it through. "none" is silent. */
export type LogThreshold = LogLevel | "none";

const ORDER: readonly LogThreshold[] = ["v", "d", "i", "w", "e", "none"];

export const passes = (level: LogLevel, threshold: LogThreshold): boolean => ORDER.indexOf(level) >= ORDER.indexOf(threshold);

export const readThreshold = (text: string): LogThreshold | null => ORDER.find((l) => l === text.toLowerCase()) ?? null;

/** For machines, which know these words. */
export const LEVEL_NAMES: Readonly<Record<LogLevel, string>> = { v: "verbose", d: "debug", i: "info", w: "warn", e: "error" };
