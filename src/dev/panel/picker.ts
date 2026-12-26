import type { Group } from "../../runtime/composer.ts";
import { makerOf } from "../../runtime/failures.ts";
import { isComposable, isShown, nameOf, parentsOf, type Shown } from "./composables.ts";
import { el } from "./elements.ts";
import type { PageMarks } from "./page-marks.ts";
import type { SourcePlaces } from "./source-places.ts";

/** The composable that made an element, or one around it. */
export const composableAt = (element: Element | null): Group | null => {
  for (let at = element; at; at = at.parentElement) {
    const maker = makerOf(at);
    if (!maker || maker.disposed) continue;
    return isComposable(maker) ? maker : (parentsOf(maker).next().value ?? null);
  }
  return null;
};

/** The nearest one that is called in the code of the app: inside of a Button, that is the Button and not its parts. */
export const nearestOfApp = (g: Group | null, places: SourcePlaces): Group | null => {
  if (!g) return null;
  const isWanted = (each: Group): boolean => isShown(each, "called", places);
  return [g, ...parentsOf(g)].find(isWanted) ?? g;
};

export interface PickerOptions {
  /** Where the keyboard starts. */
  from: Element | null;
  shown: Shown;
  places: SourcePlaces;
  marks: PageMarks;
  /** The host of the panel, which is in front of the page. */
  host: Element;
  onPick(g: Group | null): void;
}

/** The page must not notice any of this while something is chosen on it. */
const SWALLOWED = ["pointerdown", "pointerup", "mousedown", "mouseup", "dblclick", "contextmenu", "touchstart", "touchend"] as const;

/**
 * A layer over the page keeps the pointer away from it. It is out of reach while the page has a modal dialog, and that is why
 * the events are caught at the window. With the keyboard: up and down go through the composables around, Enter takes one,
 * Escape stops.
 */
export const startPicking = ({ from, shown, places, marks, host, onPick }: PickerOptions): { layer: HTMLElement; stop(): void } => {
  let path: Group[] = [];
  let index = 0;
  const hint = el("p", { class: "hint", role: "status" }, "Choose an element on the page. Escape stops.");
  const layer = el("div", { class: "picking", tabindex: -1, role: "group", "aria-label": "Choosing an element on the page" }, hint);

  const aim = (element: Element | null): void => {
    const innermost = composableAt(element);
    const target = shown === "all" ? innermost : nearestOfApp(innermost, places);
    if (target && target === path[0]) return;
    path = target ? [target, ...[...parentsOf(target)].filter((g) => isShown(g, shown === "all" ? "all" : "called", places))] : [];
    index = 0;
    marks.show(target);
  };
  const aimAt = ({ clientX, clientY }: MouseEvent): void => aim(document.elementsFromPoint(clientX, clientY).find((element) => element !== host) ?? null);
  const finish = (g: Group | null): void => {
    stop();
    onPick(g);
  };
  const go = (by: number): void => {
    index = Math.max(0, Math.min(path.length - 1, index + by));
    marks.show(path[index] ?? null);
    hint.textContent = path[index] ? nameOf(path[index]) : "Nothing here was made by a composable.";
  };

  const swallow = (event: Event): void => {
    event.stopImmediatePropagation();
    if (event.type === "mousedown" || event.type === "contextmenu") event.preventDefault();
  };
  const move = (event: PointerEvent): void => {
    event.stopImmediatePropagation();
    aimAt(event);
  };
  const click = (event: MouseEvent): void => {
    swallow(event);
    event.preventDefault();
    aimAt(event);
    finish(path[index] ?? null);
  };
  const keydown = (event: KeyboardEvent): void => {
    const keys: Record<string, () => void> = {
      Escape: () => finish(null), Enter: () => finish(path[index] ?? null), ArrowUp: () => go(1), ArrowDown: () => go(-1),
    };
    if (!keys[event.key]) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    keys[event.key]();
  };

  const listening = new AbortController();
  const options = { capture: true, signal: listening.signal };
  for (const type of SWALLOWED) window.addEventListener(type, swallow, options);
  window.addEventListener("pointermove", move, options);
  window.addEventListener("click", click, options);
  window.addEventListener("keydown", keydown, options);
  const stop = (): void => {
    listening.abort();
    layer.remove();
    marks.show(null);
  };
  if (from) aim(from);
  return { layer, stop };
};
