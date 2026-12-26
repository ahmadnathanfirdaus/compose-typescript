import type { LogThreshold } from "./level.ts";
import { chosenByVisitor } from "./visitor-choice.ts";

/** Builds are quiet in the console of visitors. On the server somebody reads along. */
let general: LogThreshold = import.meta.env.DEV ? "v" : import.meta.env.SSR ? "i" : "w";
const ofTags = new Map<string, LogThreshold>();

/** `null` for a tag makes it follow the general level again. */
export const setThreshold = (threshold: LogThreshold | null, tag?: string): void => {
  if (tag === undefined) general = threshold ?? general;
  else if (threshold) ofTags.set(tag, threshold);
  else ofTags.delete(tag);
};

export const thresholdOf = (tag: string | undefined): LogThreshold => (tag !== undefined && ofTags.get(tag)) || general;

export const thresholdOnDevice = (tag: string | undefined): LogThreshold => chosenByVisitor(tag) ?? thresholdOf(tag);
