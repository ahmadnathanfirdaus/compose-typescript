import {
  CompositionLocalProvider, compositionLocalOf, Modifier, px, focusGroup, Element, type Content, type Size, type WithModifier,
} from "../../framework.ts";
import { Spacing } from "../theme/theme.ts";

export type ChipSelection = "none" | "single" | "multiple";
/** Tells the chips inside whether they are radio buttons or separate switches. */
export const LocalChipSelection = compositionLocalOf<ChipSelection>(() => "none");

export interface ChipGroupProps extends WithModifier {
  /** What the chips are together, e.g. "Filter by category". */
  label: string;
  /** "single" makes its FilterChips radio buttons. The default leaves every chip on its own. */
  selection?: ChipSelection;
  /** One row that scrolls sideways instead of wrapping. */
  scrollable?: boolean;
  gap?: Size;
}
/** Chips that belong together: one Tab stop, and arrow keys move between them. */
export const ChipGroup = (p: ChipGroupProps, content: Content): void => {
  const { selection = "none", scrollable } = p;
  const single = selection === "single";
  Element("div", {
    modifier: Modifier.css({ display: "flex", "align-items": "center", gap: px(p.gap ?? Spacing.small) })
      // The padding leaves room for the focus ring and the touch area, which scrolling would cut off.
      .css(scrollable ? { "overflow-x": "auto", "scrollbar-width": "none", "padding-block": "6px", "max-width": "100%" } : { "flex-wrap": "wrap" })
      .semantics({ role: single ? "radiogroup" : "group", label: p.label }).attr("data-k-chips", "")
      .then(focusGroup({ selectOnFocus: single })).overrideWith(p.modifier),
  }, () => CompositionLocalProvider([LocalChipSelection.provides(selection)], content));
};
