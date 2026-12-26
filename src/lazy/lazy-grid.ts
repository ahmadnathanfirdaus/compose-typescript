import type { Content } from "../runtime/composer.ts";
import { remember } from "../runtime/remember.ts";
import { rememberSaveableStateHolder } from "../saveable/state-holder.ts";
import { px, type ModifierChain, type Size } from "../style/modifier.ts";
import { Element } from "../foundation/element.ts";
import { Grid, type GridProps } from "../foundation/layout/grid.ts";
import { ItemAnimator } from "./item-animator.ts";
import { collectItems } from "./lazy-items.ts";
import { box, configOf, lazyAttachment, listBase, paddingOf, skippedModifier, type LazyLayoutProps } from "./lazy-list.ts";
import type { LazyConfig } from "./lazy-layout.ts";
import { rememberLazyGridState, type LazyGridState } from "./lazy-list-state.ts";
import { LanesModel, type LanesOptions } from "./lazy-model.ts";
import { flowPlacer, lanesPlacer } from "./lazy-placer.ts";
import { LazyRows } from "./lazy-rows.ts";
import type { LazyGridScope, LazyListScope } from "./types.ts";

export interface LazyVerticalGridProps extends Omit<LazyLayoutProps, "state">, Pick<GridProps, "columns" | "minColumnWidth"> {
  state?: LazyGridState;
  /** "page" scrolls with whatever is around the grid, usually the page. "self" makes it a box of its own, which needs a height. */
  scroll?: "page" | "self";
  /** Space between columns and between lines. */
  gap?: Size;
}

const staggered = { createLanes: (options: LanesOptions) => new LanesModel(options), placer: lanesPlacer };

const GridList = (p: LazyVerticalGridProps, content: (scope: LazyGridScope) => void, lanes?: Pick<LazyConfig, "createLanes" | "placer">): void => {
  const own = rememberLazyGridState();
  const { layout } = p.state ?? own;
  const holder = rememberSaveableStateHolder();
  const animator = remember(() => new ItemAnimator());
  const items = collectItems(content as (scope: LazyListScope) => void);
  const config: LazyConfig = { ...configOf(p, items, animator), axis: "vertical", isBoxed: p.scroll === "self", ...(lanes ?? { placer: flowPlacer }) };
  const rows: Content = () => LazyRows({ layout, config, holder, itemModifier: skippedModifier(p) });
  const grid = (modifier: ModifierChain | undefined) => Grid({
    as: "ul", columns: p.columns, minColumnWidth: p.minColumnWidth, gap: p.gap === undefined ? undefined : px(p.gap),
    modifier: listBase(p).css({ "flex-shrink": "0", ...(lanes && { "align-items": "start" }) }).then(paddingOf(p)).attach(lazyAttachment(layout)).semantics({ label: p.label }).then(modifier),
  }, rows);

  if (p.scroll !== "self") return grid(p.modifier);
  Element("div", { modifier: box("vertical").then(p.modifier) }, () => grid(undefined));
};

/**
 * Cards in columns, of which only the lines near the screen are on the page. Choose `columns`, also per screen width, or
 * `minColumnWidth` for as many as fit. An item can be wider: { span: () => "full" }.
 */
export const LazyVerticalGrid = (p: LazyVerticalGridProps, content: (scope: LazyGridScope) => void): void => GridList(p, content);

/**
 * Cards of different heights without holes between them. Each goes to the column with the most room, so the order
 * on the page is only roughly from left to right. Spans can be 1 or "full". Exported HTML shows an ordinary grid.
 */
export const LazyVerticalStaggeredGrid = (p: LazyVerticalGridProps, content: (scope: LazyGridScope) => void): void => GridList(p, content, staggered);
