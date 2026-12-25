import type { PermissionName } from "./types.ts";

export type PermissionAnswer = "granted" | "denied";
const STORAGE_PREFIX = "compose-typescript-refused:";

const answers = new Map<PermissionName, PermissionAnswer>();
const listeners = new Set<(name: PermissionName) => void>();

/** Refusals outlive the visit, because Safari goes back to "prompt" on every visit and forgets that it asked. */
const saveRefusal = (name: PermissionName, refused: boolean): void => {
  try {
    if (refused) localStorage.setItem(STORAGE_PREFIX + name, "1");
    else localStorage.removeItem(STORAGE_PREFIX + name);
  } catch {
    // Storage can be blocked; then a refusal is only known through the answer of this visit.
  }
};

/**
 * Tells the permission states what a person answered. Hooks that ask by themselves, such as rememberCamera, call this too,
 * because not every browser reports the change.
 */
export const notePermissionAnswer = (name: PermissionName, answer: PermissionAnswer): void => {
  if (answers.get(name) === answer) return;
  answers.set(name, answer);
  saveRefusal(name, answer === "denied");
  for (const listener of [...listeners]) listener(name);
};

export const answerFor = (name: PermissionName): PermissionAnswer | undefined => answers.get(name);
export const forgetAnswer = (name: PermissionName): void => void answers.delete(name);

export const wasRefused = (name: PermissionName): boolean => {
  if (answers.has(name)) return answers.get(name) === "denied";
  try {
    return localStorage.getItem(STORAGE_PREFIX + name) !== null;
  } catch {
    return false;
  }
};

export const onPermissionAnswer = (listener: (name: PermissionName) => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** For tests: as if this browser never visited the site. */
export const forgetAllAnswers = (): void => {
  answers.clear();
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(STORAGE_PREFIX)) localStorage.removeItem(key);
  } catch {
    // Nothing was stored either.
  }
};
