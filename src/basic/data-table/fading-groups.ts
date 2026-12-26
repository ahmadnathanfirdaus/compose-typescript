import { canMove, specFor, type ElementAnimationSpec } from "../../animation/element-spec.ts";
import { fadeIn, fadeOut } from "../../animation/enter-exit.ts";
import { PresenceAnimator } from "../../animation/presence-animator.ts";
import { mutableStateOf } from "../../runtime/state.ts";
import type { TableEntry } from "./row-groups.ts";

type Entries = readonly TableEntry<any>[];
type Spec = ElementAnimationSpec | null | undefined;

/** The rows of a group that are on the page, with their details. */
const rowsOf = (body: HTMLElement, entries: Entries, text: string): HTMLElement[] => {
  const head = entries.findIndex(({ group }) => group?.text === text);
  if (head < 0) return [];
  const found: HTMLElement[] = [];
  let isInside = false;
  for (const row of body.children as Iterable<HTMLElement>) {
    // Details come right after their row, and have no place of their own.
    if (row.dataset.kRow !== undefined) {
      const place = Number(row.dataset.kRow);
      isInside = place > head && !entries.slice(head + 1, place + 1).some(({ group }) => group);
    }
    if (isInside) found.push(row);
  }
  return found;
};

/**
 * Rows of a table have no height that could be animated. So the rows of a group fade in, and fade out before they go. While they fade
 * out, the group is closed for everybody but the rows of the table.
 */
export class FadingGroups {
  private readonly removals = mutableStateOf(0);
  private before: ReadonlySet<string> | null = null;
  private opened: readonly string[] = [];
  /** Closed, with rows that can still be seen. A new object for every time, to ignore one that was taken back. */
  private readonly leaving = new Map<string, object>();
  private readonly animators = new WeakMap<HTMLElement, PresenceAnimator>();

  /** Called while composing: the groups whose rows are not there. */
  hidden(closed: ReadonlySet<string>, spec: Spec): ReadonlySet<string> {
    void this.removals.value;
    const { before, leaving } = this;
    this.before = closed;
    if (before && before !== closed) {
      this.opened = [...before].filter((text) => !closed.has(text));
      for (const text of [...leaving.keys()]) if (!closed.has(text)) leaving.delete(text);
      if (canMove(spec)) for (const text of closed) if (!before.has(text)) leaving.set(text, {});
    }
    return leaving.size ? new Set([...closed].filter((text) => !leaving.has(text))) : closed;
  }

  /** Called when a change of the groups is on the page. */
  play(body: HTMLElement, entries: Entries, spec: Spec): void {
    const { opened, leaving } = this;
    this.opened = [];
    for (const text of opened) {
      for (const row of rowsOf(body, entries, text)) {
        row.inert = false;
        if (canMove(spec)) this.animatorOf(row).enter(row, fadeIn(), specFor(row, spec));
      }
    }
    for (const [text, attempt] of leaving) {
      const exits = rowsOf(body, entries, text).filter((row) => !row.inert).map((row) => {
        row.inert = true;
        return this.animatorOf(row).exit(row, fadeOut(), specFor(row, spec));
      });
      // Those of another group that is on its way already.
      if (!exits.length && rowsOf(body, entries, text).length) continue;
      void Promise.all(exits).then(() => {
        if (leaving.get(text) !== attempt) return;
        leaving.delete(text);
        this.removals.value++;
      });
    }
  }
  private animatorOf(row: HTMLElement): PresenceAnimator {
    const animator = this.animators.get(row) ?? new PresenceAnimator("group");
    this.animators.set(row, animator);
    return animator;
  }
}
