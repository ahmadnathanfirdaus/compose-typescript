/**
 * Core of the framework: the Group tree (the counterpart of the Compose slot table).
 *
 * The Vite plugin turns `Column(a, b)` into `$c("file:12", Column, a, b)`.
 * That key is unique per call site, so `remember` is safe inside `if` and `for`,
 * unlike React hooks.
 */
import { syncAttachments } from "./attachments.ts";
import type { ErrorMoment } from "./error-report.ts";
import { findBoundary, isInApp, logHandled, markReported, noteMaker, notePlace, raise, tell, wasReported, type Catcher } from "./failures.ts";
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
  /** Set on the group of an ErrorBoundary. */
  catcher: Catcher | null = null;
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
export interface RunObserver {
  /** Right before a composable runs. `g.args` are still those of the last time. */
  started(g: Group, fn: Fn, args: readonly unknown[]): void;
  /** Also called when it failed. */
  ended?(g: Group): void;
}
let runObserver: RunObserver | null = null;
export const inspectRuns = (observer: RunObserver | null): void => {
  runObserver = observer;
};
export const observeRuns = (observer: ((fn: Fn) => void) | null): void => inspectRuns(observer && { started: (_g, fn) => observer(fn) });

export const compose = (g: Group, fn: Fn, args: unknown[]): unknown => {
  fn = latest(fn);
  if (import.meta.env.DEV && runObserver && g.restartable) runObserver.started(g, fn, args);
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
  } catch (error) {
    // It is only half there, so the same arguments are no reason to skip it the next time.
    if (g.restartable) g.composed = false;
    if (import.meta.env.DEV) notePlace(g, error);
    throw error;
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
    if (import.meta.env.DEV && runObserver && g.restartable) runObserver.ended?.(g);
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
  runCleanup(g);
  g.onDispose = null;
};

/** A cleanup that fails must not stop the others, or their effects would go on forever. */
export const runCleanup = (g: Group): void => {
  try {
    g.onDispose?.();
  } catch (error) {
    g.root.cleanupFailed(g, error);
  }
};

interface Equatable {
  equals(other: unknown): boolean;
}
const isPlain = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && Object.getPrototypeOf(v) === Object.prototype;

/** Plain objects are compared by content two levels deep, enough for `{ attrs: { ... }, on: { ... } }`. */
const PROPS_DEPTH = 2;
export const sameArg = (a: unknown, b: unknown, depth: number): boolean => {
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
  const parent = currentGroup("A composable");
  if (import.meta.env.DEV && content && props.text !== undefined) {
    throw new Error(`<${tag}>: "text" and content cannot be used together. Use Text() inside the content.`);
  }
  const g = takeChild(parent, `<${tag}>`, false);
  const { host } = g.root;
  if (!g.node) {
    g.node = host.create(tag, nearestNode(parent));
    g.moved = true;
    g.root.markPlacement(g);
    if (import.meta.env.DEV) noteMaker(g.node, g);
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
export const nearestNode = (g: Group): HostNode => nearestHostGroup(g).node!;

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

interface Effect {
  run: () => void;
  owner: Group;
}

const MAX_PASSES = 100;
const compositions = new Set<Composition>();

export class Composition {
  private root: Group;
  private queue = new Set<Group>();
  private placement = new Set<Group>();
  private effects: Effect[] = [];
  /** Errors that no boundary took. They come out once everything else is done. */
  private errors: unknown[] = [];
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
    try {
      compose(this.root, content, []);
    } catch (error) {
      // Nothing is on the page yet, and the caller has to know. A server tells about the error itself.
      if (this.host.interactive) tell(this.root, error, "compose", false);
      markReported(error);
      throw error;
    }
    this.finish();
    this.flush();
  }

  /** Used by hot reload: rerun the nearest scope of every matching group, and what failed before. */
  invalidateWhere(matches: (g: Group) => boolean): void {
    const visit = (g: Group) => {
      if (g.hidden) return; // runs from scratch when it is shown again
      g.catcher?.retry();
      if (matches(g) || (g.restartable && g.fn && !g.composed)) {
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
    this.surface();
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

  /** Called while composing. An error in it belongs to the group that is running now. */
  afterCommit(effect: () => void): void {
    this.effects.push({ run: effect, owner: current ?? this.root });
  }

  /** Rerun only the scopes that read changed state. */
  flush(): void {
    if (current) return; // composition is in progress; the next microtask picks this up
    this.scheduled = false;
    let passes = 0;
    while (this.queue.size) {
      if (++passes > MAX_PASSES) {
        const [first] = this.queue;
        // They are not marked as changed anymore, so the next change can reach them.
        for (const g of this.queue) g.dirty = false;
        this.queue.clear();
        this.leaveOpen(first, new Error("Recomposition does not stop. State is probably changed directly inside a composable."), "compose");
        break;
      }
      // Parents first: once a parent reruns, its children are no longer dirty.
      const batch = [...this.queue].sort((a, b) => a.depth - b.depth || a.order - b.order);
      this.queue.clear();
      for (const g of batch) {
        if (g.dirty && !g.disposed && g.fn && !this.movables?.postpone(g)) this.attempt(g);
      }
      this.finish();
    }
    this.surface();
  }

  /** Runs a group on its own. When it fails, the others still get their turn. */
  attempt(g: Group, work: () => void = () => void compose(g, g.fn!, g.args)): void {
    try {
      work();
    } catch (error) {
      this.failed(g, error, "compose");
    }
  }

  private failed(g: Group, error: unknown, during: ErrorMoment): void {
    // An effect of content that a boundary has already replaced.
    const isGone = g.disposed;
    const boundary = isGone ? null : findBoundary(g, during);
    if (boundary || isGone) {
      tell(g, error, during, true, boundary?.catcher!.onError);
      logHandled(error);
    } else this.leaveOpen(g, error, during);
    if (!boundary) return;
    boundary.catcher!.take(error);
    this.attempt(boundary);
  }

  /** Nothing is shown in place of the broken part. */
  private leaveOpen(g: Group, error: unknown, during: ErrorMoment): void {
    if (this.host.interactive) tell(g, error, during, false);
    if (isInApp(g)) raise(error);
    else this.errors.push(error);
  }

  /** What it belonged to is leaving, so there is nothing to show a fallback for. */
  cleanupFailed(g: Group, error: unknown): void {
    this.leaveOpen(g, error, "effect");
  }

  /** For effects that fail later, after an `await`. Returns false when no boundary steps in. */
  failedLater(g: Group, error: unknown, during: ErrorMoment): boolean {
    if (wasReported(error)) return false;
    const boundary = during === "effect" ? findBoundary(g, during) : null;
    tell(g, error, during, boundary !== null, boundary?.catcher!.onError);
    if (!boundary) return false;
    logHandled(error);
    boundary.catcher!.take(error);
    boundary.notify();
    return true;
  }

  /** Errors that no boundary took go to whoever asked for the change, or to the browser. */
  private surface(): void {
    if (!this.errors.length) return;
    const [first, ...others] = this.errors;
    this.errors = [];
    for (const error of others) console.error(error);
    markReported(first);
    throw first;
  }

  private finish(): void {
    do {
      this.movables?.settle();
      this.commit();
    } while (this.placement.size || this.effects.length); // a boundary took an error from an effect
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
    const failures: { owner: Group; error: unknown }[] = [];
    withObserver(null, () => {
      for (const { run, owner } of effects) {
        try {
          run();
        } catch (error) {
          failures.push({ owner, error });
        }
      }
    });
    // One broken effect must not stop the others on the page, so its error waits until they have run.
    for (const { owner, error } of failures) {
      if (wasReported(error)) this.errors.push(error);
      else this.failed(owner, error, "effect");
    }
  }

  dispose(): void {
    this.close();
    this.queue.clear();
    this.host.place(this.root.node!, []);
    this.surface();
  }
}

export const activeCompositions = (): Composition[] => [...compositions];

/** Apply all state changes right now (useful for inputs and tests). */
export const flushSync = (): void => {
  for (const c of [...compositions]) c.flush();
};
