import { key } from "../runtime/composer.ts";
import { ReusableContent, ReusableContentHost } from "../runtime/reusable-content.ts";
import { SideEffect } from "../runtime/effects.ts";
import type { SaveableStateHolder } from "../saveable/state-holder.ts";
import { Modifier, type ModifierChain } from "../style/modifier.ts";
import { Element } from "../foundation/element.ts";
import type { LazyConfig, LazyLayout } from "./lazy-layout.ts";
import type { LazyItemKey, LazySpan } from "./types.ts";
import type { ElementRef } from "../host/types.ts";

export interface LazyRowsProps {
  layout: LazyLayout;
  config: LazyConfig;
  /** Keeps rememberSaveable values of items that scrolled away. */
  holder: SaveableStateHolder;
  /** Look of the element around every item. */
  itemModifier?: ModifierChain;
  /** Gives one place something of its own, e.g. to watch for the end of the list. */
  modifierAt?: (place: number) => ModifierChain | undefined;
  /** Size of the list for screen readers, null for none. By default only when items are left out. */
  setSize?: number | null;
}

/** The items of a list that are on the page. On its own, so scrolling does not run anything else again. */
export const LazyRows = (p: LazyRowsProps): void => {
  const { layout, config, holder } = p;
  const slots = layout.compose(config);
  const { items } = config;
  const setSize = p.setSize !== undefined ? p.setSize : config.keepAll || items.count <= config.minimum ? null : items.count;
  for (const slot of slots) {
    const { id, isShown, element, key: itemKey, place, isHeader } = slot;
    key(id, () => {
      if (!isShown) return RowSlot({ isShown, element, itemKey, holder }, nothing);
      const { content, args } = items.callAt(place);
      RowSlot({
        isShown, element, itemKey, holder, isHeader, setSize, position: setSize === null ? null : place + 1,
        modifier: p.itemModifier, own: p.modifierAt?.(place), span: fitting(items.spanAt(place), layout.columnCount),
      }, content, ...args);
    });
  }
  SideEffect(() => layout.committed());
};

const nothing = () => {};
/** An item that is wider than a small screen would make the grid wider than the screen. */
const fitting = (span: LazySpan, columns: number | null): LazySpan => (span === "full" || columns === null ? span : Math.min(span, columns));

interface RowSlotProps {
  isShown: boolean;
  element: ElementRef;
  itemKey: LazyItemKey;
  holder: SaveableStateHolder;
  isHeader?: boolean;
  setSize?: number | null;
  position?: number | null;
  span?: LazySpan;
  modifier?: ModifierChain;
  own?: ModifierChain;
}
const RowSlot = (p: RowSlotProps, content: (...args: any[]) => void, ...args: unknown[]): void => {
  const { itemKey, element, holder, position, setSize, span } = p;
  ReusableContentHost(p.isShown, () => ReusableContent(itemKey, () => {
    const modifier = (span === undefined || span === 1 ? base : base.css({ "grid-column": span === "full" ? "1 / -1" : `span ${span}` }))
      .then(p.isHeader ? header : undefined).then(p.modifier).then(p.own);
    Element("li", { ref: element, modifier, attrs: { "data-k-lazy-item": "", "aria-posinset": position, "aria-setsize": setSize } }, () => {
      holder.ReusableStateProvider(itemKey, () => LazyItem(content, ...args));
    });
  }));
};

const base = Modifier.css({ "min-width": "0", "list-style": "none", outline: "none" });
/** Later headers come later on the page, so they cover the one before. */
const header = Modifier.css({ position: "sticky", top: "var(--k-lazy-header-top, 0px)", "z-index": "1" });

/** On its own, so an item only runs again when it changed itself, not when its place in the list did. */
const LazyItem = (content: (...args: any[]) => void, ...args: unknown[]): void => content(...args);
