import type { State } from "../../runtime/state.ts";
import { announce, prepareLiveRegion } from "../../basic/text/live-region.ts";
import { pointerInput, type PointerInputScope } from "../../style/modifier/pointer-input.ts";
import type { ModifierChain } from "../../style/modifier.ts";
import type { ChartItem, ChartStep } from "../data/chart-model.ts";
import type { ChartScope } from "./chart-context.ts";

/** What is read aloud about one value. */
export const itemText = ({ props: { texts }, model }: ChartScope, item: ChartItem): string => {
  if (texts?.item) return texts.item(item);
  const value = item.valueText || (texts?.noValue ?? "–");
  // One point can say everything with its label, and a single series needs no name.
  return `${[item.label, model.series.length > 1 && item.series.name !== item.label && item.series.name].filter(Boolean).join(", ")}: ${value}`;
};

const ALONG: Record<string, ChartStep> = { Home: "first", End: "last", PageUp: "previousPage", PageDown: "nextPage" };
const stepFor = (key: string, isMirrored: boolean, isTurned: boolean): ChartStep | undefined => {
  if (key in ALONG) return ALONG[key];
  const forward = isMirrored ? "ArrowLeft" : "ArrowRight";
  const isSideways = key === "ArrowLeft" || key === "ArrowRight";
  if (!isSideways && key !== "ArrowUp" && key !== "ArrowDown") return undefined;
  const isForward = isSideways ? key === forward : key === "ArrowDown";
  if (isSideways !== isTurned) return isForward ? "next" : "previous";
  // Up goes to the series above, which comes later in a stack.
  return (isSideways ? isForward : !isForward) ? "nextSeries" : "previousSeries";
};

/** Internal: the pointer, the finger, and the keyboard on the part with the shapes. One place for Tab, whatever is in it. */
export const plotInput = (scope: State<ChartScope>, isTurned: boolean, place: (element: HTMLElement) => Element): ModifierChain => pointerInput(scope, (input: PointerInputScope) => {
  const { element, signal } = input;
  const now = () => scope.value;
  const isMirrored = () => getComputedStyle(element).direction === "rtl";
  const point = (e: MouseEvent) => {
    const box = place(element).getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = (e.clientX - box.left) / box.width;
    // Round charts are the same in every direction of writing.
    now().state.highlight(now().model.nearest({ x: place(element) === element && isMirrored() ? 1 - x : x, y: (e.clientY - box.top) / box.height }, box));
  };
  const choose = () => {
    const { props, state, model } = now();
    const item = state.active && model.itemOf(state.active);
    if (item) props.onItemClick?.(item);
  };

  input.on("pointermove", point);
  input.on("pointerdown", point);
  // A finger that is lifted leaves too, but what it chose should stay readable.
  input.on("pointerleave", (e) => { if (e.pointerType === "mouse") now().state.clear(); });
  // The page began to scroll, so the finger did not mean the chart.
  input.on("pointercancel", () => now().state.clear());
  document.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" && !element.contains(e.target as Node) && now().state.active) now().state.clear(); }, { signal });
  input.on("click", choose);
  input.on("focus", () => { prepareLiveRegion(element); });
  input.on("blur", () => now().state.clear());
  input.on("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const { state, model } = now();
    if (e.key === "Escape") {
      if (!state.active) return;
      e.stopPropagation();
      return state.clear();
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return choose();
    }
    const step = stepFor(e.key, isMirrored(), isTurned);
    if (!step) return;
    e.preventDefault();
    const next = model.step(state.active, step);
    if (!next) return;
    state.highlight(next);
    const item = model.itemOf(next);
    if (item) announce(element, itemText(now(), item));
  });
});
