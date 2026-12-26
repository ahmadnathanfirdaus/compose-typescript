import { emit, type Content } from "../../runtime/composer.ts";
import { Modifier, px, type ModifierChain, type Size } from "../../style/modifier.ts";
import { splitArgs, type ContainerWidget, type WithTag } from "../element.ts";

type Columns = number | string;
export interface GridProps extends WithTag {
  /** Column count, a CSS template, or one per screen width: { base: 1, md: 2, lg: 3 }. */
  columns?: Columns | { base?: Columns; sm?: Columns; md?: Columns; lg?: Columns; xl?: Columns };
  /** Fill columns automatically with this minimum width (GridCells.Adaptive). */
  minColumnWidth?: Size;
  gap?: Size;
  rowGap?: Size;
}

const template = (c: Columns) => (typeof c === "number" ? `repeat(${c}, minmax(0, 1fr))` : c);
const setColumns = (m: ModifierChain, c: Columns) => m.css({ "grid-template-columns": template(c) });

/** Children in columns, as many as fit or as you say. */
export const Grid: ContainerWidget<GridProps> = (a: GridProps | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  let m = Modifier.css({ display: "grid", width: "100%" });
  if (p.minColumnWidth != null) {
    m = setColumns(m, `repeat(auto-fill, minmax(min(100%, ${px(p.minColumnWidth)}), 1fr))`);
  } else {
    const c = typeof p.columns === "object" ? p.columns : { base: p.columns ?? 1 };
    m = setColumns(m, c.base ?? 1);
    for (const at of ["sm", "md", "lg", "xl"] as const) {
      const value = c[at];
      if (value != null) m = m[at]((x) => setColumns(x, value));
    }
  }
  if (p.gap != null) m = m.css({ gap: px(p.gap) });
  if (p.rowGap != null) m = m.css({ "row-gap": px(p.rowGap) });
  emit(p.as ?? "div", m.then(p.modifier).toProps(), content);
};
