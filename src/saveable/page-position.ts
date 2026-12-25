let isRestored = false;

/**
 * A lazy list finds its way back by the row that was on the screen, which stays right when rows above it turn out to
 * have other heights. The router only knows the position in px, so where a list was first, it leaves the page alone.
 */
export const notePageRestored = (): void => {
  isRestored = true;
};
/** Before another page, or another query of this one, is shown. */
export const forgetPageRestored = (): void => {
  isRestored = false;
};
export const isPageRestored = (): boolean => isRestored;
