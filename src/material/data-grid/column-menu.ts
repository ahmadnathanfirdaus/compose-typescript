import { key, Modifier, mutableStateOf, remember, type DataTableColumnAction, type DataTableColumnMenu } from "../../framework.ts";
import { IconButton } from "../button/icon-button.ts";
import { Divider } from "../divider/index.ts";
import { ARROW_DOWN, CHEVRON_LEFT, CHEVRON_RIGHT } from "../icon/glyphs.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { ListItemIcon, ListItemText } from "../list/index.ts";
import { Menu, MenuItem } from "../menu/index.ts";
import { COLUMNS, FILTERS, GROUP, HIDE, MORE_VERTICAL, PIN } from "./glyphs.ts";
import { toolsOf, type GridTools } from "./grid-toolbar.ts";

const ICONS: Partial<Record<DataTableColumnAction["name"], string>> = { moveToStart: CHEVRON_LEFT, moveToEnd: CHEVRON_RIGHT, pinToStart: PIN, pinToEnd: PIN, groupBy: GROUP, hide: HIDE };
const FAMILIES: readonly (readonly DataTableColumnAction["name"][])[] = [["pinToStart", "pinToEnd", "unpin"], ["moveToStart", "moveToEnd"], ["groupBy", "ungroup"], ["hide"]];
interface Entry {
  label: string;
  icon?: string;
  /** An arrow that points up. */
  turned?: boolean;
  enabled?: boolean;
  run: () => void;
}

/** The menu in the head of a column. CSS puts it at the end of the head, or at the start where the names are at the end. */
export const ColumnMenu = <T>(tools: GridTools<T>, { label, column, actions, buttonModifier, table }: DataTableColumnMenu<T>): void => {
  const isOpen = remember(() => mutableStateOf(false));
  const { p, labels, panel } = tools;
  const close = () => { isOpen.value = false; };
  const entries = (): Entry[][] => {
    const now = table.sort.find((s) => s.column === column.id);
    const canSort = column.sortable !== false && (column.value !== undefined || column.compare !== undefined);
    const sortBy = (descending: boolean) => () => table.setSort([{ column: column.id, descending }]);
    const has = p.showToolbar ? toolsOf(tools) : { columns: false, filters: false };
    const show = (which: "columns" | "filters") => () => { panel.value = which; };
    const hide = has.columns ? [{ label: labels.manageColumns, icon: COLUMNS, run: show("columns") }] : [];
    const sorting: Entry[] = canSort ? [
      ...(now && !now.descending ? [] : [{ label: labels.sortAscending, icon: ARROW_DOWN, turned: true, run: sortBy(false) }]), ...(now?.descending ? [] : [{ label: labels.sortDescending, icon: ARROW_DOWN, run: sortBy(true) }]),
      ...(now ? [{ label: labels.unsort, run: () => table.setSort(table.sort.filter((s) => s !== now)) }] : []),
    ] : [];
    const families = FAMILIES.map((names) => actions.filter(({ name }) => names.includes(name)).map((action): Entry => ({ label: action.label, icon: ICONS[action.name], enabled: action.enabled, run: action.run })));
    return [sorting, has.filters && column.filter ? [{ label: labels.filterColumn, icon: FILTERS, run: show("filters") }] : [], ...families.slice(0, -1), [...families.at(-1)!, ...hide]].filter((family) => family.length);
  };
  IconButton({
    contentDescription: label, size: "small", onClick: () => { isOpen.value = !isOpen.value; }, modifier: buttonModifier.attrs({ "aria-haspopup": "menu", "aria-expanded": String(isOpen.value) }),
  }, () => SvgIcon(MORE_VERTICAL, { fontSize: "inherit" }));
  Menu({ open: isOpen.value, onDismissRequest: close, contentDescription: label, dense: true }, () => {
    entries().forEach((family, i) => key(i, () => {
      if (i) Divider();
      for (const { label: text, icon, turned, enabled, run } of family) {
        key(text, () => MenuItem({ enabled, onClick: () => { close(); run(); } }, () => {
          ListItemIcon(() => { if (icon) SvgIcon(icon, { fontSize: "small", modifier: Modifier.css(turned ? { rotate: "180deg" } : {}).attr(icon === CHEVRON_LEFT || icon === CHEVRON_RIGHT ? "data-m-grid-flips" : "data-m-grid-icon", "") }); });
          ListItemText(text);
        }));
      }
    }));
  });
};
