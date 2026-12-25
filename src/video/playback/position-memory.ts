const STORAGE_KEY = "compose-typescript:media-positions";
const MAX_ENTRIES = 100;
/** Nobody wants to be brought back to a few seconds from the start, or to the credits. */
const MARGIN_MILLIS = 5000;

type Entry = [name: string, positionMs: number];

const readAll = (): Entry[] => {
  try {
    const found: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(found) ? found.filter((e): e is Entry => Array.isArray(e) && typeof e[1] === "number") : [];
  } catch {
    return []; // storage is blocked, or someone else wrote to it
  }
};

export const savedPosition = (name: string): number | null => readAll().find(([n]) => n === name)?.[1] ?? null;

/** Forgets positions near the start and the end. */
export const savePosition = (name: string, positionMs: number, durationMs: number | null): void => {
  const others = readAll().filter(([n]) => n !== name);
  const isWorthIt = positionMs > MARGIN_MILLIS && (durationMs === null || positionMs < durationMs - MARGIN_MILLIS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(isWorthIt ? [...others, [name, Math.round(positionMs)]].slice(-MAX_ENTRIES) : others));
  } catch {
    // Full or blocked. Playing matters more than remembering.
  }
};
