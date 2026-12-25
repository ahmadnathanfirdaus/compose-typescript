const NOT_TYPED = new Set(["button", "submit", "reset", "checkbox", "image", "file", "color"]);

/** Fields that need arrow keys and dragging for themselves: text, sliders, radio buttons, and lists. */
export const isTextEntry = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return !NOT_TYPED.has(target.type);
  return target.isContentEditable || target.closest("textarea,select") !== null;
};
