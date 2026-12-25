import type { Attachment } from "../../host/types.ts";
import { flushSync, key, type Content } from "../../runtime/composer.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf, withObserver } from "../../runtime/state.ts";
import { runLive } from "../../style/modifier/live.ts";
import { Modifier } from "../../style/modifier.ts";
import { Element, type WithTag } from "../element.ts";

export interface Constraints {
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
}
export interface Placeable {
  readonly width: number;
  readonly height: number;
  /** From the top left of the layout. A child that is not placed stays invisible. */
  place: (x: number, y: number) => void;
}
export interface Measurable {
  /** The child itself, e.g. to read a data attribute that says what it is. */
  readonly element: HTMLElement;
  /** Without limits the child gets its natural size. */
  measure: (constraints?: Constraints) => Placeable;
}
export interface MeasureResult {
  width: number;
  height: number;
}
/** Measure the children, place them, and return the size of the layout. `constraints.maxWidth` is the available width. */
export type MeasurePolicy = (measurables: Measurable[], constraints: { maxWidth: number }) => MeasureResult;

const OWNED = ["position", "left", "top", "margin", "width", "min-width", "max-width", "height", "min-height", "max-height", "visibility"];
const release = (el: HTMLElement, names = OWNED) => names.forEach((n) => el.style.removeProperty(n));
const limit = (v?: number) => (v === undefined || v === Infinity ? "" : `${v}px`);

const measurableOf = (element: HTMLElement, origin: { x: number; y: number }): Measurable => ({
  element,
  measure: (c = {}) => {
    const { style } = element;
    const exact = (min?: number, max?: number) => (min !== undefined && min === max ? `${min}px` : "");
    style.setProperty("position", "absolute");
    style.setProperty("left", "0");
    style.setProperty("top", "0");
    style.setProperty("margin", "0");
    style.setProperty("width", exact(c.minWidth, c.maxWidth) || "max-content");
    style.setProperty("height", exact(c.minHeight, c.maxHeight));
    style.setProperty("min-width", limit(c.minWidth));
    style.setProperty("max-width", limit(c.maxWidth));
    style.setProperty("min-height", limit(c.minHeight));
    style.setProperty("max-height", limit(c.maxHeight));
    const { offsetWidth: width, offsetHeight: height } = element;
    return {
      width, height,
      place: (x, y) => {
        style.setProperty("left", `${origin.x + x}px`);
        style.setProperty("top", `${origin.y + y}px`);
        style.removeProperty("visibility");
      },
    };
  },
});

type Wrap = (children: HTMLElement[]) => Measurable[];
interface LayoutRun {
  measure: (constraints: { maxWidth: number }, wrap: Wrap) => MeasureResult;
  /** Everything that takes part, after measuring. */
  children: () => HTMLElement[];
}

const elementsIn = (el: Element) => [...el.children].filter((x): x is HTMLElement => x instanceof HTMLElement);

/** Measures now, and again when the available width, a child, or state read by the policy changes. */
const startLayout = (el: HTMLElement, run: LayoutRun): (() => void) => {
  let watched = new Set<Element>();
  let placed = new Set<HTMLElement>();
  const resize = new ResizeObserver(() => live.refresh());
  const list = new MutationObserver(() => live.refresh());

  const observe = () => {
    const wanted = new Set<Element>([...(el.parentElement ? [el.parentElement] : []), ...placed]);
    for (const x of watched) if (!wanted.has(x)) resize.unobserve(x);
    for (const x of wanted) if (!watched.has(x)) resize.observe(x);
    watched = wanted;
  };

  const live = runLive(() => {
    // The width set last time would hide that there is more room now.
    release(el, ["width", "height"]);
    const s = getComputedStyle(el);
    const n = (v: string) => parseFloat(v) || 0;
    const [padX, padY] = [n(s.paddingLeft) + n(s.paddingRight), n(s.paddingTop) + n(s.paddingBottom)];
    const [borderX, borderY] = [n(s.borderLeftWidth) + n(s.borderRightWidth), n(s.borderTopWidth) + n(s.borderBottomWidth)];
    const maxWidth = Math.max(0, el.clientWidth - padX);
    const origin = { x: n(s.paddingLeft), y: n(s.paddingTop) };

    const { width, height } = run.measure({ maxWidth }, (children) => children.map((child) => {
      child.style.setProperty("visibility", "hidden");
      return measurableOf(child, origin);
    }));
    if (width < maxWidth) el.style.setProperty("width", `${width + padX + borderX}px`);
    el.style.setProperty("height", `${height + padY + borderY}px`);

    const children = new Set(run.children());
    for (const x of placed) if (!children.has(x)) release(x);
    placed = children;
    observe();
  });
  list.observe(el, { childList: true, subtree: true, characterData: true });

  return () => {
    live.stop();
    resize.disconnect();
    list.disconnect();
    release(el, ["width", "height"]);
    for (const x of placed) release(x);
  };
};

const FRAME = Modifier.css({ position: "relative", display: "block", width: "100%" });
/** A new policy may use other values, so it is measured again. */
const layoutAttachment = (policy: unknown, setup: (el: HTMLElement) => () => void): Attachment =>
  ({ name: "layout", key: policy, value: null, setup });

export interface LayoutProps extends WithTag {
  measurePolicy: MeasurePolicy;
}
/**
 * Your own arrangement, measured in the browser. Exported HTML shows the children in normal flow, so choose a tag and
 * order that also read well like that. The order of the children stays the order for the keyboard and screen readers.
 * Prefer Row, Column, and Grid where they are enough: CSS arranges without JavaScript.
 *
 *   Layout({ measurePolicy: (children, { maxWidth }) => {
 *     let y = 0;
 *     for (const child of children) { const p = child.measure({ maxWidth }); p.place(y / 4, y); y += p.height; }
 *     return { width: maxWidth, height: y };
 *   } }, () => { ... });
 */
export const Layout = (p: LayoutProps, content: Content): void => {
  const { measurePolicy } = p;
  Element(p.as ?? "div", {
    modifier: FRAME.then(p.modifier).attach(layoutAttachment(measurePolicy, (el) => startLayout(el, {
      measure: (constraints, wrap) => measurePolicy(wrap(elementsIn(el)), constraints),
      children: () => elementsIn(el),
    }))),
  }, content);
};

export interface SubcomposeMeasureScope {
  /** Composes `content` now and returns its elements. The id keeps its state between measurements. */
  subcompose: (slotId: string | number, content: Content) => Measurable[];
}
export interface SubcomposeLayoutProps extends WithTag {
  measurePolicy: (scope: SubcomposeMeasureScope, constraints: { maxWidth: number }) => MeasureResult;
  /** What exported HTML shows, and the page until it has been measured. */
  initial?: Content;
}
interface Slot {
  id: string | number;
  content: Content;
}
/**
 * Layout whose content depends on sizes measured on the way, e.g. as many chips as fit and then "+3".
 * Nothing can be measured during export, so give `initial`. Costs a composition per measurement; use it for small things.
 */
export const SubcomposeLayout = (p: SubcomposeLayoutProps): void => {
  const { measurePolicy, initial } = p;
  const slots = remember(() => mutableStateOf<Slot[] | null>(null));

  /** The state belongs to this layout, so writing it must not start another measurement. */
  const compose = (next: Slot[]) => withObserver(null, () => {
    const now = slots.value;
    if (now?.length === next.length && now.every((s, i) => s.id === next[i].id && s.content === next[i].content)) return;
    slots.value = next;
    flushSync();
  });
  const measure = (el: HTMLElement, constraints: { maxWidth: number }, wrap: Wrap): MeasureResult => {
    const before = withObserver(null, () => slots.value) ?? [];
    const used: Slot[] = [];
    const result = measurePolicy({
      subcompose: (id, content) => {
        if (used.some((s) => s.id === id)) throw new Error(`subcompose(): the id "${id}" is used twice.`);
        used.push({ id, content });
        // Slots from last time stay until the end, because this run may still ask for them.
        compose([...used, ...before.filter((s) => used.every((u) => u.id !== s.id))]);
        return wrap(elementsIn(el.children[used.length - 1]));
      },
    }, constraints);
    compose(used);
    return result;
  };

  Element(p.as ?? "div", {
    modifier: FRAME.then(p.modifier).attach(layoutAttachment(measurePolicy, (el) => startLayout(el, {
      measure: (constraints, wrap) => measure(el, constraints, wrap),
      children: () => [...el.children].flatMap(elementsIn),
    }))),
  }, () => {
    if (!slots.value) return initial?.();
    for (const slot of slots.value) {
      key(slot.id, () => Element("div", { modifier: Modifier.css({ display: "contents" }) }, slot.content));
    }
  });
};
