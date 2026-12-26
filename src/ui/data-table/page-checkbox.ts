import { Modifier, type DataTableCheckbox } from "../../framework.ts";
import { TriStateCheckbox } from "../form/tri-state-checkbox.ts";
import { Sizes } from "../theme/theme.ts";

/** For a checkbox without words, as large as every other control. */
export const tool = Modifier.css({ "justify-content": "center" }).size(Sizes.control);

/** All rows on this page. */
export const PageCheckbox = ({ state, label, enabled, onToggle }: DataTableCheckbox, hideLabel: boolean): void => {
  TriStateCheckbox({ state, label, hideLabel, enabled, modifier: hideLabel ? tool : undefined, onClick: onToggle });
};
