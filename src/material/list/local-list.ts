import { CompositionLocalProvider, compositionLocalOf, Element, Modifier, type Content } from "../../framework.ts";

export type ListAlign = "center" | "flex-start";
/** What a list says to everything inside. */
export interface ListState {
  dense: boolean;
  alignItems: ListAlign;
  /** A `<ul>`, whose children have to be `<li>`. */
  holdsItems: boolean;
  /** There is a button over the end of the item, which needs room. */
  hasAction: boolean;
  /** An item of a menu, whose own padding is all the room above and below. */
  isMenu?: boolean;
}
export const LocalList = compositionLocalOf<ListState>(() => ({ dense: false, alignItems: "center", holdsItems: false, hasAction: false }));

/**
 * Internal: puts something that is no `<li>` into the list, such as an `<h3>`, by an item around it. That item has no box of its own, so
 * a sticky heading still stays for as long as the whole list is in view.
 */
export const asItem = (content: Content): void => {
  const list = LocalList.current;
  if (!list.holdsItems) return content();
  Element("li", { modifier: Modifier.css({ display: "contents" }) }, () => CompositionLocalProvider([LocalList.provides({ ...list, holdsItems: false })], content));
};
