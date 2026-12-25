/**
 * Core of the framework: the Group tree (the counterpart of the Compose slot table).
 *
 * The Vite plugin turns `Column(a, b)` into `$c("file:12", Column, a, b)`.
 * That key is unique per call site, so `remember` is safe inside `if` and `for`,
 * unlike React hooks.
 */
import { syncAttachments } from "./attachments.ts";
import { clearDeps, withObserver, type Observer } from "./state.ts";
import type { Host, HostNode, HostProps } from "../host/types.ts";

type Fn = (...args: any[]) => any;
export type Content = () => void;

let nextOrder = 0;

export class Group implements Observer {
  deps = new Set<any>();
  children: Group[] = [];
  fn: Fn | null = null;
  args: unknown[] = [];
  result: unknown;
  dirty = false;
  disposed = false;
  composed = false;
  node: HostNode | null = null;
  /** Value owned by remember / an effect. */
  slot: any;
  locals: Map<object, unknown> | null = null;
  onDispose: (() => void) | null = null;
  /** Lambdas made while this group ran, kept for its next run. See $m. */
  lambdas: Map<unknown, KeptLambda[]> | null = null;
  /** Owns one remembered value or effect and nothing on the page. */
  isSlot = false;
  /** Holds the content of movableContentOf(): leaving a place does not end it right away. */
  movable = false;
  /** Kept for later by ReusableContentHost, with its elements off the page. */
  hidden = false;
  depth: number;
  readonly order = nextOrder++;

  // Only used while composition is running.
  old: Group[] = [];
  pos = 0;
  used: Set<Group> | null = null;
  byKey: Map<unknown, Group[]> | null = null;
  moved = false;
  oldLambdas: Map<unknown, KeptLambda[]> | null = null;

  constructor(
    readonly key: unknown,
    public parent: Group | null,
    readonly root: Composition,
    readonly restartable: boolean,
  ) {
    this.depth = parent ? parent.depth + 1 : 0;
  }

  notify(): void {
    if (this.dirty || this.disposed) return;
    this.dirty = true;
    this.root.invalidate(this);
  }
}

let current: Group | null = null;

export const currentGroup = (api: string): Group => {
  if (!current) throw new Error(`${api} can only be called inside a composable function.`);
  return current;
};

/** Find the previous group with the same key, or create a new one. */
export const takeChild = (parent: Group, key: unknown, restartable: boolean): Group => {
  const used = (parent.used ??= new Set());
  while (parent.pos < parent.old.length && used.has(parent.old[parent.pos])) parent.pos++;

  let found: Group | undefined = parent.old[parent.pos];
  if (found && Object.is(found.key, key)) {
    parent.pos++;
  } else {
    if (!parent.byKey) {
      parent.byKey = new Map();
      for (const g of parent.old) {
        if (used.has(g)) continue;
        const list = parent.byKey.get(g.key);
        if (list) list.push(g);
        else parent.byKey.set(g.key, [g]);
      }
    }
    const list = parent.byKey.get(key);
    found = undefined;
    while (list?.length) {
      const g = list.shift()!;
      if (!used.has(g)) {
        found = g;
        break;
      }
    }
    parent.moved = true;
  }

  const group = found ?? new Group(key, parent, parent.root, restartable);
  if (found) used.add(found);
  parent.children.push(group);
  return group;
};

/** In dev, hot reload swaps old functions for their latest version. Set by hot.ts. */
let latestVersion: ((fn: Fn) => Fn) | null = null;
export const setLatestVersion = (lookup: (fn: Fn) => Fn): void => {
  latestVersion = lookup;
};
const latest = (fn: Fn): Fn => (import.meta.env.DEV && latestVersion ? latestVersion(fn) : fn);

/** Lets tests and tools see which composables run. Dev only. */
let runObserver: ((fn: Fn) => void) | null = null;
export const observeRuns = (observer: ((fn: Fn) => void) | null): void => {
  runObserver = observer;
};

export const compose = (g: Group, fn: Fn, args: unknown[]): unknown => {
  fn = latest(fn);
  if (import.meta.env.DEV && runObserver && g.restartable) runObserver(fn);
  const prev = current;
  if (g.restartable) clearDeps(g);
  g.dirty = false;
  g.fn = fn;
  g.args = args;
  g.old = g.children;
  g.children = [];
  g.pos = 0;
  g.used = null;
  g.byKey = null;
  g.moved = false;
  g.oldLambdas = g.lambdas;
  g.lambdas = null;
  current = g;
  try {
    const run = () => fn(...args);
    g.result = g.restartable ? withObserver(g, run) : run();
    g.composed = true;
    return g.result;
  } finally {
    current = prev;
    const used = g.used as Set<Group> | null;
    for (const child of g.old) {
      if (used?.has(child)) continue;
      dispose(child);
      g.moved = true;
    }
    if (g.moved) g.root.markPlacement(g);
    g.old = [];
    g.used = null;
    g.byKey = null;
    g.oldLambdas = null;
  }
};

export const dispose = (g: Group): void => {
  if (g.disposed) return;
  if (g.movable && !g.root.closing) {
    g.root.movables!.detach(g);
    return;
  }
  g.disposed = true;
  clearDeps(g);
  for (const c of g.children) dispose(c);
  g.onDispose?.();
  g.onDispose = null;
};

interface Equatable {
  equals(other: unknown): boolean;
}
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && Object.getPrototypeOf(v) === Object.prototype;

/** Plain objects are compared by content two levels deep, enough for `{ attrs: { ... }, on: { ... } }`. */
const PROPS_DEPTH = 2;
const sameArg = (a: unknown, b: unknown, depth: number): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a === "object" && a && typeof (a as Partial<Equatable>).equals === "function") {
    return (a as Equatable).equals(b);
  }
  if (depth && isPlain(a) && isPlain(b)) {
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => k in b && sameArg(a[k], b[k], depth - 1));
  }
  return false;
};

/** true while everything has to run again, because something changed that is not tracked per reader. */
let forcing = false;
export const isForcing = (): boolean => forcing;
export const withForcing = (force: boolean, block: () => void): void => {
  const before = forcing;
  forcing ||= force;
  try {
    block();
  } finally {
    forcing = before;
  }
};

/** Skipping: with the same arguments and no changed state there is no need to run again. */
export const composeUnlessSame = (g: Group, fn: Fn, args: unknown[]): unknown => {
  if (g.composed && g.fn === fn && g.args.length === args.length) {
    let same = true;
    for (let i = 0; i < args.length; i++) {
      // An equal argument stays the old object, so lambdas that capture it can stay the same too.
      if (sameArg(g.args[i], args[i], PROPS_DEPTH)) args[i] = g.args[i];
      else same = false;
    }
    if (same && !g.dirty && !forcing) return g.result;
  }
  return compose(g, fn, args);
};

/** A composable call. Inserted by the plugin, never written by hand. */
export const $c = (key: unknown, fn: Fn, ...args: unknown[]): unknown => {
  fn = latest(fn);
  if (!current) return fn(...args);
  return composeUnlessSame(takeChild(current, key, true), fn, args);
};

interface KeptLambda {
  lambda: Fn;
  captures: unknown[];
}

/**
 * A lambda and the values it captures. Gives back the one from the previous run while those values are the same,
 * so what receives it can be skipped. Inserted by the plugin, which knows the captures.
 */
export const $m = <F extends Fn>(key: unknown, lambda: F, ...captures: unknown[]): F => {
  if (!current) return lambda;
  const lambdas = (current.lambdas ??= new Map());
  let list = lambdas.get(key);
  if (!list) lambdas.set(key, (list = []));
  // One call site can run many times here, in a loop without key(). Those are matched by position, like groups.
  const before = current.oldLambdas?.get(key)?.[list.length];
  const kept = before && before.captures.every((v, i) => Object.is(v, captures[i])) ? before : { lambda, captures };
  list.push(kept);
  return kept.lambda as F;
};

/** For composables that return a value (`remember*`): not restartable, never skipped. */
export const $r = (key: unknown, fn: Fn, ...args: unknown[]): unknown => {
  if (!current) return latest(fn)(...args);
  return compose(takeChild(current, key, false), fn, args);
};

/** Gives an item its identity, like `key(id) { ... }` in Compose. */
export const key = <T>(id: unknown, content: () => T): T => {
  const parent = currentGroup("key()");
  return compose(takeChild(parent, `key:${typeof id}:${String(id)}`, false), content, []) as T;
};

/** A small group holding one value, the basis of remember and effects. */
export const slotGroup = (name: string): Group => {
  const g = takeChild(currentGroup(name), `#${name}`, false);
  g.isSlot = true;
  return g;
};

/** The lowest-level primitive: one HTML element. */
export const emit = (tag: string, props: HostProps, content?: Content): void => {
  const parent = currentGroup("emit");
  if (import.meta.env.DEV && content && props.text !== undefined) {
    throw new Error(`<${tag}>: "text" and content cannot be used together. Use Text() inside the content.`);
  }
  const g = takeChild(parent, `<${tag}>`, false);
  const { host } = g.root;
  if (!g.node) {
    g.node = host.create(tag, nearestNode(parent));
    g.moved = true;
    g.root.markPlacement(g);
  }
  host.update(g.node, props);
  if (host.interactive && (props.attachments || g.slot)) syncAttachments(g, g.node, props.attachments);
  compose(g, content ?? noop, []);
};
const noop = () => {};

const nearestHostGroup = (g: Group): Group => {
  let p = g;
  while (!p.node) p = p.parent!;
  return p;
};
const nearestNode = (g: Group) => nearestHostGroup(g).node!;

const collectNodes = (g: Group, out: HostNode[]): void => {
  for (const c of g.children) {
    if (c.hidden) continue;
    if (c.node) out.push(c.node);
    else collectNodes(c, out);
  }
};

/** Keeps track of movable content. Set by movable-content.ts once a composition uses it. */
export interface MovableGroups {
  /** The place of this content is gone. It ends when the pass is over, unless it shows up somewhere else. */
  detach(g: Group): void;
  /** true when this scope is inside detached content. It is queued again if the content finds a new place. */
  postpone(g: Group): boolean;
  /** Moves content to its new place and ends what was not placed again. */
  settle(): void;
}

const MAX_PASSES = 100;
const compositions = new Set<Composition>();

export class Composition {
  private root: Group;
  private queue = new Set<Group>();
  private placement = new Set<Group>();
  private effects: (() => void)[] = [];
  private scheduled = false;
  /** Used by rememberId(). */
  nextId = 1;
  movables: MovableGroups | null = null;
  /** The whole tree is going away, so nothing can move anymore. */
  closing = false;

  constructor(readonly host: Host, container: HostNode) {
    this.root = new Group("root", null, this, true);
    this.root.node = container;
  }

  render(content: Content): void {
    compositions.add(this);
    compose(this.root, content, []);
    this.movables?.settle();
    this.commit();
    this.flush();
  }

  /** Used by hot reload: rerun the nearest scope of every matching group. */
  invalidateWhere(matches: (g: Group) => boolean): void {
    const visit = (g: Group) => {
      if (g.hidden) return; // runs from scratch when it is shown again
      if (matches(g)) {
        let scope = g;
        while (!scope.restartable) scope = scope.parent!;
        scope.notify();
      }
      for (const c of g.children) visit(c);
    };
    visit(this.root);
  }

  /** For HTML export: the result is read once and never recomposed. */
  renderOnce(content: Content): void {
    try {
      this.render(content);
    } finally {
      this.close(); // a server goes on after a page that failed
    }
  }

  private close(): void {
    compositions.delete(this);
    this.closing = true;
    dispose(this.root);
  }

  invalidate(g: Group): void {
    this.queue.add(g);
    if (this.scheduled) return;
    this.scheduled = true;
    queueMicrotask(() => this.flush());
  }

  markPlacement(g: Group): void {
    this.placement.add(nearestHostGroup(g));
  }

  afterCommit(effect: () => void): void {
    this.effects.push(effect);
  }

  /** Rerun only the scopes that read changed state. */
  flush(): void {
    if (current) return; // composition is in progress; the next microtask picks this up
    this.scheduled = false;
    let passes = 0;
    while (this.queue.size) {
      if (++passes > MAX_PASSES) {
        this.queue.clear();
        throw new Error("Recomposition does not stop. State is probably changed directly inside a composable.");
      }
      // Parents first: once a parent reruns, its children are no longer dirty.
      const batch = [...this.queue].sort((a, b) => a.depth - b.depth || a.order - b.order);
      this.queue.clear();
      let next = 0;
      try {
        while (next < batch.length) {
          const g = batch[next++];
          if (g.dirty && !g.disposed && g.fn && !this.movables?.postpone(g)) compose(g, g.fn, g.args);
        }
      } finally {
        // After an error the others still have to run the next time, or they would never change again.
        for (const g of batch.slice(next)) this.queue.add(g);
      }
      this.movables?.settle();
      this.commit();
    }
  }

  private commit(): void {
    for (const g of this.placement) {
      if (g.disposed || !g.node) continue;
      const nodes: HostNode[] = [];
      collectNodes(g, nodes);
      this.host.place(g.node, nodes);
    }
    this.placement.clear();
    const effects = this.effects;
    this.effects = [];
    const errors: unknown[] = [];
    withObserver(null, () => {
      for (const e of effects) {
        try {
          e();
        } catch (error) {
          errors.push(error);
        }
      }
    });
    // One broken effect must not stop the others on the page. Its error still surfaces, once they have run.
    if (errors.length) throw errors[0];
  }

  dispose(): void {
    this.close();
    this.queue.clear();
    this.host.place(this.root.node!, []);
  }
}

export const activeCompositions = (): Composition[] => [...compositions];

/** Apply all state changes right now (useful for inputs and tests). */
export const flushSync = (): void => {
  for (const c of [...compositions]) c.flush();
};
