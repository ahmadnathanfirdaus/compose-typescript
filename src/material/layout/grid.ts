import { CompositionLocalProvider, compositionLocalOf, Element, Modifier, type Content, type ModifierChain, type WithTag } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor } from "../look/customize.ts";
import { gapOf, responsive, type Responsive } from "./responsive.ts";

export interface GridDefaults {
  /** Of a container: room between its items. A number counts steps of 8px. Default: 0 */
  spacing?: Responsive<number | string>;
  /** Of a container: room between its rows, where that differs from `spacing`. */
  rowSpacing?: Responsive<number | string>;
  /** Of a container: room between its columns, where that differs from `spacing`. */
  columnSpacing?: Responsive<number | string>;
  /** Of a container: how many columns `size` counts in. Default: 12 */
  columns?: Responsive<number>;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { grid: GridDefaults }
}
export interface GridProps extends WithTag, GridDefaults {
  /** Holds items. It can be an item of another container at the same time. */
  container?: boolean;
  /** Of an item: how many columns it takes, "grow" for the room that is left, or "auto" for the width of its content. */
  size?: Responsive<number | "auto" | "grow">;
  /** Of an item: how many columns stay empty before it, or "auto" for all the room that is left. */
  offset?: Responsive<number | "auto">;
  /** Of a container. Default: "row" */
  direction?: Responsive<"row" | "row-reverse" | "column" | "column-reverse">;
  /** Of a container. Default: "wrap" */
  wrap?: "wrap" | "nowrap" | "wrap-reverse";
  /** Of a container, CSS: where the items are in their row. */
  justifyContent?: Responsive<string>;
  /** Of a container, CSS: how high the items of a row are, "stretch" by default. */
  alignItems?: Responsive<string>;
}

/** How many containers are around. Each has variables of its own, because an item that is a container too needs those of both. */
const LocalLevel = compositionLocalOf(() => 0);
const namesAt = (level: number) => ({ columns: `--m-grid-${level}-columns`, gap: `--m-grid-${level}-gap` });

const containerModifier = (p: GridProps, level: number): ModifierChain => {
  const { columns, gap } = namesAt(level);
  const rows = p.rowSpacing ?? p.spacing;
  return Modifier.css({ display: "flex", "flex-wrap": p.wrap ?? "wrap" })
    .then(responsive(p.direction, (direction) => ({ "flex-direction": direction })))
    .then(responsive(p.columns ?? 12, (count) => ({ [columns]: String(count) })))
    .then(Modifier.css({ [gap]: "0px" })).then(responsive(p.columnSpacing ?? p.spacing, (steps) => ({ [gap]: gapOf(steps) })))
    .css({ "column-gap": `var(${gap})` }).then(responsive(rows, (steps) => ({ "row-gap": gapOf(steps) })))
    .then(responsive(p.justifyContent, (value) => ({ "justify-content": value })))
    .then(responsive(p.alignItems, (value) => ({ "align-items": value })));
};
const itemModifier = (p: GridProps, level: number): ModifierChain => {
  const [columns, gap] = Object.values(namesAt(level)).map((name) => `var(${name})`);
  const sizeCss = (size: number | string): Record<string, string> => {
    if (size === "grow") return { flex: "1 1 0", width: "auto", "max-width": "100%" };
    if (size === "auto") return { flex: "0 0 auto", width: "auto", "max-width": "none" };
    return { flex: "0 1 auto", width: `calc(100% * ${size} / ${columns} - (${columns} - ${size}) * ${gap} / ${columns})`, "max-width": "none" };
  };
  return Modifier.css({ "min-width": "0" }).then(responsive(p.size, sizeCss))
    .then(responsive(p.offset, (offset) => ({ "margin-inline-start": offset === "auto" ? "auto" : `calc(100% * ${offset} / ${columns} + ${gap} * ${offset} / ${columns})` })));
};

/**
 * Rows of twelve columns, which change with the width of the screen:
 *
 *   Grid({ container: true, spacing: 2 }, () => {
 *     Grid({ size: { xs: 12, md: 8 } }, () => Article());
 *     Grid({ size: { xs: 12, md: 4 } }, () => Sidebar());
 *   });
 *
 * For cards of the same width, as many as fit, `Grid` of compose-typescript with `minColumnWidth` is shorter.
 */
export const Grid: ContainerWidget<GridProps> = (a: GridProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const level = LocalLevel.current;
  const item = itemModifier(props, level);
  if (!props.container) return Element(props.as ?? "div", { modifier: item.overrideWith(props.modifier) }, content);
  const p = { ...props, ...lookFor("grid", props) };
  Element(p.as ?? "div", { modifier: item.then(containerModifier(p, level + 1)).overrideWith(p.modifier) }, () => {
    CompositionLocalProvider([LocalLevel.provides(level + 1)], content!);
  });
};
