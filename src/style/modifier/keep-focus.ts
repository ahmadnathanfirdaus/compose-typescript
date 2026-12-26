import { Modifier, type ModifierChain } from "../modifier.ts";
import { canFocus, FOCUSABLE } from "./focus.ts";
import { isTextEntry } from "./text-entry.ts";

const { DOCUMENT_POSITION_FOLLOWING: AFTER = 4, DOCUMENT_POSITION_CONTAINED_BY: INSIDE = 16 } = globalThis.Node ?? {};
const comesAfter = (node: Node, other: Node) => (node.compareDocumentPosition(other) & (AFTER | INSIDE)) === AFTER;
/** Something inert keeps the focus until the browser draws again. */
const isNowhere = () => !document.activeElement || document.activeElement === document.body || document.activeElement.closest("[inert]") !== null;

/** What stands in the place where something was removed: whatever replaced it, the next item, or else the one before. */
const nearestTo = (el: HTMLElement, removal: MutationRecord, added: ReadonlySet<Node>): HTMLElement => {
  const all = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) =>
    // A text field would open the keyboard of a phone, which nobody asked for.
    canFocus(x) && x.tabIndex >= 0 && !isTextEntry(x) && !x.closest("dialog") && x.checkVisibility?.() !== false);
  let before = removal.previousSibling;
  // What replaces something is put on the page before the old part goes.
  while (before && added.has(before)) before = before.previousSibling;
  const following = before?.isConnected ? all.find((x) => comesAfter(before, x))
    : all.find((x) => removal.target.contains(x) || comesAfter(removal.target, x));
  if (!following && !all.length && !canFocus(el)) el.setAttribute("tabindex", "-1");
  return following ?? all.at(-1) ?? el;
};

const start = (el: HTMLElement): (() => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  let last: HTMLElement | null = null;
  /** Lost the focus a moment ago. Being moved to another place looks like that too. */
  let recent: HTMLElement | null = null;

  el.addEventListener("focusin", (e) => {
    const target = e.target as HTMLElement;
    const dialog = target.closest("dialog");
    // A dialog gives the focus back to what opened it, so that is what matters here.
    if (!dialog || dialog.contains(el)) last = target;
  }, { signal });
  el.addEventListener("focusout", () => queueMicrotask(() => {
    const now = document.activeElement;
    // Somebody went elsewhere, or pressed an empty place. Switching to another window leaves the focus as it is.
    if (last?.isConnected && now !== last && !now?.closest("dialog")) {
      recent = last;
      last = null;
      setTimeout(() => (recent = null));
    }
  }), { signal });

  const observer = new MutationObserver((records) => {
    const moved = last ?? recent;
    if (moved?.isConnected) {
      const wasMoved = isNowhere() && el.contains(moved) && records.some((r) => [...r.removedNodes].some((node) => node.contains(moved)));
      // The page stays where it is, also when the item went out of view.
      if (wasMoved) moved.focus({ preventScroll: true });
      return;
    }
    if (!last) return;
    const gone = last;
    last = null;
    const removal = records.findLast((r) => el.contains(r.target) && [...r.removedNodes].some((node) => node.contains(gone)));
    if (!removal) return;
    const added = new Set(records.flatMap((r) => [...r.addedNodes]));
    const next = nearestTo(el, removal, added);
    const dialog = document.activeElement?.closest("dialog");
    if (!dialog) {
      if (isNowhere()) next.focus();
      return;
    }
    // The question whether to delete it is still open. The browser finds nothing to return to when it closes. Until
    // then this one may go as well.
    last = next;
    dialog.addEventListener("close", () => { if (isNowhere() && last?.isConnected) last.focus(); }, { once: true, signal });
  });
  observer.observe(el, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    controller.abort();
  };
};

/**
 * When the element that has the focus disappears, the one that took its place or comes next gets it. Without this,
 * people who use the keyboard or a screen reader end up at the top of the page after deleting an item or pressing a
 * button that is replaced by another. An item that moves to another place keeps the focus. For the container of such items: a list, a card, or a feed.
 */
export const keepFocusInside = (): ModifierChain => Modifier.attach({ name: "keepFocusInside", value: null, setup: start });
