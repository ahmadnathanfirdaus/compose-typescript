import type { Attachment } from "../host/types.ts";
import { remember } from "../runtime/remember.ts";
import { rememberSaveableStateHolder } from "../saveable/state-holder.ts";
import type { Arrangement } from "../style/arrangement.ts";
import { Modifier, px, type ModifierChain, type Sides, type Size } from "../style/modifier.ts";
import { Element, type WithModifier } from "../foundation/element.ts";
import type { Content } from "../runtime/composer.ts";
import { ItemAnimator } from "./item-animator.ts";
import { collectItems, type LazyItems } from "./lazy-items.ts";
import type { LazyConfig, LazyLayout } from "./lazy-layout.ts";
import { rememberLazyListState, type LazyListState } from "./lazy-list-state.ts";
import { flowPlacer } from "./lazy-placer.ts";
import { LazyRows } from "./lazy-rows.ts";
import type { LazyListScope } from "./types.ts";

export interface LazyLayoutProps extends WithModifier {
  state?: LazyListState;
  /** Name of the list for screen readers. */
  label?: string;
  /** Space around the items, inside the part that scrolls. */
  contentPadding?: Size | Sides;
  /** Usual size of an item in px. Without it, the first items on the page decide. */
  estimatedItemSize?: number;
  /** How many items exported HTML holds. Lists up to this size always stay complete. Defaults to 20. */
  initialItemCount?: number;
  /**
   * Keeps every item on the page. The browser skips drawing those out of sight, and finds their text with Ctrl+F.
   * For up to about a thousand items; opening the page takes longer with each of them.
   */
  keepAllItems?: boolean;
}

export interface LazyColumnProps extends LazyLayoutProps {
  /** "page" scrolls with whatever is around the list, usually the page. "self" makes it a box of its own, which needs a height. */
  scroll?: "page" | "self";
  /**
   * For chats: item 0 is the newest, at the bottom, and the list starts there. It stays there while new items arrive,
   * unless the reader scrolled up. On the page, and for screen readers, the oldest item comes first.
   */
  reverseLayout?: boolean;
  verticalArrangement?: Arrangement;
}
export interface LazyRowProps extends LazyLayoutProps {
  horizontalArrangement?: Arrangement;
  verticalAlignment?: string;
}

export const DEFAULT_ITEM_COUNT = 20;

/** Connects the element around the items to the code that decides which ones are there. */
export const lazyAttachment = (layout: LazyLayout): Attachment =>
  ({ name: "lazyLayout", key: layout, value: null, setup: (el) => layout.attach(el) });

/** The parts of the settings that are the same for lists and grids. */
export const configOf = (p: LazyLayoutProps, items: LazyItems, animator: ItemAnimator): Omit<LazyConfig, "axis" | "isBoxed" | "createLanes" | "placer"> => {
  const { initialItemCount = DEFAULT_ITEM_COUNT } = p;
  return { items, animator, estimate: p.estimatedItemSize, initialCount: initialItemCount, minimum: initialItemCount, keepAll: p.keepAllItems ?? false };
};
/** For items that stay on the page: the browser only draws the ones it needs. */
export const skippedModifier = (p: LazyLayoutProps): ModifierChain | undefined =>
  p.keepAllItems ? Modifier.css({ "content-visibility": "auto", "contain-intrinsic-size": `auto ${p.estimatedItemSize ?? 56}px` }) : undefined;

export const paddingOf = (p: LazyLayoutProps): ModifierChain => (p.contentPadding === undefined ? Modifier : Modifier.padding(p.contentPadding));
/** The browser would correct the position as well, and twice is one time too many. */
export const listBase = (p: LazyLayoutProps): ModifierChain =>
  Modifier.position("relative").attr("role", "list").css({ ...(!p.keepAllItems && { "overflow-anchor": "none" }), "list-style": "none" });

interface ListProps extends LazyLayoutProps {
  axis: "vertical" | "horizontal";
  scrollsItself: boolean;
  reversed: boolean;
  look: ModifierChain;
}

/**
 * A long list that only keeps the rows near the screen on the page:
 *
 *   LazyColumn({ label: "Messages" }, ({ items, stickyHeader }) => {
 *     stickyHeader(() => Header());
 *     items(messages, { key: (m) => m.id }, (message) => MessageRow(message));
 *   });
 *
 * - Rows can have any height, also one that changes. What the reader looks at stays in place.
 * - rememberSaveable keeps its value while a row is away; remember starts over. A row with the focus, selected text, or
 *   playing media is never taken away.
 * - Ctrl+F only finds rows that are on the page. `keepAllItems` changes that for lists that are not too long.
 * - Printing puts all rows on the page.
 * - Browsers limit the height of a page: about 400,000 rows of 40 px is the most.
 */
export const LazyColumn = (p: LazyColumnProps, content: (scope: LazyListScope) => void): void => {
  const { verticalArrangement: arrangement, scroll = "page", reverseLayout = false, ...rest } = p;
  LazyList({
    ...rest, axis: "vertical", scrollsItself: scroll === "self", reversed: reverseLayout,
    look: Modifier.fillMaxWidth().css({
      display: "flex", "flex-direction": "column", "flex-shrink": "0", ...(arrangement?.gap != null && { gap: px(arrangement.gap) }),
      ...(scroll === "page" && { "--k-lazy-header-top": "calc(var(--k-top-bar-height, 0px) + env(safe-area-inset-top, 0px))", "scroll-margin-block-start": "var(--k-lazy-header-top)" }),
      // Too few messages to fill the box belong at the bottom.
      ...(reverseLayout && { "margin-block-start": "auto" }),
    }),
  }, content);
};

/** Like LazyColumn, for items next to each other. It scrolls sideways by itself. Give it a height when items differ in height. */
export const LazyRow = (p: LazyRowProps, content: (scope: LazyListScope) => void): void => {
  const { horizontalArrangement: arrangement, verticalAlignment = "stretch", ...rest } = p;
  LazyList({
    ...rest, axis: "horizontal", scrollsItself: true, reversed: false,
    look: Modifier.css({
      display: "flex", "flex-direction": "row", "align-items": verticalAlignment, width: "max-content", "min-width": "100%",
      ...(arrangement?.gap != null && { gap: px(arrangement.gap) }),
    }),
  }, content);
};

const LazyList = (p: ListProps, content: (scope: LazyListScope) => void): void => {
  const own = rememberLazyListState();
  const { layout } = p.state ?? own;
  const holder = rememberSaveableStateHolder();
  const animator = remember(() => new ItemAnimator());
  const { axis, scrollsItself, label } = p;
  const items = collectItems(content, p.reversed);
  const config: LazyConfig = { ...configOf(p, items, animator), axis, isBoxed: scrollsItself, placer: flowPlacer };
  const list = listBase(p).then(p.look).then(paddingOf(p)).attach(lazyAttachment(layout));
  const itemModifier = skippedModifier(p) ?? (axis === "horizontal" ? sideways : undefined);
  const rows: Content = () => LazyRows({ layout, config, holder, itemModifier });

  if (!scrollsItself) return Element("ul", { modifier: list.semantics({ label }).then(p.modifier) }, rows);
  Element("div", { modifier: box(axis).then(label ? Modifier.semantics({ role: "region", label }) : undefined).then(p.modifier) }, () => {
    Element("ul", { modifier: list }, rows);
  });
};

const sideways = Modifier.css({ "flex-shrink": "0" });
/** Can have the focus, so the arrow keys scroll it in every browser. */
export const box = (axis: "vertical" | "horizontal"): ModifierChain =>
  Modifier.fillMaxWidth().attr("tabindex", 0).focus((m) => m.css({ "outline-offset": "-2px" })).css({
    "overscroll-behavior": "contain", position: "relative",
    ...(axis === "vertical" ? { display: "flex", "flex-direction": "column", "overflow-y": "auto" } : { "overflow-x": "auto" }),
  });
