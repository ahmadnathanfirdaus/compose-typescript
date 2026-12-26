import type { Group } from "../../runtime/composer.ts";
import { elementsOf, nameOf } from "./composables.ts";
import { el } from "./elements.ts";

interface Box { left: number; top: number; right: number; bottom: number }

/** An element without a box of its own, such as that of a ThemeScope, is where its content is. */
const boxesOf = (element: Element): Box[] => {
  const box = element.getBoundingClientRect();
  if (box.width || box.height || !element.childElementCount) return [box];
  return getComputedStyle(element).display === "contents" ? [...element.children].flatMap(boxesOf) : [box];
};
export const boxOf = (g: Group): Box | null => {
  const boxes = elementsOf(g).flatMap(boxesOf).filter((box) => box.right > box.left || box.bottom > box.top);
  if (!boxes.length) return null;
  return {
    left: Math.min(...boxes.map((box) => box.left)), top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)), bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
};

/** A frame stays this long after the last run, so something that runs all the time is framed steadily and does not flicker. */
const FLASH_MS = 450;
const MAX_FLASHES = 80;

export interface PageMarks {
  /** Goes into the shadow root of the panel. */
  readonly layer: HTMLElement;
  /** Frames one composable, with its name. */
  show(g: Group | null): void;
  flash(g: Group): void;
  clear(): void;
  /** What the panel covers of the window, because the frames are above everything. */
  leaveOut(sides: { right?: number; bottom?: number; left?: number }): void;
}

/** Frames on top of the page. They take no clicks and change no element. */
export const createPageMarks = (): PageMarks => {
  const layer = el("div", { class: "marks", popover: "manual", "aria-hidden": true });
  const label = el("span", {});
  const frame = el("div", { class: "frame" }, label);
  frame.hidden = true;
  layer.append(frame);

  const flashing = new Map<Group, { element: HTMLElement; until: number }>();
  const changed = new Set<Group>();
  let isWaiting = false;

  const put = (element: HTMLElement, { left, top, right, bottom }: Box): void => {
    element.style.transform = `translate(${left}px,${top}px)`;
    element.style.width = `${right - left}px`;
    element.style.height = `${bottom - top}px`;
  };
  /** Dialogs of the page are above everything else, so the frames have to go there after them. */
  const raise = (): void => {
    if (typeof layer.showPopover !== "function" || !layer.isConnected) return;
    const hasOthers = document.querySelector("dialog:modal, :popover-open") !== null;
    if (!layer.matches(":popover-open")) layer.showPopover();
    else if (hasOthers) {
      layer.hidePopover();
      layer.showPopover();
    }
  };

  const draw = (): void => {
    isWaiting = false;
    const now = performance.now();
    // First everything is measured, then drawn: the other way round, the browser would work out the layout for every frame.
    const boxes = [...changed].slice(0, MAX_FLASHES).filter((g) => !g.disposed).map((g) => [g, boxOf(g)] as const);
    changed.clear();
    if (boxes.length && !flashing.size) raise();
    for (const [g, box] of boxes) {
      if (!box || box.bottom < 0 || box.top > innerHeight) continue;
      let flash = flashing.get(g);
      if (!flash) {
        if (flashing.size >= MAX_FLASHES) continue;
        flashing.set(g, (flash = { element: layer.appendChild(el("div", { class: "flash" })), until: 0 }));
      }
      flash.until = now + FLASH_MS;
      put(flash.element, box);
    }
    for (const [g, { element, until }] of flashing) {
      if (until > now) continue;
      element.remove();
      flashing.delete(g);
    }
    if (flashing.size) wait();
  };
  const wait = (): void => {
    if (isWaiting) return;
    isWaiting = true;
    requestAnimationFrame(draw);
  };

  return {
    layer,
    show(g) {
      const box = g && !g.disposed ? boxOf(g) : null;
      frame.hidden = !box;
      if (!g || !box) return;
      raise();
      put(frame, box);
      label.textContent = `${nameOf(g)} ${Math.round(box.right - box.left)} × ${Math.round(box.bottom - box.top)}`;
      frame.classList.toggle("below", box.top < 24);
    },
    flash(g) {
      changed.add(g);
      wait();
    },
    leaveOut({ right = 0, bottom = 0, left = 0 }) {
      layer.style.clipPath = `inset(0 ${right}px ${bottom}px ${left}px)`;
    },
    clear() {
      frame.hidden = true;
      changed.clear();
      for (const { element } of flashing.values()) element.remove();
      flashing.clear();
      if (typeof layer.hidePopover === "function" && layer.isConnected && layer.matches(":popover-open")) layer.hidePopover();
    },
  };
};
