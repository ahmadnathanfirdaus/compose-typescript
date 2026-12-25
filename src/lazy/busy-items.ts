const isPlaying = (media: HTMLMediaElement): boolean => !media.paused && !media.ended;

export const isFocused = (el: HTMLElement): boolean => el.contains(document.activeElement);

/** Whether people would notice this item being taken off the page: focus, selected text, sound, or a full screen. */
export const isBusy = (el: HTMLElement): boolean => {
  if (isFocused(el)) return true;
  if ([...el.querySelectorAll<HTMLMediaElement>("video,audio")].some(isPlaying)) return true;
  if ([document.fullscreenElement, document.pictureInPictureElement].some((active) => active && el.contains(active))) return true;
  const selection = document.getSelection?.();
  return Boolean(selection && !selection.isCollapsed && selection.containsNode(el, true));
};
