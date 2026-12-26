/** What a composable remembers, seen from the code: also what it remembers inside of the content it gives to others. */
import type { Group } from "../../runtime/composer.ts";
import type { CompositionLocal } from "../../runtime/composition-local.ts";
import { isEffect, isOwn, isValueCall, nameOf } from "./composables.ts";
import type { SourcePlaces } from "./source-places.ts";
import { sourceText } from "./source-text.ts";

export interface Remembered {
  /** Key of the call, which leads to its line and to the name of the variable. */
  call: string;
  /** "remember", or the name of a function such as rememberCart. */
  by: string;
  value: unknown;
  /** What a function of the app remembers itself. */
  inside: Remembered[];
}
export interface RunningEffect {
  call: string;
  name: string;
  keys: unknown[];
}
export interface Owned {
  remembered: Remembered[];
  effects: RunningEffect[];
  /** There were more than fit, for example one in every row of a list. */
  isCut: boolean;
}
const LIMIT = 100;

const insideOf = (call: Group, places: SourcePlaces): Remembered[] =>
  call.children.flatMap((child) => (isValueCall(child) ? [describe(child, places)] : child.isSlot || child.restartable ? [] : insideOf(child, places)));
const describe = (g: Group, places: SourcePlaces): Remembered =>
  ({ call: String(g.key), by: nameOf(g), value: g.result, inside: isOwn(g, places) ? insideOf(g, places) : [] });

export const ownedBy = (owner: Group, places: SourcePlaces): Owned => {
  const owned: Owned = { remembered: [], effects: [], isCut: false };
  if (!owner.fn) return owned;
  const { calls } = sourceText(owner.fn);
  const visit = (g: Group): void => {
    for (const child of g.children) {
      if (owned.isCut) return;
      if (child.isSlot || child.hidden || child.fn === owner.fn) continue;
      const isHere = calls.has(String(child.key));
      if (isHere && isValueCall(child)) owned.remembered.push(describe(child, places));
      else if (isHere && isEffect(child)) owned.effects.push({ call: String(child.key), name: nameOf(child), keys: child.args.slice(0, -1) });
      else visit(child);
      owned.isCut = owned.remembered.length + owned.effects.length >= LIMIT;
    }
  };
  if (calls.size) visit(owner);
  return owned;
};

export interface ProvidedLocal {
  local: CompositionLocal<unknown>;
  /** A state, or for a static one an object that nobody observes. */
  holder: { value: unknown };
  /** Who reads it runs again when it changes. Reads of static ones are not known. */
  isRead: boolean;
  by: Group;
}
/** The values of CompositionLocals at this place, the nearest provider first. */
export const localsAt = (g: Group): ProvidedLocal[] => {
  const found = new Map<object, ProvidedLocal>();
  for (let from: Group | null = g; from; from = from.parent) {
    for (const [local, holder] of from.locals ?? []) {
      if (!found.has(local)) found.set(local, { local: local as CompositionLocal<unknown>, holder: holder as { value: unknown }, isRead: g.deps.has(holder), by: from });
    }
  }
  return [...found.values()];
};
