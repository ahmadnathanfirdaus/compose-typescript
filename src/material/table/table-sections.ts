import { CompositionLocalProvider, Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { paperModifier, type PaperDefaults } from "../paper/paper.ts";
import { LocalSection, type TableSection } from "./local-table.ts";

const section = (tag: "thead" | "tbody" | "tfoot", name: TableSection): ContainerWidget<WithModifier> => (a: WithModifier | Content, b?: Content): void => {
  const [p, content] = splitArgs(a, b);
  Element(tag, { modifier: p.modifier }, () => CompositionLocalProvider([LocalSection.provides(name)], content!));
};
/** The names of the columns. */
export const TableHead = section("thead", "head");
/** The rows. */
export const TableBody = section("tbody", "body");
/** Sums and the like, below the rows. */
export const TableFooter = section("tfoot", "footer");

/** With `elevation` or `variant` it is a sheet of paper, and without it lies on whatever is below. */
export interface TableContainerDefaults extends PaperDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { tableContainer: TableContainerDefaults }
}
export interface TableContainerProps extends WithModifier, TableContainerDefaults {
  /** What is in it, e.g. "Orders". People can then reach it with the Tab key and scroll it with the arrow keys, which Safari does not offer by itself. */
  contentDescription?: string;
}
/**
 * Goes around a Table, which then scrolls sideways where there is no room for it. With a largest height it scrolls up and down as well,
 * which is what `stickyHeader` is for: `TableContainer({ elevation: 1, modifier: Modifier.heightIn({ max: 440 }) }, () => Table(...))`.
 */
export const TableContainer: ContainerWidget<TableContainerProps> = (a: TableContainerProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("tableContainer", props) };
  const { contentDescription: label } = p;
  const isPaper = p.elevation !== undefined || p.variant !== undefined || p.colors !== undefined;
  const m = (isPaper ? paperModifier(p) : Modifier).css({ width: "100%", "overflow-x": "auto" }).attrs(label ? { role: "region", "aria-label": label, tabindex: 0 } : {});
  Element("div", { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, content);
};
