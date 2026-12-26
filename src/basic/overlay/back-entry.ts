/** The overlays that were open when an entry was made, by token. Kept next to what the router stores there. */
const tokens = (): string[] => history.state?.overlays ?? [];
/** Which page of the history this is, as the router counts them. */
const page = (): unknown => history.state?.entry?.position;

/** Takes the entry of a closed overlay out of the history again. */
const leave = (token: string): void => {
  // A moment later, because closing is often followed by going to another page, and then there is nothing to undo.
  setTimeout(() => {
    const open = tokens();
    if (open.at(-1) === token) history.back();
    // An overlay on top of this one is still on its way out.
    else if (open.includes(token)) addEventListener("popstate", () => leave(token), { once: true });
  });
};

/**
 * Adds a step to the browser history, so the back button closes the overlay instead of leaving the page.
 * Call the result when the overlay closes in another way.
 */
export const addBackEntry = (onBack: () => void): (() => void) => {
  const token = Math.random().toString(36).slice(2);
  // The router scrolls to the stored place when it returns to an entry. That has to be where the page is now.
  history.replaceState({ ...history.state, scroll: scrollY }, "");
  history.pushState({ ...history.state, overlays: [...tokens(), token] }, "");

  const own = page();
  const onPopState = () => {
    // On another page there is nothing to go back to. The router takes the overlay away with its page, or returns here first.
    if (tokens().includes(token) || page() !== own) return;
    removeEventListener("popstate", onPopState);
    closed = true;
    onBack();
  };
  let closed = false;
  addEventListener("popstate", onPopState);
  return () => {
    if (closed) return;
    closed = true;
    removeEventListener("popstate", onPopState);
    leave(token);
  };
};
