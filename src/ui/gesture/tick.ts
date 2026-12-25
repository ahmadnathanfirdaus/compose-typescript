/** A short pulse when a gesture passes the point where letting go does something. Not every device has a motor. */
export const tick = (): void => {
  // Browsers refuse it, with a warning, before the first tap on a page.
  if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(10);
};
