import { flushSync } from "../runtime/composer.ts";
import { tellAboutEvent } from "../runtime/failures.ts";
import type { Host, HostNode, HostProps } from "./types.ts";

const SVG = "http://www.w3.org/2000/svg";

interface Meta {
  props: HostProps;
  handlers: Record<string, ((e: any) => void) | undefined>;
}

/**
 * Which elements can stay where they are, given their old positions (-1 for new ones): the longest run that is already
 * in order. Moving an element takes its focus away, restarts its frames, and pauses its media.
 */
const longestRun = (positions: number[]): Set<number> => {
  /** ends[n] is the entry with the lowest position that a run of n + 1 can end with. */
  const ends: number[] = [];
  const before = new Array<number>(positions.length);
  positions.forEach((position, i) => {
    if (position < 0) return;
    let [low, high] = [0, ends.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (positions[ends[middle]] < position) low = middle + 1;
      else high = middle;
    }
    before[i] = low ? ends[low - 1] : -1;
    ends[low] = i;
  });
  const run = new Set<number>();
  for (let i = ends.at(-1) ?? -1; i >= 0; i = before[i]) run.add(i);
  return run;
};

export class DomHost implements Host {
  readonly interactive = true;
  private meta = new WeakMap<Element, Meta>();
  /** The next child not yet claimed during hydration. */
  private cursors: Map<Element, Element | null> | null;

  constructor(container: Element, hydrate: boolean) {
    this.cursors = hydrate ? new Map([[container, container.firstElementChild]]) : null;
  }

  finishHydration(): void {
    this.cursors = null;
  }

  /** Whether the next element of the finished HTML inside `parent` has this mark. */
  isNext(parent: HostNode, tag: string, attribute: string, value: string): boolean {
    const next = this.cursors?.get(parent as Element);
    return next?.localName === tag && next.getAttribute(attribute) === value;
  }

  /** The rest of `parent` is made anew: what is there may have been changed already by content that then failed. */
  stopHydrating(parent: HostNode): void {
    this.cursors?.set(parent as Element, null);
  }

  create(tag: string, parent: HostNode): HostNode {
    const existing = this.cursors?.get(parent as Element);
    let el: Element;
    if (existing && existing.localName === tag) {
      this.cursors!.set(parent as Element, existing.nextElementSibling);
      this.cursors!.set(existing, existing.firstElementChild);
      el = existing;
    } else {
      // HTML mismatch: create a new element; place() cleans up the leftovers.
      this.cursors?.set(parent as Element, null);
      const svg = tag === "svg" || ((parent as Element).namespaceURI === SVG && (parent as Element).localName !== "foreignObject");
      el = svg ? document.createElementNS(SVG, tag) : document.createElement(tag);
    }
    this.meta.set(el, { props: {}, handlers: {} });
    return el;
  }

  update(node: HostNode, next: HostProps): void {
    const el = node as HTMLElement;
    const meta = this.meta.get(el)!;
    const prev = meta.props;

    const prevAttrs = prev.attrs ?? {};
    const nextAttrs = next.attrs ?? {};
    for (const name in prevAttrs) if (!(name in nextAttrs)) el.removeAttribute(name);
    for (const name in nextAttrs) {
      const v = nextAttrs[name];
      if (v === prevAttrs[name]) continue;
      if (v == null || v === false) el.removeAttribute(name);
      else el.setAttribute(name, v === true ? "" : String(v));
      // The muted attribute is only an initial value; without the property, browsers block autoplay.
      if (name === "muted") (el as HTMLMediaElement).muted = Boolean(v);
    }

    const cls = next.classes?.join(" ") ?? "";
    if (cls !== (el.getAttribute("class") ?? "")) {
      if (cls) el.setAttribute("class", cls);
      else el.removeAttribute("class");
    }

    const prevStyle = prev.style ?? {};
    const nextStyle = next.style ?? {};
    for (const p in prevStyle) if (!(p in nextStyle)) el.style.removeProperty(p);
    for (const p in nextStyle) if (nextStyle[p] !== prevStyle[p]) el.style.setProperty(p, nextStyle[p]);

    if (next.text !== undefined && el.textContent !== next.text) el.textContent = next.text;
    this.syncValue(el, next.value);
    if (next.checked !== undefined) (el as HTMLInputElement).checked = next.checked;

    // One listener per event type; the latest handler is looked up when the event fires.
    const on = next.on ?? {};
    for (const type in on) {
      if (!(type in meta.handlers)) el.addEventListener(type, (e) => this.dispatch(el, meta, type, e));
    }
    for (const type in meta.handlers) if (!(type in on)) meta.handlers[type] = undefined;
    Object.assign(meta.handlers, on);

    if (next.ref) next.ref.current = el;
    meta.props = next;
  }

  private syncValue(el: Element, value: string | undefined): void {
    const input = el as HTMLInputElement;
    if (value !== undefined && input.value !== value) input.value = value;
  }

  /** The error goes on to the browser, as from any listener. An async handler fails in its promise. */
  private run(el: Element, handler: () => unknown): void {
    const fail = (error: unknown): never => {
      tellAboutEvent(el, error);
      throw error;
    };
    let result: unknown;
    try {
      result = handler();
    } catch (error) {
      fail(error);
    }
    if (result instanceof Promise) result.catch(fail);
  }

  private dispatch(el: HTMLElement, meta: Meta, type: string, e: Event): void {
    const handler = meta.handlers[type];
    if (!handler) return;
    this.run(el, () => handler(e));
    if (type !== "input" && type !== "change") return;
    // Controlled input: if state rejects the change (e.g. a digits filter), the view follows state.
    flushSync();
    const input = el as HTMLInputElement;
    const { value, checked } = meta.props;
    this.syncValue(input, value);
    if (checked !== undefined && input.checked !== checked) input.checked = checked;
  }

  place(parentNode: HostNode, children: HostNode[]): void {
    const parent = parentNode as Element;
    const props = this.meta.get(parent)?.props;
    // textarea and text-only elements are managed by update(), not by the child list.
    if (children.length === 0 && (props?.text !== undefined || parent.localName === "textarea")) return;
    const wanted = new Set(children as Element[]);
    for (const child of [...parent.childNodes]) {
      if (!wanted.has(child as Element)) child.remove();
    }
    const at = new Map([...parent.childNodes].map((child, i) => [child as Element, i]));
    const stays = longestRun((children as Element[]).map((child) => at.get(child) ?? -1));
    let next: Element | null = null;
    for (let i = children.length - 1; i >= 0; i--) {
      const child = children[i] as Element;
      if (!stays.has(i)) parent.insertBefore(child, next);
      next = child;
    }
    // A <select> value can only be applied once its <option>s exist, which may be in a group.
    const select = parent.localName === "select" ? parent : parent.localName === "optgroup" ? parent.closest("select") : null;
    if (select) this.syncValue(select, this.meta.get(select)?.props.value);
  }
}
