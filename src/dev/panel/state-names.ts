import type { Group } from "../../runtime/composer.ts";
import type { CompositionLocal } from "../../runtime/composition-local.ts";
import { peekState, type Source } from "../../runtime/state.ts";
import { isValueCall, nameOf } from "./composables.ts";
import { sourceOf } from "./values.ts";

/** Where a state is kept. The name of the variable comes from the dev server, by the key of the call. */
export interface StateHome {
  /** Key of the remember() that has it. */
  call?: string;
  local?: CompositionLocal<unknown>;
  /** From there on, such as [["posts"]] for a field of a ViewModel. */
  path: string[];
  /** The composable that remembers it. */
  owner: string;
}

const DEPTH = 3;
const MAX_FIELDS = 60;
/** Looks for a state in what is remembered: the value itself, or a field of an object such as a ViewModel. */
const pathTo = (value: unknown, wanted: Source, depth = DEPTH): string[] | null => {
  if (sourceOf(value) === wanted) return [];
  if (!depth || typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const state = peekState(value);
  if (state) return pathTo(state.value, wanted, depth - 1);
  if (typeof Node === "function" && value instanceof Node) return null;
  let left = MAX_FIELDS;
  for (const name of Object.getOwnPropertyNames(value)) {
    if (!left--) return null;
    const part = Object.getOwnPropertyDescriptor(value, name)?.value as unknown;
    const path = typeof part === "object" && part ? pathTo(part, wanted, depth - 1) : null;
    if (path) return [name, ...path];
  }
  return null;
};

const homeIn = (g: Group, wanted: Source): StateHome | null => {
  for (const child of g.children) {
    if (!isValueCall(child)) continue;
    const path = pathTo(child.result, wanted);
    if (path) return { call: String(child.key), path, owner: "" };
  }
  for (const [local, holder] of g.locals ?? []) {
    const path = (holder as unknown) === wanted ? [] : pathTo((holder as { value: unknown }).value, wanted);
    if (path) return { local: local as CompositionLocal<unknown>, path, owner: "" };
  }
  return null;
};

/** A state is mostly remembered by the composable that reads it or by one around it. */
const findHome = (reader: Group, wanted: Source): StateHome | null => {
  for (let g: Group | null = reader; g; g = g.parent) {
    // While it runs, what it had before is in `old`.
    const home = homeIn(g, wanted) ?? (g.old.length ? homeIn({ ...g, children: g.old } as Group, wanted) : null);
    if (!home) continue;
    let owner: Group | null = g;
    while (owner && !owner.restartable) owner = owner.parent;
    return { ...home, owner: owner ? nameOf(owner) : "" };
  }
  return null;
};

export const createStateNames = () => {
  const homes = new WeakMap<Source, StateHome>();
  const failed = new WeakMap<Source, number>();
  return (source: Source, reader: Group): StateHome | null => {
    const known = homes.get(source);
    if (known) return known;
    const tries = failed.get(source) ?? 0;
    if (tries >= 3) return null;
    const home = findHome(reader, source);
    if (home) homes.set(source, home);
    else failed.set(source, tries + 1);
    return home;
  };
};
