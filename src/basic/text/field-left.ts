const namesIn = (el: Element): Set<string> => new Set([...el.querySelectorAll("[name]")].map((x) => x.getAttribute("name")!));

/**
 * The name of the field that somebody left, or null while they are still in it. Fields with parts, such as a date with a
 * button, have their name on a hidden element nearby.
 */
export const fieldLeft = ({ target, relatedTarget, currentTarget }: FocusEvent): string | null => {
  const control = target as HTMLElement;
  // Another window or tab: the field still has the focus when they come back.
  if (!control.matches("input,select,textarea") || document.activeElement === control) return null;
  const own = control.getAttribute("name");
  const next = relatedTarget as HTMLElement | null;
  if (own) return next?.getAttribute("name") === own ? null : own;
  for (let around = control.parentElement; around && around !== currentTarget; around = around.parentElement) {
    const names = namesIn(around);
    if (names.size) return names.size > 1 || around.contains(next) ? null : [...names][0];
  }
  return null;
};
