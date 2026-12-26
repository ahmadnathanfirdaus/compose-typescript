import { Element, Modifier, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { ARROW_DOWN } from "../icon/glyphs.ts";
import { ICON_SIZE, SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { emitPressable } from "../press/pressable.ts";
import { Colors, createTransition } from "../theme/theme.ts";
import { InheritText } from "../typography/inherited-text.ts";

export type SortDirection = "asc" | "desc";
export interface TableSortLabelDefaults extends Look<"content", "icon"> {
  /** Shows no arrow, also not below the pointer, until the rows are sorted by this column. */
  hideSortIcon?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { tableSortLabel: TableSortLabelDefaults }
}
export interface TableSortLabelProps extends WithModifier, TableSortLabelDefaults {
  /** The rows are sorted by this column. */
  active?: boolean;
  /** Where the arrow points: "asc" up, "desc" down. Default: "asc" */
  direction?: SortDirection;
  /** Sort by this column, or turn the order around. */
  onClick?: () => void;
}

/** The button decides how much of the arrow is seen, so the modifier of the arrow stays in charge. */
const SHOWN = "--m-sort-arrow";

/** Internal: below the pointer and with the focus, the words are quieter and the arrow shows what a press would do. */
export const sortHintModifier = (content?: string): ModifierChain => {
  const hint = (at: ModifierChain) => (content ? at : at.color(Colors.textSecondary)).css({ [SHOWN]: "0.5" });
  return Modifier.hover(hint).focus(hint);
};
const LABEL = Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "flex-start", "flex-direction": "inherit" });
/** Internal: the words and the arrow. */
export const sortLabelModifier = (active: boolean, content?: string): ModifierChain => LABEL.color(content ?? (active ? Colors.textPrimary : "inherit"));

/** Internal: the arrow next to it. */
export const SortArrow = ({ active, direction = "asc", hideSortIcon, colors, parts }: TableSortLabelProps): void => {
  if (hideSortIcon && !active) return;
  const m = Modifier.css({ display: "inline-flex", "flex-shrink": "0", "margin-inline": "4px", [ICON_SIZE]: "18px", opacity: active ? "1" : `var(${SHOWN},0)`, rotate: direction === "asc" ? "180deg" : "0deg" })
    .transition(createTransition(["opacity", "rotate"], { duration: "shorter" }));
  Element("span", { modifier: (active ? m.color(colors?.content ?? Colors.textSecondary) : m).overrideWith(parts?.icon) }, () => SvgIcon(ARROW_DOWN));
};

/**
 * The button in the head of a column that sorts its rows. The TableCell around it says the same to screen readers:
 *
 *   TableCell({ sortDirection: by === "name" && direction }, () => TableSortLabel({ active: by === "name", direction, onClick: sort }, () => Typography("Name")));
 *
 * A Table with `columns` has all of it for a column with `sortBy`.
 */
export const TableSortLabel = (props: TableSortLabelProps, content: Content): void => {
  const p = { ...props, ...lookFor("tableSortLabel", props) };
  const { active = false, colors } = p;
  const look = sortLabelModifier(active, colors?.content).then(active ? undefined : sortHintModifier(colors?.content)).overrideWith(lookModifier(p));
  emitPressable({ onClick: p.onClick, modifier: p.modifier, disableRipple: true }, look, () => {
    InheritText(content);
    SortArrow(p);
  });
};
