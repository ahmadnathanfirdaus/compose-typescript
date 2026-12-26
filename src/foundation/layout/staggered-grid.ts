import { key } from "../../runtime/composer.ts";
import { Modifier, px, type Size } from "../../style/modifier.ts";
import { Element, type WithModifier } from "../element.ts";

export interface StaggeredGridProps<T> extends WithModifier {
  /** The things in their order. The content draws one of them. */
  items: readonly T[];
  /** Keeps what is inside together with its item when the list changes. The place in the list by default. */
  itemKey?: (item: T, index: number) => string | number;
  /** How many columns, also per screen width: { base: 1, md: 2, lg: 3 }. */
  columns?: number | { base?: number; sm?: number; md?: number; lg?: number; xl?: number };
  /** As many columns as fit with at least this width. */
  minColumnWidth?: Size;
  gap?: Size;
  /** What these things are, for screen readers. */
  label?: string;
}

/**
 * Things of different heights in columns, without holes between them. The browser does all of it, so exported HTML is right before any
 * script. They go down the first column and then down the next one, and that is also the order for Tab. For thousands of them, and for
 * an order from left to right, use LazyVerticalStaggeredGrid.
 *
 *   StaggeredGrid({ items: photos, columns: { base: 2, lg: 4 }, gap: 12 }, (photo) => Image({ src: photo.src, alt: photo.alt }));
 */
export const StaggeredGrid = <T>(p: StaggeredGridProps<T>, content: (item: T, index: number) => void): void => {
  const gap = px(p.gap ?? 0);
  const { itemKey = (_, index) => index } = p;
  // Every item brings the room below it, and the last ones have too much. It is padding, because Safari takes a margin along to the next column.
  let list = Modifier.css({ "column-gap": gap, "margin-block-end": `calc(-1 * ${gap})` }).attrs({ role: "list", "aria-label": p.label });
  const place = Modifier.css({ display: "flow-root", "break-inside": "avoid", "padding-block-end": gap });
  if (p.minColumnWidth !== undefined) list = list.css({ "column-width": px(p.minColumnWidth) });
  else {
    const columns = typeof p.columns === "object" ? p.columns : { base: p.columns };
    list = list.css({ "column-count": String(columns.base ?? 1) });
    for (const at of ["sm", "md", "lg", "xl"] as const) {
      const count = columns[at];
      if (count !== undefined) list = list[at]((m) => m.css({ "column-count": String(count) }));
    }
  }
  Element("div", { modifier: Modifier.css({ display: "flow-root", width: "100%" }).then(p.modifier) }, () => {
    Element("ul", { modifier: list }, () => {
      p.items.forEach((item, index) => key(itemKey(item, index), () => Element("li", { modifier: place }, () => content(item, index))));
    });
  });
};
