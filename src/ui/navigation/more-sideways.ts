import { Modifier, widgetCss, type ModifierChain } from "../../framework.ts";

// Only what is see-through in the mask counts, not its color.
const useMoreCss = widgetCss("more-sideways", [
  "[data-k-more]{mask-image:linear-gradient(90deg,transparent,black var(--k-more-left,0px),black calc(100% - var(--k-more-right,0px)),transparent)}",
  "[data-k-more~=left]{--k-more-left:36px}[data-k-more~=right]{--k-more-right:36px}",
]);

const watch = (row: HTMLElement): (() => void) => {
  const update = () => {
    const rest = row.scrollWidth - row.clientWidth;
    const from = Math.abs(row.scrollLeft);
    const isTurned = getComputedStyle(row).direction === "rtl";
    const [before, after] = [from > 1, from < rest - 1];
    const sides = [(isTurned ? after : before) && "left", (isTurned ? before : after) && "right"].filter(Boolean);
    if (sides.length) row.setAttribute("data-k-more", sides.join(" "));
    else row.removeAttribute("data-k-more");
  };
  update();
  row.addEventListener("scroll", update, { passive: true });
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
  for (const box of [row, ...row.children]) observer?.observe(box);
  return () => {
    row.removeEventListener("scroll", update);
    observer?.disconnect();
  };
};

/** A row that scrolls sideways fades out where there is more. `count` is how many things are in it. Call it while composing. */
export const moreSideways = (count: number): ModifierChain => {
  useMoreCss();
  return Modifier.horizontalScroll().css({ "overflow-y": "hidden", "scrollbar-width": "none" }).attach({ name: "moreSideways", key: count, value: null, setup: watch });
};
