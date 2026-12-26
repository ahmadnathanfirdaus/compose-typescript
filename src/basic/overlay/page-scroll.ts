let locks = 0;
let unlock = () => {};

const lock = (): (() => void) => {
  const root = document.documentElement;
  const before = { overflow: root.style.overflow, scrollbarGutter: root.style.scrollbarGutter };
  // Without its scrollbar the page would become wider and jump, so its room is kept.
  if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
  root.style.overflow = "hidden";
  return () => Object.assign(root.style, before);
};

/** Keeps the page behind an overlay in place. Several overlays can ask for it; the last one to stop lets go. */
export const lockPageScroll = (): (() => void) => {
  if (!locks++) unlock = lock();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (!--locks) unlock();
  };
};
