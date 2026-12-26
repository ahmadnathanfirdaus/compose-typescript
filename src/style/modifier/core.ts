import type { Attachment, ElementRef, HostProps } from "../../host/types.ts";
import { withObserver } from "../../runtime/state.ts";
import { currentRegistry, type Condition } from "../css-registry.ts";
import { includesProperty, isShorthand } from "../shorthands.ts";

type Handler = (event: any) => void;

/** Inline style that code keeps up to date later. `source` tells whether two of them are the same. */
interface LiveStyle {
  source: unknown;
  read: () => Record<string, string>;
}
interface Data {
  /** Keys are "condition|property". */
  decls: ReadonlyMap<string, string>;
  inline: ReadonlyMap<string, string>;
  live: ReadonlyMap<string, LiveStyle>;
  attributes: ReadonlyMap<string, string | number | boolean>;
  events: ReadonlyMap<string, Handler>;
  attachments: ReadonlyMap<string, Attachment>;
  condition: Condition;
  ref: ElementRef<any> | undefined;
}
const EMPTY: Data = {
  decls: new Map(), inline: new Map(), live: new Map(), attributes: new Map(), events: new Map(), attachments: new Map(), condition: "base", ref: undefined,
};

/**
 * The last attachment of a name wins, except names ending in "+": those add up, like two onKeyEvent() calls in Compose.
 * They get a number by position, so the same chain has the same names on every recomposition.
 */
const addAttachment = (to: Map<string, Attachment>, attachment: Attachment): Map<string, Attachment> => {
  const base = attachment.name.replace(/\+\d+$/, "+");
  let name = base;
  if (base.endsWith("+")) for (let n = 1; to.has(name); n++) name = base + n;
  return to.set(name, name === attachment.name ? attachment : { ...attachment, name });
};

/** Adds declarations. A short property takes the parts away that were there before, so the later one always wins. */
const merge = (before: ReadonlyMap<string, string>, added: Iterable<readonly [string, string]>): Map<string, string> => {
  const next = new Map(before);
  for (const [k, value] of added) {
    const at = k.indexOf("|") + 1;
    const property = k.slice(at);
    if (isShorthand(property)) for (const other of next.keys()) if (other.startsWith(k) && includesProperty(property, other.slice(at))) next.delete(other);
    next.set(k, value);
  }
  return next;
};

const NESTED = "Modifier conditions (hover, md, ...) cannot be nested.";

/** What every modifier is built from: CSS, attributes, events, and attached behavior. Layers add the named methods. */
export class ModifierCore {
  constructor(private readonly data: Data = EMPTY) {}

  private copy(change: Partial<Data>): this {
    return new (this.constructor as new (data: Data) => this)({ ...this.data, ...change });
  }

  /** Escape hatch for any CSS property. */
  css(declarations: Record<string, string>): this {
    return this.copy({ decls: merge(this.data.decls, Object.entries(declarations).map(([p, v]) => [`${this.data.condition}|${p}`, v] as const)) });
  }

  private when(condition: Condition, block: (m: this) => this): this {
    if (this.data.condition !== "base") throw new Error(NESTED);
    return block(this.copy({ condition })).copy({ condition: "base" });
  }

  /** While the pointer is over it. Not for something switched off that also has a disabled() look. */
  hover(b: (m: this) => this) { return this.when("hover", b); }
  /** While it has the focus and should show it, which is mostly for people who use the keyboard. */
  focus(b: (m: this) => this) { return this.when("focus", b); }
  /** While it is pressed. Not for something switched off that also has a disabled() look. */
  active(b: (m: this) => this) { return this.when("active", b); }
  /** While it is open, or has opened something: aria-expanded, or the open attribute of <details> and <dialog>. */
  expanded(b: (m: this) => this) { return this.when("expanded", b); }
  /** While it is checked or pressed in: a checkbox, a radio button, aria-checked, or aria-pressed. */
  checked(b: (m: this) => this) { return this.when("checked", b); }
  /** While a checkbox is neither on nor off. */
  indeterminate(b: (m: this) => this) { return this.when("indeterminate", b); }
  /** While it is the chosen one: aria-selected, or aria-current. */
  selected(b: (m: this) => this) { return this.when("selected", b); }
  /** While what it holds is wrong: aria-invalid. */
  invalid(b: (m: this) => this) { return this.when("invalid", b); }
  /** While something inside has the focus and should show it. */
  focusWithin(b: (m: this) => this) { return this.when("focusWithin", b); }
  /** While it is switched off. Beats every other state. */
  disabled(b: (m: this) => this) { return this.when("disabled", b); }
  /** In dark mode: that of the device, the one chosen with setColorMode(), or the one of the ThemeScope around it. */
  dark(b: (m: this) => this) { return this.when("dark", b); }

  /** Screens >= 640px, or what createApp({ breakpoints }) says */
  sm(b: (m: this) => this) { return this.when("sm", b); }
  /** Screens >= 768px */
  md(b: (m: this) => this) { return this.when("md", b); }
  /** Screens >= 1024px */
  lg(b: (m: this) => this) { return this.when("lg", b); }

  /** Screens >= 1280px */
  xl(b: (m: this) => this) { return this.when("xl", b); }

  /** For values that change often (drag, progress), to avoid creating new classes. */
  style(declarations: Record<string, string>): this {
    return this.copy({ inline: new Map([...this.data.inline, ...Object.entries(declarations)]) });
  }
  attr(name: string, value: string | number | boolean): this {
    return this.copy({ attributes: new Map(this.data.attributes).set(name, value) });
  }
  /** Several attributes at once. Undefined values are left out. */
  attrs(values: Record<string, string | number | boolean | undefined>): this {
    const given = Object.entries(values).filter(([, v]) => v !== undefined) as [string, string | number | boolean][];
    return this.copy({ attributes: new Map([...this.data.attributes, ...given]) });
  }
  /** Access the real element from effects or events: see rememberElementRef(). */
  ref(target: ElementRef<any>): this {
    return this.copy({ ref: target });
  }
  on(event: string, handler: Handler): this {
    return this.copy({ events: new Map(this.data.events).set(event, handler) });
  }
  /**
   * Behavior that needs the real element. The base of size observers, gestures, and focus handling.
   * Each one adds its own listeners, so several can use the same event, while on() keeps one handler per event.
   */
  attach<T>(attachment: Attachment<T>): this {
    return this.copy({ attachments: addAttachment(new Map(this.data.attachments), attachment) });
  }
  /**
   * The first frame of a style that an attachment then follows. It is read when an element is rendered, so a chain
   * is still equal to an older one after the state behind it has moved on.
   */
  protected liveStyle(name: string, source: unknown, read: () => Record<string, string>): this {
    return this.copy({ live: new Map(this.data.live).set(name, { source, read }) });
  }
  protected attachIf(attachment?: Attachment): this {
    return attachment ? this.attach(attachment) : this;
  }

  /** The CSS of another chain. Inside hover(), md(), and the like it applies in that condition only. */
  private declsOf(data: Data): ReadonlyMap<string, string> {
    const { condition } = this.data;
    if (condition === "base") return data.decls;
    return new Map([...data.decls].map(([k, value]) => {
      if (!k.startsWith("base|")) throw new Error(NESTED);
      return [`${condition}|${k.slice("base|".length)}`, value];
    }));
  }

  /** Combine; the `other` modifier wins on conflicts. */
  then(other?: ModifierCore): this {
    if (!other) return this;
    const { data } = other;
    return this.copy({
      decls: merge(this.data.decls, this.declsOf(data)),
      inline: new Map([...this.data.inline, ...data.inline]),
      live: new Map([...this.data.live, ...data.live]),
      attributes: new Map([...this.data.attributes, ...data.attributes]),
      events: new Map([...this.data.events, ...data.events]),
      attachments: [...data.attachments.values()].reduce(addAttachment, new Map(this.data.attachments)),
      ref: data.ref ?? this.data.ref,
    });
  }

  /** What this chain says about a CSS property when no state or screen size applies, for components that follow it. */
  declared(property: string): string | undefined {
    return this.data.decls.get(`base|${property}`);
  }

  /**
   * Like then(), for components with a look of their own: what `other` sets counts in every state and on every screen, unless it
   * says more itself. So a red background stays red while hovering, although the component has another color for that.
   */
  overrideWith(other?: ModifierCore): this {
    if (!other) return this;
    const own = [...other.data.decls.keys()].filter((k) => k.startsWith("base|")).map((k) => k.slice("base|".length));
    const isReplaced = (k: string): boolean => {
      const [condition, property] = k.split("|") as [Condition, string];
      return condition !== "base" && own.some((p) => p === property || includesProperty(p, property) || includesProperty(property, p));
    };
    return this.copy({ decls: new Map([...this.data.decls].filter(([k]) => !isReplaced(k))) }).then(other);
  }

  equals(other: unknown): boolean {
    if (!(other instanceof ModifierCore)) return false;
    const [a, b] = [this.data, other.data];
    return a.ref === b.ref && sameMap(a.decls, b.decls) && sameMap(a.inline, b.inline) && sameMap(a.attributes, b.attributes) &&
      sameMap(a.live, b.live, (x, y) => x.source === y.source) &&
      sameMap(a.events, b.events) && sameMap(a.attachments, b.attachments, sameAttachment);
  }

  toProps(): Required<Pick<HostProps, "classes" | "style" | "attrs" | "on">> & Pick<HostProps, "ref" | "attachments"> {
    const registry = currentRegistry();
    const { decls, inline, live, attributes, events, attachments, ref } = this.data;
    const classes: string[] = [];
    let hasDisabledLook = false;
    for (const k of decls.keys()) hasDisabledLook ||= k.startsWith("disabled|");
    for (const [k, value] of decls) {
      const i = k.indexOf("|");
      classes.push(registry.classFor(k.slice(0, i) as Condition, k.slice(i + 1), value, hasDisabledLook));
    }
    const style: Record<string, string> = Object.assign(Object.fromEntries(inline), ...[...live.values()].map((s) => withObserver(null, s.read)));
    for (const name in style) registry.addThemesOf(style[name]);
    return {
      classes,
      style,
      attrs: Object.fromEntries(attributes),
      on: Object.fromEntries(events),
      ...(ref && { ref }),
      ...(attachments.size && { attachments: [...attachments.values()] }),
    };
  }
}

/** Options are written anew on every run; what counts is whether the caller's callbacks and values in them are the same. */
const sameValue = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) || (isPlain(a) && isPlain(b) && sameMap(new Map(Object.entries(a)), new Map(Object.entries(b))));
const isPlain = (v: unknown): v is object => typeof v === "object" && v !== null && Object.getPrototypeOf(v) === Object.prototype;
const sameAttachment = (a: Attachment, b: Attachment): boolean => Object.is(a.key, b.key) && sameValue(a.value, b.value);
const sameMap = <V>(a: ReadonlyMap<string, V>, b: ReadonlyMap<string, V>, same: (a: V, b: V) => boolean = Object.is): boolean => {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (!b.has(k) || !same(b.get(k)!, v)) return false;
  return true;
};
