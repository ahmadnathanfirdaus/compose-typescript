/** The choice made earlier on this device, or null. For event handlers and effects, e.g. to send without asking again. */
export const readImageQuality = (storageKey: string): string | null => {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null; // Storage is blocked. Then nothing is remembered.
  }
};
/** Remembers a choice for readImageQuality(). */
export const writeImageQuality = (storageKey: string, value: string): void => {
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    // Full or blocked. The choice still counts for now.
  }
};
