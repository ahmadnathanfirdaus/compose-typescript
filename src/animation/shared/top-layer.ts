import { inheritedTokens } from "../../style/theme/inherited-tokens.ts";
import { Colors, Shapes, kebab } from "../../style/theme.ts";

const LAYER: Record<string, string> = {
  position: "fixed", inset: "0", width: "auto", height: "auto", "max-width": "none", "max-height": "none", margin: "0", padding: "0", border: "0",
  background: "none", overflow: "visible", "pointer-events": "none", "z-index": "2147483647",
};

/**
 * An empty sheet above everything, dialogs included, for things that move across the page. It never catches a click, and
 * screen readers do not see it.
 */
export const openTopLayer = (): { element: HTMLElement; close: () => void } => {
  const element = document.createElement("div");
  for (const name in LAYER) element.style.setProperty(name, LAYER[name]);
  element.setAttribute("popover", "manual");
  element.setAttribute("aria-hidden", "true");
  element.inert = true;
  document.body.append(element);
  element.showPopover?.();
  return { element, close: () => element.remove() };
};

const INHERITED = ["color", "font", "letter-spacing", "text-align", "text-transform", "white-space", "direction", "color-scheme"];
const THEME = [...Object.keys(Colors).map((c) => `--k-${kebab(c)}`), ...Object.keys(Shapes).map((s) => `--k-shape-${kebab(s)}`)];

/** What an element gets from the elements around it, for a copy that is shown somewhere else. */
export const inheritedStyles = (element: Element): Record<string, string> => {
  const around = element.parentElement;
  if (!around) return {};
  const computed = getComputedStyle(around);
  // Only part of a page can have its own theme, and then it is inside one of these.
  const hasOwnTheme = around.closest("[data-k-through]") !== null;
  const names = hasOwnTheme ? [...INHERITED, ...THEME] : INHERITED;
  return {
    ...Object.fromEntries(names.map((name) => [name, computed.getPropertyValue(name)]).filter(([, value]) => value)),
    ...(hasOwnTheme && inheritedTokens(around)),
  };
};

export const setStyles = (element: HTMLElement, styles: Record<string, string>): void => {
  for (const name in styles) element.style.setProperty(name, styles[name]);
};

/** Attributes that would make the copy do something: be found, be chosen, play, or start an animation of its own. */
const ACTIVE = ["id", "name", "for", "autofocus", "autoplay", "data-testid", "data-k-reveal"];

const PLACE: Record<string, string> = {
  position: "relative", inset: "auto", margin: "0", transform: "none", translate: "none", rotate: "none", scale: "none", opacity: "1", visibility: "visible",
  "max-width": "none", "max-height": "none", "min-width": "0", "min-height": "0", animation: "none", transition: "none", "box-sizing": "border-box", "list-style": "none",
};

/** A picture of an element: it looks the same, but does nothing. */
export const copyOf = (element: HTMLElement): HTMLElement => {
  let copy = element.cloneNode(true) as HTMLElement;
  const originals = [element, ...element.querySelectorAll<HTMLElement>("*")];
  [copy, ...copy.querySelectorAll<HTMLElement>("*")].forEach((node, i) => {
    for (const name of ACTIVE) node.removeAttribute(name);
    if (/^(enter|slide|leave)$/.test(node.getAttribute("data-k-motion") ?? "")) node.removeAttribute("data-k-motion");
    const drawn = drawnCopy(originals[i], node);
    if (drawn && node === copy) copy = drawn;
    else if (drawn) node.replaceWith(drawn);
  });
  setStyles(copy, PLACE);
  return copy;
};

/** A copied canvas is empty, and a copied video starts from the beginning, so both get what is on screen now. */
const drawnCopy = (from: HTMLElement, to: HTMLElement): HTMLCanvasElement | null => {
  const isVideo = from instanceof HTMLVideoElement;
  if (!isVideo && !(from instanceof HTMLCanvasElement)) return null;
  const [width, height] = isVideo ? [from.videoWidth, from.videoHeight] : [from.width, from.height];
  if (!width || !height || (isVideo && from.readyState < 2)) return null;
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  canvas.getContext("2d")?.drawImage(from, 0, 0, width, height);
  canvas.className = to.className;
  canvas.style.cssText = to.style.cssText;
  return canvas;
};
