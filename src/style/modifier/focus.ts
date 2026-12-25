import type { Attachment } from "../../host/types.ts";
import { Modifier, type ModifierChain } from "../modifier.ts";
import { isTextEntry } from "./text-entry.ts";

export const FOCUSABLE = "a[href],button,input,select,textarea,summary,iframe,[contenteditable],[tabindex],audio[controls],video[controls]";
const UNAVAILABLE = ":disabled,[inert],[inert] *,[hidden],[hidden] *,input[type=hidden]";
export const canFocus = (el: Element) => el.matches(FOCUSABLE) && !el.matches(UNAVAILABLE);

/**
 * Moves focus from code:
 *
 *   const requester = remember(() => new FocusRequester());
 *   TextField({ modifier: Modifier.focusRequester(requester), ... });
 *   Button({ onClick: () => requester.requestFocus() }, ...);
 */
export class FocusRequester {
  private element: HTMLElement | null = null;
  private pending = false;
  readonly attachment: Attachment = {
    name: "focusRequester+", key: this, value: null,
    setup: (el) => {
      this.element = el;
      if (this.pending) this.requestFocus();
      return () => {
        if (this.element === el) this.element = null;
      };
    },
  };

  /** Focuses the element, or the first thing inside it that can have focus. False when that did not work. */
  requestFocus(options?: FocusOptions): boolean {
    const el = this.element;
    if (!el) {
      // An effect can run just before the element is ready. Later than that, a surprise focus would be worse than none.
      this.pending = true;
      queueMicrotask(() => (this.pending = false));
      return false;
    }
    this.pending = false;
    const target = canFocus(el) ? el : [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].find(canFocus) ?? el;
    if (target === el && !canFocus(el)) el.setAttribute("tabindex", "-1");
    target.focus(options);
    return el.contains(document.activeElement);
  }

  freeFocus(): boolean {
    const active = document.activeElement as HTMLElement | null;
    if (!active || !this.element?.contains(active)) return false;
    active.blur();
    return true;
  }
}

export type FocusTarget = FocusRequester | "cancel";
export interface FocusProperties {
  /** false keeps the element out of the Tab order. */
  canFocus?: boolean;
  /** Where Tab goes. Use sparingly: the order on the page is what people expect. */
  next?: FocusTarget;
  previous?: FocusTarget;
  up?: FocusTarget;
  down?: FocusTarget;
  left?: FocusTarget;
  right?: FocusTarget;
}
const ARROWS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" } as const;

/** Changes where focus goes from here. "cancel" keeps it in place. */
export const focusProperties = (p: FocusProperties): ModifierChain =>
  (p.canFocus === false ? Modifier.focusable(false) : Modifier).attach<FocusProperties>({
    name: "focusProperties", value: p,
    setup: (el, read) => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
        const arrow = ARROWS[e.key as keyof typeof ARROWS];
        if (arrow && isTextEntry(e.target)) return;
        const to = e.key === "Tab" ? read()[e.shiftKey ? "previous" : "next"] : arrow && read()[arrow];
        if (!to) return;
        // When the target is gone, let the browser choose.
        if (to === "cancel" || to.requestFocus()) e.preventDefault();
      };
      el.addEventListener("keydown", onKeyDown);
      return () => el.removeEventListener("keydown", onKeyDown);
    },
  });

export interface FocusGroupOptions {
  /** Which arrow keys move. "both" goes through the items in order with all four. */
  orientation?: "horizontal" | "vertical" | "both";
  /** Go from the last item to the first. */
  wrap?: boolean;
  /** Click the item that gets focus through an arrow key, like a native radio group. */
  selectOnFocus?: boolean;
}

/**
 * One Tab stop for a set of items; arrow keys, Home, and End move between them. Tab returns to the item used last,
 * or to the selected one. A group inside another group keeps its own items.
 */
export const focusGroup = (options: FocusGroupOptions = {}): ModifierChain =>
  Modifier.attr("data-k-focus-group", "").attach<FocusGroupOptions>({ name: "focusGroup", value: options, setup: startFocusGroup });

const SELECTED = "[aria-selected=true],[aria-checked=true],[aria-current]:not([aria-current=false]),:checked";

const startFocusGroup = (el: HTMLElement, read: () => FocusGroupOptions): (() => void) => {
  /** The tabindex each item had before this group changed it. */
  const original = new Map<HTMLElement, string | null>();
  let stop: HTMLElement | undefined;

  const items = () => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) =>
    canFocus(x) && (original.has(x) || x.getAttribute("tabindex") !== "-1") && x.parentElement!.closest("[data-k-focus-group]") === el);

  const sync = () => {
    const list = items();
    const focused = list.find((x) => x === document.activeElement);
    stop = focused ?? list.find((x) => x.matches(SELECTED)) ?? list.find((x) => x === stop) ?? list[0];
    for (const x of list) {
      if (!original.has(x)) original.set(x, x.getAttribute("tabindex"));
      const wanted = x === stop ? "0" : "-1";
      if (x.getAttribute("tabindex") !== wanted) x.setAttribute("tabindex", wanted);
    }
    for (const x of original.keys()) if (!el.contains(x)) original.delete(x);
    return list;
  };

  const target = (e: KeyboardEvent, list: HTMLElement[]): number | undefined => {
    const { orientation = "both", wrap = true } = read();
    const last = list.length - 1;
    if (e.key === "Home") return 0;
    if (e.key === "End") return last;
    const rtl = getComputedStyle(el).direction === "rtl";
    const step = {
      ...(orientation !== "horizontal" && { ArrowDown: 1, ArrowUp: -1 }),
      ...(orientation !== "vertical" && { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }),
    }[e.key];
    if (!step) return undefined;
    const to = list.indexOf(document.activeElement as HTMLElement) + step;
    return wrap ? (to + list.length) % list.length : Math.min(last, Math.max(0, to));
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || isTextEntry(e.target)) return;
    const list = items();
    if (!list.includes(document.activeElement as HTMLElement)) return;
    const to = target(e, list);
    if (to === undefined) return;
    e.preventDefault();
    const next = list[to];
    if (next === document.activeElement) return;
    next.focus();
    if (read().selectOnFocus) next.click();
  };

  const observer = new MutationObserver(sync);
  observer.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-selected", "aria-checked", "aria-current", "disabled"] });
  el.addEventListener("focusin", sync);
  el.addEventListener("keydown", onKeyDown);
  sync();
  return () => {
    observer.disconnect();
    el.removeEventListener("focusin", sync);
    el.removeEventListener("keydown", onKeyDown);
    for (const [x, tabindex] of original) tabindex === null ? x.removeAttribute("tabindex") : x.setAttribute("tabindex", tabindex);
  };
};

export interface FocusState {
  /** This element itself. */
  isFocused: boolean;
  /** This element, or something inside it. */
  hasFocus: boolean;
}

export const onFocusChanged = (action: (state: FocusState) => void): ModifierChain =>
  Modifier.attach({
    name: "onFocusChanged+", value: action,
    setup: (el, read) => {
      let last: FocusState = { isFocused: false, hasFocus: false };
      const report = (active: EventTarget | null) => {
        const next = { isFocused: active === el, hasFocus: el.contains(active as Node | null) };
        if (next.isFocused === last.isFocused && next.hasFocus === last.hasFocus) return;
        last = next;
        read()(next);
      };
      const onFocus = (e: FocusEvent) => report(e.target);
      const onBlur = (e: FocusEvent) => report(e.relatedTarget);
      el.addEventListener("focusin", onFocus);
      el.addEventListener("focusout", onBlur);
      // Someone can be in a field already when the exported page comes to life.
      report(document.activeElement);
      return () => {
        el.removeEventListener("focusin", onFocus);
        el.removeEventListener("focusout", onBlur);
      };
    },
  });

/** Return true when the key was handled: the browser and everything around this element then ignore it. */
export type KeyHandler = (event: KeyboardEvent) => boolean | void;

const keyHandler = (action: KeyHandler, preview: boolean): ModifierChain =>
  Modifier.attach({
    name: preview ? "onPreviewKeyEvent+" : "onKeyEvent+", value: action,
    setup: (el, read) => {
      const onKey = (e: KeyboardEvent) => {
        if (e.defaultPrevented || !read()(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      };
      el.addEventListener("keydown", onKey, preview);
      el.addEventListener("keyup", onKey, preview);
      return () => {
        el.removeEventListener("keydown", onKey, preview);
        el.removeEventListener("keyup", onKey, preview);
      };
    },
  });

/**
 * Keys pressed and released here or inside, after the element's own handling: Enter on something clickable
 * has been used already. Check event.type to tell keydown from keyup.
 */
export const onKeyEvent = (action: KeyHandler): ModifierChain => keyHandler(action, false);
/** Like onKeyEvent, but before the element itself and everything inside it. */
export const onPreviewKeyEvent = (action: KeyHandler): ModifierChain => keyHandler(action, true);
