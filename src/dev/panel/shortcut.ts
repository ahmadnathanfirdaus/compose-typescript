/**
 * Alt+Shift+C. Browsers leave it alone, and screen readers use Insert, Caps Lock, or Control and Option.
 * The key counts and not the letter, because with Alt a Mac types another one.
 */
export const isShortcut = (event: KeyboardEvent): boolean =>
  event.code === "KeyC" && event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && !event.repeat;
export const SHORTCUT_NAME = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌥⇧C" : "Alt+Shift+C";
export const SHORTCUT_KEYS = "Alt+Shift+C";
