import type { Group } from "../runtime/composer.ts";

/** Key of a group whose content has the same paths wherever it is shown. */
export const PATH_ROOT = Symbol("path-root");

/**
 * Identifies a place in the composition by the keys of all its parents. The plugin gives every call site a key,
 * so the result is the same after a reload. Calls that repeat without key() share a path and are told apart by order.
 */
export const compositionPath = (group: Group): string => {
  // Two independent 32-bit hashes: short to store, and collisions are not a practical concern.
  let a = 0x811c9dc5;
  let b = 5381;
  for (let g: Group | null = group; g && g.key !== PATH_ROOT; g = g.parent) {
    const key = `${String(g.key)}/`;
    for (let i = 0; i < key.length; i++) {
      const code = key.charCodeAt(i);
      a = Math.imul(a ^ code, 0x01000193) >>> 0;
      b = (Math.imul(b, 33) ^ code) >>> 0;
    }
  }
  return a.toString(36) + b.toString(36);
};
