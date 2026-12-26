/**
 * Changes what was typed before the app sees it. Gets the whole text, and also only the part before the caret, to
 * know where the caret goes: so it should treat every character on its own.
 */
export type InputTransformation = (text: string) => string;

export const digitsOnly: InputTransformation = (text) => text.replace(/\D/g, "");
export const singleSpaces: InputTransformation = (text) => text.replace(/\s+/g, " ");
export const allCaps = (locale?: string): InputTransformation => (text) => text.toLocaleUpperCase(locale);
/** Drops everything that does not match, one character at a time: keepOnly(/[a-z0-9.]/i). */
export const keepOnly = (allowed: RegExp): InputTransformation => (text) => [...text].filter((c) => allowed.test(c)).join("");
