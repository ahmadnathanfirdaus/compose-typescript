import { Modifier, onScrollEnds, widgetCss, type ModifierChain, type ScrollEnds } from "../../framework.ts";

// Only what is see-through in the mask counts, not its color.
const useMoreCss = widgetCss("more-sideways", [
  "[data-k-more]{mask-image:linear-gradient(90deg,transparent,black var(--k-more-left,0px),black calc(100% - var(--k-more-right,0px)),transparent)}",
  "[data-k-more~=left]{--k-more-left:36px}[data-k-more~=right]{--k-more-right:36px}",
]);

const mark = ({ start, end }: ScrollEnds, row: HTMLElement): void => {
  const isTurned = getComputedStyle(row).direction === "rtl";
  const sides = [(isTurned ? end : start) && "left", (isTurned ? start : end) && "right"].filter(Boolean);
  if (sides.length) row.setAttribute("data-k-more", sides.join(" "));
  else row.removeAttribute("data-k-more");
};

/** A row that scrolls sideways fades out where there is more. `count` is how many things are in it. Call it while composing. */
export const moreSideways = (count: number): ModifierChain => {
  useMoreCss();
  return Modifier.horizontalScroll().css({ "overflow-y": "hidden", "scrollbar-width": "none" }).then(onScrollEnds(mark, { key: count }));
};
