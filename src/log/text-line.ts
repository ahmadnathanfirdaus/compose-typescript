import { LEVEL_NAMES } from "./level.ts";
import { type Plain, plainText, toPlain } from "./plain.ts";
import type { LogEntry } from "./target.ts";

/** Text of a visitor must not be able to start a line of its own, or change the colors of a terminal. */
const oneLine = (text: string): string =>
  text.replace(/\s*\n\s*/g, " | ").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, "0")}`);

const detailText = (detail: unknown): string => {
  const plain = toPlain(detail);
  if (typeof plain === "string") return plain;
  if (!(detail instanceof Error)) return JSON.stringify(plain);
  const { name, message, stack, ...more } = plain as { [name: string]: Plain };
  return [`${name}: ${message}`, stack, Object.keys(more).length && JSON.stringify(more)].filter(Boolean).join("\n");
};

export const textLine = ({ level, tag, message, details, time }: LogEntry): string =>
  oneLine([`${new Date(time).toISOString()} ${level.toUpperCase()}/${tag}: ${plainText(message)}`, ...details.map(detailText)].join(" "));

export const jsonLine = ({ level, tag, message, details, time }: LogEntry): string =>
  JSON.stringify({
    time: new Date(time).toISOString(), level: LEVEL_NAMES[level], tag, message: plainText(message),
    ...(details.length && { details: details.map(toPlain) }),
  });
