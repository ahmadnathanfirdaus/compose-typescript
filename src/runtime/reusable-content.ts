import { compose, currentGroup, dispose, runCleanup, takeChild, type Content, type Group } from "./composer.ts";
import { clearDeps } from "./state.ts";

/** Forgets everything remembered below a group and stops its effects. Elements stay, ready for the next content. */
const forget = (g: Group, keepMovable: boolean): void => {
  clearDeps(g);
  g.composed = false;
  g.dirty = false;
  g.lambdas = null;
  // On an element this stops the attachments; the next content starts its own.
  runCleanup(g);
  g.children = g.children.filter((child) => {
    if (child.isSlot || (child.movable && !keepMovable)) {
      dispose(child);
      return false;
    }
    if (!child.movable) forget(child, keepMovable);
    return true;
  });
};

/**
 * Shows content for `key`. For another key the elements are used again, while remembered values and effects start over.
 * Meant for lists that recycle their rows. What only the browser knows stays on the element: scroll position, focus,
 * text typed into a field without `value`. Use key() when that must be reset too.
 */
export const ReusableContent = (key: unknown, content: Content): void => {
  const g = takeChild(currentGroup("ReusableContent"), "reusable", false);
  if (g.composed && !Object.is(g.slot, key)) forget(g, true);
  g.slot = key;
  compose(g, content, []);
};

/**
 * While `active` is false the content is off the page, its remembered values are gone and its effects have stopped,
 * but its elements are kept and used again once it is active.
 */
export const ReusableContentHost = (active: boolean, content: Content): void => {
  const g = takeChild(currentGroup("ReusableContentHost"), "reusable-host", false);
  if (active === g.hidden) {
    g.hidden = !active;
    g.root.markPlacement(g);
    if (!active) forget(g, false);
  }
  if (active) compose(g, content, []);
};
