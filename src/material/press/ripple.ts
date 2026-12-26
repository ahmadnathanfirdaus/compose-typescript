import { Modifier, widgetCss, type ModifierChain } from "../../framework.ts";
import { RippleAnimation, SHOWN } from "./ripple-animation.ts";

const RIPPLE = "data-m-ripple";
/** On one that does not pulse. */
const CALM = "data-m-calm";
const useRippleCss = widgetCss("material-ripple", [
  `[${RIPPLE}]{position:relative;-webkit-tap-highlight-color:transparent}`,
  `[${SHOWN}]::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--m-ripple,currentColor);opacity:0;pointer-events:none}`,
  `@media (forced-colors:active){[${SHOWN}]::before{display:none}}`,
]);

/** Scrolling starts like a tap, and would leave a ripple everywhere. */
const TOUCH_DELAY = 80;
/** What people press for itself, inside of something larger that can be pressed too. */
const CONTROL = "a[href],button,input,select,textarea,summary,label,[role=button],[tabindex]";
/** The real control of a checkbox, a radio button, or a switch, whose ripple belongs to the element around it. */
const CHOICE = "input[type=checkbox],input[type=radio]";
const OFF = ":disabled,[aria-disabled=true]";

/** The element whose ripple this is, or undefined when something inside of it was meant. */
const hostOf = (target: EventTarget | null): Element | undefined => {
  if (!(target instanceof Element)) return undefined;
  const host = target.closest(`[${RIPPLE}]`);
  const control = target.closest(CONTROL);
  if (!host || host.matches(OFF)) return undefined;
  if (!control || control === host || !host.contains(control)) return host;
  return control.matches(CHOICE) && !control.matches(OFF) ? host : undefined;
};
const isMiddle = (host: Element): boolean => host.getAttribute(RIPPLE) === "center";

const animations = new WeakMap<Element, RippleAnimation>();
const animationOf = (host: Element): RippleAnimation => {
  let own = animations.get(host);
  if (!own) animations.set(host, (own = new RippleAnimation(host)));
  return own;
};
const showsFocus = (host: Element): boolean => !host.hasAttribute(CALM) && (host.matches(":focus-visible") || host.querySelector(`:is(${CHOICE}):focus-visible`) !== null);
const letGo = (host: Element): void => animationOf(host).release(() => { if (showsFocus(host)) animationOf(host).pulse(); });

/** Calls `end` at whatever ends a press. */
const untilReleased = (host: Element, events: readonly string[], end: (e: Event) => void): void => {
  const controller = new AbortController();
  const { signal } = controller;
  const stop = (e: Event) => { controller.abort(); end(e); };
  for (const event of events) host.ownerDocument.addEventListener(event, stop, { signal, capture: true });
  host.addEventListener("pointerleave", stop, { signal });
  host.addEventListener("focusout", stop, { signal });
};

const pressByPointer = (e: PointerEvent): void => {
  const host = e.button === 0 ? hostOf(e.target) : undefined;
  if (!host) return;
  const press = () => animationOf(host).press(isMiddle(host) ? undefined : e);
  let waiting: ReturnType<typeof setTimeout> | undefined;
  if (e.pointerType === "touch") waiting = setTimeout(() => { waiting = undefined; press(); }, TOUCH_DELAY);
  else press();
  untilReleased(host, ["pointerup", "pointercancel", "dragstart", "contextmenu"], (end) => {
    if (waiting !== undefined) {
      clearTimeout(waiting);
      // It became a scroll. A short tap shows its ripple now.
      if (end.type !== "pointerup") return;
      press();
    }
    letGo(host);
  });
};
const pressByKey = (e: KeyboardEvent): void => {
  if ((e.key !== " " && e.key !== "Enter") || e.repeat) return;
  const host = hostOf(e.target);
  // Enter does nothing on a checkbox.
  if (!host || (e.key === "Enter" && (e.target as Element).matches(CHOICE))) return;
  animationOf(host).press();
  untilReleased(host, ["keyup"], () => letGo(host));
};
const focusByKey = (e: FocusEvent): void => {
  const host = hostOf(e.target);
  if (host && showsFocus(host)) animationOf(host).pulse();
};
const leave = (e: FocusEvent): void => {
  const host = hostOf(e.target);
  if (host) animations.get(host)?.release();
};

const listening = new WeakSet<Document>();
/** Once for the whole page, so a thousand rows that can be pressed have no listener of their own. */
const listen = ({ ownerDocument: page }: HTMLElement): void => {
  if (listening.has(page)) return;
  listening.add(page);
  page.addEventListener("pointerdown", pressByPointer, { capture: true, passive: true });
  page.addEventListener("keydown", pressByKey, { capture: true });
  page.addEventListener("focusin", focusByKey);
  page.addEventListener("focusout", leave);
};

export interface RippleOptions {
  /** From the middle instead of from the pointer, for round buttons with an icon. */
  centered?: boolean;
  /** The color of the text by default. */
  color?: string;
  /** false for things that people pass through with the arrow keys, such as the items of a menu, and that show the focus in another way. */
  pulses?: boolean;
}
/**
 * The wave that runs over whatever is pressed: `Modifier.clickable(open).then(ripple())`. It starts at the pointer, pulses while
 * people are on the element with the keyboard, and takes the corners of the element. Something that is switched off has none, and
 * people who asked for less motion see none. It is not for elements without room for content, such as an input or an image.
 */
export const ripple = ({ centered = false, color, pulses = true }: RippleOptions = {}): ModifierChain => {
  useRippleCss();
  const m = Modifier.attrs({ [RIPPLE]: centered ? "center" : "", [CALM]: pulses ? undefined : "" }).attach({ name: "ripple", key: null, value: null, setup: listen });
  return color ? m.css({ "--m-ripple": color }) : m;
};
