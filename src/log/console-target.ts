import type { LogThreshold } from "./level.ts";
import type { LogTarget } from "./target.ts";
import { jsonLine, textLine } from "./text-line.ts";

/** `d` is not console.debug, which Chrome hides until somebody turns "Verbose" on. */
const METHODS = { v: "debug", d: "log", i: "info", w: "warn", e: "error" } as const;

export interface ConsoleLogOptions {
  level?: LogThreshold;
  /** On the server: one JSON object per line, for services that collect them. */
  json?: boolean;
}

/** In the browser objects can be opened and are shown as they are. On the server it is one line of text, without secrets. */
export const consoleLogTarget = ({ level, json = false }: ConsoleLogOptions = {}): LogTarget => ({
  level,
  isOnDevice: true,
  write: (entry) => {
    const method = METHODS[entry.level];
    if (import.meta.env.SSR) console[method](json ? jsonLine(entry) : textLine(entry));
    // The texts are values of the format, so a "%" in them stays one.
    else console[method]("%c%s%c %s", "font-weight:bold", `${entry.level.toUpperCase()}/${entry.tag}`, "", entry.message, ...entry.details);
  },
});
