/** Measures how much of the screen the on-screen keyboard covers, for var(--k-keyboard). Phones do not make the page smaller for it. */
export const followKeyboard = (dialog: HTMLElement): (() => void) => {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  const update = () => {
    // Zooming in makes the visible part smaller as well.
    const covered = viewport.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    dialog.style.setProperty("--k-keyboard", `${Math.round(covered)}px`);
  };
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  update();
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
};
