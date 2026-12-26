import {
  composeUnlessSame, currentGroup, dispose, isForcing, takeChild, withForcing, type Composition, type Group, type MovableGroups,
} from "./composer.ts";

/** One movableContentOf(). Its groups use it as their key. */
interface Movable {
  content: (...args: any[]) => void;
}
interface Waiting {
  args: unknown[];
  force: boolean;
}

const providersOf = (g: Group | null): Group[] => {
  const providers: Group[] = [];
  for (; g; g = g.parent) if (g.locals) providers.push(g);
  return providers;
};
const setParent = (g: Group, parent: Group): void => {
  g.parent = parent;
  g.depth = parent.depth + 1;
  for (const child of g.children) setParent(child, g);
};

/**
 * Whether content moved is only known at the end of a pass: the new place may run before the old one drops it.
 * So a new place first gets an empty group, which is swapped for the moved one in settle().
 */
class Movables implements MovableGroups {
  private pass = 0;
  /** Where content is shown now, with the pass that last placed it. */
  private placed = new Map<Group, number>();
  private waiting = new Map<Group, Waiting>();
  private detached = new Set<Group>();
  private postponed = new Set<Group>();

  constructor(private readonly root: Composition) {}

  place(movable: Movable, args: unknown[]): void {
    const g = takeChild(currentGroup("movableContentOf()"), movable, true);
    if (!g.movable && (this.waiting.has(g) || this.canStillMove(movable))) {
      this.waiting.set(g, { args, force: isForcing() });
      return;
    }
    this.show(g, args);
  }

  /** Shown somewhere that did not place it again in this pass, or not yet, or that failed after it did. */
  private canStillMove(movable: Movable): boolean {
    for (const [g, pass] of this.placed) if (g.key === movable && (pass !== this.pass || this.detached.has(g))) return true;
    return false;
  }

  private show(g: Group, args: unknown[]): void {
    g.movable = true;
    this.placed.set(g, this.pass);
    composeUnlessSame(g, (g.key as Movable).content, args);
  }

  detach(g: Group): void {
    this.detached.add(g);
  }

  postpone(g: Group): boolean {
    if (!this.detached.size) return false;
    for (let p: Group | null = g; p; p = p.parent) {
      if (!this.detached.has(p)) continue;
      this.postponed.add(g);
      return true;
    }
    return false;
  }

  settle(): void {
    while (this.waiting.size || this.detached.size) {
      if (this.claim()) continue;
      const [unused] = this.detached;
      if (unused) this.end(unused);
      else this.showCopy();
    }
    for (const g of this.postponed) if (g.dirty && !g.disposed) this.root.invalidate(g);
    this.postponed.clear();
    this.pass++;
  }

  /** Gives detached content to the places that wait for it. */
  private claim(): boolean {
    let claimed = false;
    for (const [place, waiting] of this.waiting) {
      if (place.disposed) {
        this.waiting.delete(place);
        continue;
      }
      const found = [...this.detached].find((g) => g.key === place.key);
      if (!found) continue;
      this.waiting.delete(place);
      this.detached.delete(found);
      this.move(found, place, waiting);
      claimed = true;
    }
    return claimed;
  }

  private move(g: Group, place: Group, { args, force }: Waiting): void {
    const parent = place.parent!;
    const before = providersOf(g.parent);
    const after = providersOf(parent);
    parent.children[parent.children.indexOf(place)] = g;
    place.disposed = true;
    setParent(g, parent);
    this.root.markPlacement(g);
    // Under other providers, CompositionLocals can have other values that nobody was told about.
    const sameLocals = before.length === after.length && before.every((p, i) => p === after[i]);
    this.root.attempt(g, () => withForcing(force || !sameLocals, () => this.show(g, args)));
  }

  /** Nobody placed it again. Movable content inside is detached in turn, and can still move. */
  private end(g: Group): void {
    this.detached.delete(g);
    this.placed.delete(g);
    g.movable = false;
    dispose(g);
  }

  /** The content is still shown elsewhere, so this place gets its own state. */
  private showCopy(): void {
    for (const [place, { args }] of this.waiting) {
      this.waiting.delete(place);
      if (!place.disposed) {
        this.root.markPlacement(place);
        this.root.attempt(place, () => this.show(place, args));
      }
      return;
    }
  }
}

/**
 * Content that keeps its remembered values and elements when it moves to another place in the tree:
 *   const player = remember(() => movableContentOf(() => Player()));
 *   if (wide) Row(() => player()); else Column(() => player());
 *
 * It moves when the old place drops it in the same recomposition. Shown in two places at once, each has its own state.
 */
export const movableContentOf = <Args extends unknown[] = []>(content: (...args: Args) => void): ((...args: Args) => void) => {
  const movable: Movable = { content };
  return (...args) => {
    const { root } = currentGroup("movableContentOf()");
    const movables = (root.movables ??= new Movables(root)) as Movables;
    movables.place(movable, args);
  };
};
