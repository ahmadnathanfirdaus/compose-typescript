import { icon, el } from "./elements.ts";
import { readSaved, save } from "./saved.ts";
import { SHORTCUT_KEYS, SHORTCUT_NAME } from "./shortcut.ts";

const CSS = `
:host { all: initial !important; position: fixed !important; top: calc((100% - 44px) * var(--top)) !important; right: 0 !important; z-index: 2147483646 !important; color-scheme: light dark !important; }
:host([data-side="left"]) { right: auto !important; left: 0 !important; }
button {
  --text: #1d1d20; --surface: #fff; --line: #b9b9c2; --ring: #0b6b50;
  box-sizing: border-box; display: grid; place-items: center; width: 26px; height: 44px; margin: 0; padding: 0; cursor: pointer; touch-action: none;
  color: var(--text); background: var(--surface); border: 1px solid var(--line); border-inline-end: 0; border-radius: 8px 0 0 8px; opacity: .72;
}
:host([data-side="left"]) button { border: 1px solid var(--line); border-inline-start: 0; border-radius: 0 8px 8px 0; }
button:hover, button:focus-visible, button[aria-expanded="true"] { opacity: 1; }
button:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.icon { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linejoin: round; stroke-linecap: round; }
@media (prefers-color-scheme: dark) { button { --text: #ececf0; --surface: #1f1f23; --line: #5a5a64; --ring: #7fd6b4; } }
@media print { :host { display: none !important; } }
`;
/** Further than this it is a drag and not a press. */
const DRAG_FROM = 4;

/** Stays at the edge of the window, and can be moved along both sides. */
export const createHandle = (onPress: () => void) => {
  const host = document.createElement("compose-typescript-handle");
  let { side, top } = readSaved().handle;
  const place = (): void => {
    host.dataset.side = side;
    host.style.setProperty("--top", String(top));
  };
  const move = (x: number, y: number): void => {
    side = x < innerWidth / 2 ? "left" : "right";
    top = Math.min(1, Math.max(0, (y - 22) / Math.max(1, innerHeight - 44)));
    place();
  };

  // Not a stop for the Tab key, so the order on the page is that of the page. The keys open the panel too.
  const button = el("button", {
    type: "button", tabindex: -1, "aria-label": "Developer panel", "aria-expanded": false, "aria-keyshortcuts": SHORTCUT_KEYS,
    title: `Developer panel (${SHORTCUT_NAME}). Drag to move.`,
  }, icon("layers"));
  let from: { x: number; y: number } | null = null;
  let isDragging = false;
  // The focus stays where it is on the page.
  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("pointerdown", (event) => {
    from = { x: event.clientX, y: event.clientY };
    isDragging = false;
    button.setPointerCapture?.(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (!from) return;
    isDragging ||= Math.hypot(event.clientX - from.x, event.clientY - from.y) > DRAG_FROM;
    if (isDragging) move(event.clientX, event.clientY);
  });
  const drop = (): void => {
    if (isDragging) save({ handle: { side, top } });
    from = null;
  };
  button.addEventListener("pointerup", drop);
  button.addEventListener("pointercancel", drop);
  button.addEventListener("click", () => {
    if (!isDragging) onPress();
    isDragging = false;
  });

  // What happens here is none of the business of the page.
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "touchstart", "touchend"]) host.addEventListener(type, (event) => event.stopPropagation());
  // Closed, so that nothing on the page and no test finds the button.
  host.attachShadow({ mode: "closed" }).append(el("style", {}, CSS), button);
  place();
  document.documentElement.append(host);
  return { host, button, setOpen: (isOpen: boolean): void => button.setAttribute("aria-expanded", String(isOpen)) };
};
