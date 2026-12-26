import { type LogThreshold, readThreshold } from "./level.ts";

/**
 * Somebody who looks into a problem on a live site types this into the console of the browser:
 *
 *   localStorage["compose-typescript:log"] = "*:i Cart:d"
 *
 * It is only ever compared with tags and levels, and only counts for targets that stay on the device.
 */
const STORAGE_KEY = "compose-typescript:log";
/** Works without a reload, and without reading the storage for every line. */
const READ_AGAIN_MILLIS = 1_000;

let choice: ReadonlyMap<string, LogThreshold> = new Map();
let readAt = -Infinity;

const parse = (text: string): Map<string, LogThreshold> => {
  const found = new Map<string, LogThreshold>();
  for (const part of text.slice(0, 1_000).split(/[\s,]+/)) {
    const colon = part.lastIndexOf(":");
    const threshold = readThreshold(part.slice(colon + 1));
    if (threshold) found.set(colon > 0 ? part.slice(0, colon) : "*", threshold);
  }
  return found;
};

const readStorage = (): string => {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return ""; // blocked, or a worker, which has none
  }
};

export const chosenByVisitor = (tag: string | undefined): LogThreshold | null => {
  if (import.meta.env.SSR) return null;
  const now = Date.now();
  if (Math.abs(now - readAt) >= READ_AGAIN_MILLIS) {
    readAt = now;
    choice = parse(readStorage());
  }
  return (tag !== undefined && choice.get(tag)) || choice.get("*") || null;
};
