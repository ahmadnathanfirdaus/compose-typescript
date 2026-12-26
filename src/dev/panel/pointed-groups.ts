import type { Group } from "../../runtime/composer.ts";

const groups = new WeakMap<Element, () => Group | undefined>();
/** While the pointer is over this element, the composable is framed on the page. */
export const pointsTo = <E extends Element>(element: E, g: () => Group | undefined): E => {
  groups.set(element, g);
  return element;
};

/** Listens at what stays: an element that is made anew below the pointer would never say that the pointer has left. */
export const watchPointer = (container: HTMLElement, onHover: (g: Group | null) => void): void => {
  container.addEventListener("pointerover", (event) => {
    let at = event.target as Element | null;
    while (at && at !== container && !groups.has(at)) at = at.parentElement;
    onHover((at && groups.get(at)?.()) ?? null);
  });
  container.addEventListener("pointerleave", () => onHover(null));
};
