/** Needs a focused, selected field, so it runs inside the open dialog if there is one: the rest of the page cannot get focus. */
const copyWithField = (text: string): void => {
  const focused = document.activeElement as HTMLElement | null;
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true; // keeps the keyboard of a phone closed
  field.setAttribute("aria-hidden", "true");
  field.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
  (focused?.closest("dialog") ?? document.body).append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  focused?.focus({ preventScroll: true });
  if (!copied) throw new DOMException("Copy was refused", "NotAllowedError");
};

/** Call from a click. Falls back to the old way on http pages and where the page is not allowed to use the clipboard. */
export const copyText = async (text: string): Promise<void> => {
  if (navigator.clipboard?.writeText) {
    try {
      return await navigator.clipboard.writeText(text);
    } catch {
      // Refused, or the page lost focus; the old way may still work.
    }
  }
  copyWithField(text);
};
