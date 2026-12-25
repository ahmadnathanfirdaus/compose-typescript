import { setStyles } from "../../../animation/shared/top-layer.ts";

let region: HTMLElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Screen readers skip everything outside an open modal dialog, this one included. */
const homeFor = (element: Element): Element => element.closest("dialog[open]") ?? document.body;

/** Screen readers only notice changes in an element they already know, so call this before there is something to say. */
export const prepareLiveRegion = (near: Element): HTMLElement => {
  if (!region) {
    region = document.createElement("div");
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "assertive");
    setStyles(region, { position: "absolute", width: "1px", height: "1px", margin: "-1px", overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap" });
  }
  const home = homeFor(near);
  if (region.parentElement !== home) home.append(region);
  return region;
};

/** Says something at once. What was being said is no longer true while things move. "polite" waits for its turn. */
export const announce = (near: Element, text: string | undefined, politeness: "assertive" | "polite" = "assertive"): void => {
  if (!text) return;
  const target = prepareLiveRegion(near);
  target.setAttribute("aria-live", politeness);
  clearTimeout(timer);
  target.textContent = "";
  timer = setTimeout(() => {
    target.textContent = text;
    timer = setTimeout(() => { target.textContent = ""; }, 5000);
  }, 50);
};
