/** Not those that only the arrow keys reach: of a list with one stop for Tab, that stop gets the focus. */
const CONTROLS = ":is(a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex='0']):not([tabindex='-1'])";

/** Moves the focus into a popup, and back to where it was. */
export const holdFocus = (popup: HTMLElement, before: Element | null): (() => void) => {
  const focused = before as HTMLElement | null;
  const parent = popup.parentElement;
  // Safari does not focus a button on click, so look for the button that opened this. It may be inside something else, such as a badge.
  const buttons = [...(parent?.querySelectorAll<HTMLElement>("[aria-haspopup=dialog]") ?? [])].filter((x) => !popup.contains(x));
  const opener = parent?.contains(focused) ? focused : buttons.find((x) => x.parentElement === parent) ?? buttons.find((x) => x.ariaExpanded === "true") ?? buttons[0] ?? focused;
  const first = popup.querySelector<HTMLElement>("[autofocus]") ?? popup.querySelector<HTMLElement>(CONTROLS) ?? popup;
  first.focus({ preventScroll: true });
  return () => {
    if (popup.contains(document.activeElement)) opener?.focus({ preventScroll: true });
  };
};

/** For a popup that holds the focus: Tab past the last control goes on with the page, so the popup is no longer needed. */
export const closeWhenLeft = (expanded: boolean, onDismiss: () => void) => ({
  focusout: (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null;
    if (expanded && to && !(e.currentTarget as HTMLElement).contains(to)) onDismiss();
  },
});
