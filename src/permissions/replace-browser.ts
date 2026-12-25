/** Used by the fakes: swaps parts of the browser and puts them back. */
import { forgetAllAnswers } from "./permission-answers.ts";
import { resetTrackers } from "./permission-tracker.ts";

const originals: { target: object; name: string; descriptor: PropertyDescriptor | undefined }[] = [];

/** Replaces a property until restoreBrowser(). `undefined` makes it look like the browser does not have it. */
export const replaceInBrowser = (target: object, name: string, value: unknown): void => {
  if (!originals.some((o) => o.target === target && o.name === name)) {
    originals.push({ target, name, descriptor: Object.getOwnPropertyDescriptor(target, name) });
  }
  // Features are often looked up with "in", so a missing one has to be gone entirely.
  if (value === undefined) delete (target as Record<string, unknown>)[name];
  if (value !== undefined || name in target) Object.defineProperty(target, name, { value, configurable: true, writable: true });
};

/** Puts the browser back and forgets every answer. Call it in afterEach(), after the screen was closed. */
export const restoreBrowser = (): void => {
  for (const { target, name, descriptor } of originals.splice(0)) {
    if (descriptor) Object.defineProperty(target, name, descriptor);
    else delete (target as Record<string, unknown>)[name];
  }
  forgetAllAnswers();
  resetTrackers();
};
