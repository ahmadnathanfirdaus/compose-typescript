/** Reads the tree of the runtime. Nothing here changes it, and nothing here counts as reading a state. */
import { activeCompositions, type Group } from "../../runtime/composer.ts";
import { hotFileOf } from "../../runtime/hot.ts";
import type { SourcePlaces } from "./source-places.ts";
import { isCallKey, sourceText } from "./source-text.ts";

/** Whose composables count: those written in the app, also those of others that the app calls, or every one. */
export type Shown = "own" | "called" | "all";

export const rootsOf = (): Group[] => activeCompositions().map((composition) => composition["root"]);

export const isComposable = (g: Group): boolean => g.restartable && g.parent !== null && isCallKey(g.key);
/** A call that gives a value back, such as remember(). */
export const isValueCall = (g: Group): boolean => !g.restartable && isCallKey(g.key);
export const isEffect = (g: Group): boolean => /Effect$/.test(g.fn?.name ?? "");
export const nameOf = (g: Group): string => g.fn?.name || "(content)";

/** The file that a composable is written in, as the first part of its keys. */
export const definitionFile = (g: Group): string | null => (g.fn ? (sourceText(g.fn).file ?? hotFileOf(g.fn) ?? null) : null);
export const callFile = (g: Group): string => String(g.key).split(":")[0];

export const isOwn = (g: Group, places: SourcePlaces): boolean => places.file(definitionFile(g))?.origin === "app";
const isCalledByApp = (g: Group, places: SourcePlaces): boolean => places.file(callFile(g))?.origin === "app";
export const isShown = (g: Group, shown: Shown, places: SourcePlaces): boolean =>
  isComposable(g) && (shown === "all" || (!isEffect(g) && (isOwn(g, places) || (shown === "called" && isCalledByApp(g, places)))));

/** The part of the app that a call stands in. */
export const ownerOf = (g: Group, places: SourcePlaces): Group | null => {
  for (const parent of parentsOf(g)) if (isOwn(parent, places)) return parent;
  return null;
};

/** The composables around a group, the nearest first. */
export function* parentsOf(g: Group): Generator<Group> {
  for (let parent = g.parent; parent; parent = parent.parent) if (isComposable(parent)) yield parent;
}

/** What key() said about a composable, when nothing else is in between. */
export const keyOf = (g: Group): string | null => {
  for (let parent = g.parent; parent && !isComposable(parent); parent = parent.parent) {
    const [, id] = /^key:\w+:([\s\S]*)$/.exec(typeof parent.key === "string" ? parent.key : "") ?? [];
    if (id !== undefined) return id;
    if (parent.node) return null;
  }
  return null;
};

/** The elements of a group that are next to each other, not those inside of them. */
export const elementsOf = (g: Group, out: Element[] = []): Element[] => {
  if (g.hidden) return out;
  if (g.node && g.parent) out.push(g.node as Element);
  else for (const child of g.children) elementsOf(child, out);
  return out;
};

export const isAlive = (g: Group): boolean => !g.disposed && rootsOf().includes(g.root["root"]);
